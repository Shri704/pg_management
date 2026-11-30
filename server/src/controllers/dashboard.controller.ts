import { Response, NextFunction } from 'express';
import { DashboardService } from '../services/dashboard.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class DashboardController {
  static async getOwnerMetrics(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const metrics = await DashboardService.getOwnerMetrics(orgId);
      return ApiResponseHelper.success(res, metrics);
    } catch (err) {
      next(err);
    }
  }

  static async getStudentDashboard(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const userId = req.user!.id;
      const dashboard = await DashboardService.getStudentDashboard(userId);
      return ApiResponseHelper.success(res, dashboard);
    } catch (err) {
      next(err);
    }
  }
}
