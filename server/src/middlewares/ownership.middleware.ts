import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';

const STAFF_ROLES: UserRole[] = ['owner', 'manager', 'super_admin'];

const normalizePhone10 = (phone?: unknown) => {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

/**
 * Ensures a RESIDENT can only read / write data for their OWN mobile number.
 *
 * - Residents (tenant): the phone field in query/body is force-overwritten with the
 *   phone from their verified session token, so they can never access another account.
 * - Owners / managers / super admins: pass through unchanged (they manage residents).
 * - Anonymous requests: rejected with 401.
 */
export function enforceOwnPhone(location: 'query' | 'body', field = 'phone') {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): any => {
    const user = req.user;
    if (!user) {
      return ApiResponseHelper.unauthorized(res, 'Please sign in to access your account data.');
    }

    if (STAFF_ROLES.includes(user.role)) {
      return next();
    }

    const ownPhone = normalizePhone10(user.phone);
    if (!ownPhone) {
      return ApiResponseHelper.forbidden(res, 'Your session has no linked mobile number. Please sign in again.');
    }

    const container: any = location === 'query' ? req.query : (req.body = req.body || {});
    const requested = normalizePhone10(container[field]);
    if (requested && requested !== ownPhone) {
      return ApiResponseHelper.forbidden(res, 'You can only access your own account data.');
    }

    container[field] = ownPhone;
    if (location === 'query' && 'role' in container) {
      container.role = 'tenant';
    }
    if (location === 'body' && 'role' in container) {
      container.role = 'tenant';
    }
    return next();
  };
}

/**
 * Residents may only access a resource whose :param equals their own user id.
 * Staff roles pass through.
 */
export function requireSelfOrStaff(param = 'id') {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): any => {
    const user = req.user;
    if (!user) return ApiResponseHelper.unauthorized(res, 'User not authenticated');
    if (STAFF_ROLES.includes(user.role)) return next();
    if (req.params[param] && req.params[param] === user.id) return next();
    return ApiResponseHelper.forbidden(res, 'You can only access your own account.');
  };
}
