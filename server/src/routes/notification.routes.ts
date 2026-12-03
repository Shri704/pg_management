import { Router, Request, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';

export const notificationRouter = Router();

// Public VAPID key so browsers can create real OS-level PushManager subscriptions
notificationRouter.get('/vapid-public-key', (_req: Request, res: Response) => {
  return ApiResponseHelper.success(res, {
    publicKey: NotificationService.getVapidPublicKey(),
  });
});

// List notifications for a user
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

// Create a notification & dispatch background Web Push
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

// Subscribe device with real Web Push PushSubscription JSON (works when screen is locked / browser closed)
notificationRouter.post('/subscribe', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { subscription, token, phone, role } = req.body || {};
    const result = NotificationService.subscribeDevice({
      subscription,
      token: token ? String(token) : undefined,
      phone: phone ? String(phone) : '',
      role: role ? String(role) : 'tenant',
    });
    return ApiResponseHelper.success(res, result, 'Device subscribed for background push notifications');
  } catch (err) {
    next(err);
  }
});

// Mark all notifications read
notificationRouter.post('/read-all', (req: Request, res: Response, next: NextFunction) => {
  try {
    const { phone, role } = req.body || {};
    const result = NotificationService.markAllRead(String(phone || ''), String(role || 'tenant'));
    return ApiResponseHelper.success(res, result);
  } catch (err) {
    next(err);
  }
});
