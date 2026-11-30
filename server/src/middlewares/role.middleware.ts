import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, UserRole } from '../types/index.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): any => {
    if (!req.user) {
      return ApiResponseHelper.unauthorized(res, 'User not authenticated');
    }

    if (!allowedRoles.includes(req.user.role)) {
      return ApiResponseHelper.forbidden(
        res,
        `Access denied. Required role: ${allowedRoles.join(' or ')}`
      );
    }

    next();
  };
}
