import { Response, NextFunction } from 'express';
import { OperationsService } from '../services/operations.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class OperationsController {
  static async listComplaints(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const complaints = await OperationsService.listComplaints(orgId);
      return ApiResponseHelper.success(res, complaints);
    } catch (err) {
      next(err);
    }
  }

  static async updateComplaint(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const { id } = req.params;
      const complaint = await OperationsService.updateComplaint(id, orgId, req.body);
      return ApiResponseHelper.success(res, complaint, 'Complaint updated');
    } catch (err) {
      next(err);
    }
  }

  static async listAnnouncements(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const announcements = await OperationsService.listAnnouncements(orgId);
      return ApiResponseHelper.success(res, announcements);
    } catch (err) {
      next(err);
    }
  }

  static async createAnnouncement(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const announcement = await OperationsService.createAnnouncement(orgId, req.body);
      return ApiResponseHelper.success(res, announcement, 'Announcement posted', 201);
    } catch (err) {
      next(err);
    }
  }
}
