import { Router, Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';

export const notificationRouter = Router();

// List notifications for a user (phone & role passed as query params so both real JWT & demo resident work smoothly)
notificationRouter.get('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const phone = String(req.query.phone || '');
    const role = String(req.query.role || 'tenant');
    const items = NotificationService.listForUser(phone, role);
    return ApiResponseHelper.success(res, items);
  } catch (err) {
    next(err);
  }
});

// Create a notification (Owner announcements, rent requests, payment confirmations, complaints)
notificationRouter.post('/', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, title, message, target_phone } = req.body || {};
    if (!title || !message) {
      return ApiResponseHelper.badRequest(res, 'title and message are required');
    }
    const created = NotificationService.create({
      type: type || 'notice',
      title: String(title),
      message: String(message),
      target_phone: String(target_phone || 'all'),
    });
    return ApiResponseHelper.success(res, created, 'Notification dispatched', 201);
  } catch (err) {
    next(err);
  }
});

// Subscribe device token for Firebase Cloud Messaging / Push
notificationRouter.post('/subscribe', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { token, phone, role } = req.body || {};
    const result = NotificationService.subscribeDevice(
      String(token || ''),
      String(phone || ''),
      String(role || 'tenant')
    );
    return ApiResponseHelper.success(res, result, 'Device subscribed for notifications');
  } catch (err) {
    next(err);
  }
});

// Mark all notifications read for a user
notificationRouter.post('/read-all', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, role } = req.body || {};
    const result = NotificationService.markAllRead(String(phone || ''), String(role || 'tenant'));
    return ApiResponseHelper.success(res, result);
  } catch (err) {
    next(err);
  }
});
