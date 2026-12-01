import { Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { supabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { env } from '../config/env.js';

export async function authMiddleware(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<any> {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return ApiResponseHelper.unauthorized(res, 'Missing or invalid Authorization header');
  }

  const token = authHeader.split(' ')[1];

  // 1. First try verifying local JWT token signed with JWT_SECRET
  try {
    const decoded = jwt.verify(token, env.JWT_SECRET) as any;
    if (decoded && decoded.id && decoded.role) {
      req.user = {
        id: decoded.id,
        phone: decoded.phone,
        email: decoded.email,
        role: decoded.role as UserRole,
        orgId: decoded.orgId || decoded.org_id,
      };
      return next();
    }
  } catch (_jwtErr) {
    // If local JWT verification fails, proceed to check Supabase if configured
  }

  // 2. If Supabase is configured, verify token via Supabase Auth
  if (isSupabaseConfigured) {
    try {
      const { data: { user }, error } = await supabaseAdmin.auth.getUser(token);

      if (!error && user) {
        // Lookup user role & organization membership
        const { data: orgMember } = await supabaseAdmin
          .from('organization_members')
          .select('org_id, role')
          .eq('user_id', user.id)
          .single();

        // Check if tenant
        const { data: tenant } = await supabaseAdmin
          .from('tenants')
          .select('id, org_id')
          .eq('user_id', user.id)
          .single();

        let resolvedRole: UserRole = (user.user_metadata?.role as UserRole) || 'tenant';
        let resolvedOrgId: string | undefined = user.user_metadata?.org_id as string | undefined;

        if (orgMember) {
          resolvedRole = (orgMember.role as UserRole) || resolvedRole;
          resolvedOrgId = orgMember.org_id || resolvedOrgId;
        } else if (tenant) {
          resolvedRole = 'tenant';
          resolvedOrgId = tenant.org_id || resolvedOrgId;
        }

        req.user = {
          id: user.id,
          email: user.email,
          phone: user.phone || user.user_metadata?.phone,
          role: resolvedRole,
          orgId: resolvedOrgId,
        };

        return next();
      }
    } catch (_sbErr) {
      // Supabase verification failed
    }
  }

  return ApiResponseHelper.unauthorized(res, 'Invalid or expired session token');
}
