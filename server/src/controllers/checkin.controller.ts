import { Request, Response, NextFunction } from 'express';
import { CheckinService } from '../services/checkin.service.js';
import { NotificationService } from '../services/notification.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { AuthenticatedRequest } from '../types/index.js';

export class CheckinController {
  // Public endpoint for students scanning wall QR poster
  static async getPublicProperty(req: Request, res: Response, next: NextFunction): Promise<any> {
    try {
      const { propertyId } = req.params;
      const data = await CheckinService.getPublicProperty(propertyId);
      return ApiResponseHelper.success(res, data);
    } catch (err) {
      next(err);
    }
  }

  // Public endpoint for submitting student check-in registration
  static async submitCheckin(req: Request, res: Response, next: NextFunction): Promise<any> {
    try {
      const checkin = await CheckinService.submitCheckin(req.body);
      // Automatically notify PG Owner across all devices + FCM push
      NotificationService.create({
        type: 'checkin',
        title: `New Resident Check-in: ${req.body?.full_name || 'Resident'}`,
        message: `${req.body?.full_name || 'A resident'} (+91 ${req.body?.phone || ''}) submitted check-in (${checkin?.reference_code || 'NEW'}). Open Check-in Requests to allot a bed.`,
        target_phone: 'owner',
      });
      return ApiResponseHelper.success(
        res,
        checkin,
        'Registration submitted successfully! Please wait for PG owner verification.',
        201
      );
    } catch (err) {
      next(err);
    }
  }

  // Owner protected endpoint: save custom check-in form fields & mandatory files for QR code
  static async saveFormConfig(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { propertyId } = req.params;
      const updated = await CheckinService.saveFormConfig(propertyId, req.body);
      return ApiResponseHelper.success(res, updated, 'Check-in form configuration saved successfully');
    } catch (err) {
      next(err);
    }
  }

  // Owner protected endpoint: list all student check-ins
  static async list(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const orgId = req.user?.orgId;
      if (!orgId) return ApiResponseHelper.badRequest(res, 'Organization context required');

      const { status } = req.query;
      const checkins = await CheckinService.listCheckins(orgId, status as string | undefined);
      return ApiResponseHelper.success(res, checkins);
    } catch (err) {
      next(err);
    }
  }

  // Owner protected endpoint: admit student and allocate bed
  static async admit(req: AuthenticatedRequest, res: Response, next: NextFunction): Promise<any> {
    try {
      const { id } = req.params;
      const { bed_id, monthly_rent, deposit, room_number, bed_label, phone, full_name } = req.body || {};
      const result = await CheckinService.admitStudent(id, bed_id, monthly_rent, deposit, {
        room_number,
        bed_label,
        phone,
        full_name,
        orgName: (req.user as any)?.orgName,
      });
      return ApiResponseHelper.success(res, result, 'Resident admitted and login activated');
    } catch (err) {
      next(err);
    }
  }
}
