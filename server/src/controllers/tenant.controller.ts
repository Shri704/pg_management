import { Response, NextFunction } from 'express';
import { TenantService } from '../services/tenant.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class TenantController {
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const tenants = await TenantService.listTenants(orgId);
      return ApiResponseHelper.success(res, tenants);
    } catch (err) {
      next(err);
    }
  }

  static async getById(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const orgId = req.user?.role === 'owner' ? req.user?.orgId : undefined;
      const tenant = await TenantService.getTenant(id, orgId);
      return ApiResponseHelper.success(res, tenant);
    } catch (err) {
      next(err);
    }
  }

  static async updateStatus(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const { id } = req.params;
      const { status } = req.body;
      const tenant = await TenantService.updateTenantStatus(id, orgId, status);
      return ApiResponseHelper.success(res, tenant, 'Tenant status updated');
    } catch (err) {
      next(err);
    }
  }
}
