import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, AuthUser, UserRole } from '../types/index.js';
import { supabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { env } from '../config/env.js';
import { userRegistry } from '../services/auth.service.js';

const DEMO_RESIDENT_TOKEN = 'resident-demo-token-0000000000';

const normalizePhone10 = (phone?: string) => {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

type ResolveResult =
  | { ok: true; user: AuthUser }
  | { ok: false; status: 401 | 403; message: string };

/**
 * Verify a bearer token (local JWT first, then Supabase) and confirm the
 * account behind it is still ACTIVE. Every protected request goes through this.
 */
async function resolveUserFromToken(token: string): Promise<ResolveResult> {
  // 0. Built-in resident demo instant token
  if (token === DEMO_RESIDENT_TOKEN) {
    return {
      ok: true,
      user: { id: 'resident-demo-0000000000', phone: '0000000000', role: 'tenant', orgId: 'org-pg-mate-demo' },
    };
  }

  // 1. Local JWT signed with JWT_SECRET
  let decoded: any = null;
  try {
    decoded = jwt.verify(token, env.JWT_SECRET);
  } catch {
    decoded = null;
  }

  if (decoded && decoded.id && decoded.role) {
    const phone = normalizePhone10(decoded.phone);
    const role = decoded.role as UserRole;

    // Live account-status check: suspended / rejected / pending / deleted+recreated accounts lose access immediately
    if (role !== 'super_admin' && phone && phone !== '0000000000') {
      const stored = userRegistry.get(phone);
      if (stored) {
        if (stored.status === 'suspended') {
          return { ok: false, status: 403, message: 'Your account has been SUSPENDED. Please contact support.' };
        }
        if (stored.status === 'rejected') {
          return { ok: false, status: 403, message: 'Your account request was declined.' };
        }
        if (stored.status === 'pending_approval') {
          return { ok: false, status: 403, message: 'Your account is still pending approval.' };
        }
        if (stored.role !== role) {
          return { ok: false, status: 401, message: 'Session no longer matches this account. Please sign in again.' };
        }
      }
    }

    return {
      ok: true,
      user: {
        id: decoded.id,
        phone,
        email: decoded.email,
        role,
        orgId: decoded.orgId || decoded.org_id,
      },
    };
  }

  // 2. Supabase Auth access token
  if (isSupabaseConfigured) {
    try {
      const {
        data: { user },
        error,
      } = await supabaseAdmin.auth.getUser(token);

      if (!error && user) {
        const meta = user.user_metadata || {};
        const status = (meta.status as string) || 'active';
        if (status !== 'active') {
          return { ok: false, status: 403, message: `Account is ${status.replace('_', ' ')}.` };
        }

        const { data: orgMember } = await supabaseAdmin
          .from('organization_members')
          .select('org_id, role')
          .eq('user_id', user.id)
          .maybeSingle();

        let resolvedRole: UserRole = (meta.role as UserRole) || 'tenant';
        let resolvedOrgId: string | undefined = meta.org_id as string | undefined;
        if (orgMember) {
          resolvedRole = (orgMember.role as UserRole) || resolvedRole;
          resolvedOrgId = orgMember.org_id || resolvedOrgId;
        }

        return {
          ok: true,
          user: {
            id: user.id,
            email: user.email,
            phone: normalizePhone10(user.phone || (meta.phone as string) || user.email?.split('@')[0]),
            role: resolvedRole,
            orgId: resolvedOrgId,
          },
        };
      }
    } catch {
      // fall through
    }
  }

  return { ok: false, status: 401, message: 'Invalid or expired session token. Please sign in again.' };
}

function extractBearer(req: AuthenticatedRequest): string | null {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice(7).trim();
  return token && token !== 'null' && token !== 'undefined' ? token : null;
}

/**
 * REQUIRED authentication — rejects the request if there is no valid, active session.
 */
export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> {
  const token = extractBearer(req);
  if (!token) {
    return ApiResponseHelper.unauthorized(res, 'Missing or invalid Authorization header');
  }

  const result = await resolveUserFromToken(token);
  if (!result.ok) {
    return result.status === 403
      ? ApiResponseHelper.forbidden(res, result.message)
      : ApiResponseHelper.unauthorized(res, result.message);
  }

  req.user = result.user;
  return next();
}

/**
 * OPTIONAL authentication — attaches req.user when a valid token is sent,
 * otherwise continues as an anonymous request (used by public QR check-in flows).
 */
export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<any> {
  const token = extractBearer(req);
  if (token) {
    const result = await resolveUserFromToken(token);
    if (result.ok) req.user = result.user;
  }
  return next();
}
