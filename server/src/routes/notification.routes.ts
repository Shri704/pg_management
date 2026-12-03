import { Router, Response, NextFunction } from 'express';
import { NotificationService } from '../services/notification.service.js';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { authMiddleware, optionalAuth } from '../middlewares/auth.middleware.js';
import { enforceOwnPhone } from '../middlewares/ownership.middleware.js';
import { AuthenticatedRequest } from '../types/index.js';

export const notificationRouter = Router();

const STAFF = ['owner', 'manager', 'super_admin'];

// Public VAPID key so browsers can create real OS-level PushManager subscriptions
notificationRouter.get('/vapid-public-key', (_req, res: Response) => {
  return ApiResponseHelper.success(res, {
    publicKey: NotificationService.getVapidPublicKey(),
  });
});

// List notifications — residents only ever see THEIR OWN phone's notifications
notificationRouter.get(
  '/',
  authMiddleware,
  enforceOwnPhone('query'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const isStaff = STAFF.includes(req.user!.role);
      const phone = String(req.query.phone || '');
      const role = isStaff ? String(req.query.role || 'owner') : 'tenant';
      const items = NotificationService.listForUser(phone, role);
      return ApiResponseHelper.success(res, items);
    } catch (err) {
      next(err);
    }
  }
);

// Create a notification & dispatch background Web Push
// - Anonymous (public QR check-in page) & residents may only notify the PG Owner
// - Owners / staff may notify any resident or broadcast to all
notificationRouter.post('/', optionalAuth, (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { type, title, message, target_phone } = req.body || {};
    if (!title || !message) {
      return ApiResponseHelper.badRequest(res, 'title and message are required');
    }

    const isStaff = req.user && STAFF.includes(req.user.role);
    const target = String(target_phone || (isStaff ? 'all' : 'owner'));
    if (!isStaff && target !== 'owner') {
      return ApiResponseHelper.forbidden(res, 'Only the PG Owner can send notifications to residents.');
    }

    const created = NotificationService.create({
      type: type || 'notice',
      title: String(title).slice(0, 200),
      message: String(message).slice(0, 1000),
      target_phone: target,
    });
    return ApiResponseHelper.success(res, created, 'Notification dispatched', 201);
  } catch (err) {
    next(err);
  }
});

// Subscribe device for Web Push — bound to the signed-in user's own phone & role
notificationRouter.post(
  '/subscribe',
  authMiddleware,
  enforceOwnPhone('body'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const { subscription, token, phone } = req.body || {};
      const isStaff = STAFF.includes(req.user!.role);
      const result = NotificationService.subscribeDevice({
        subscription,
        token: token ? String(token) : undefined,
        phone: phone ? String(phone) : '',
        role: isStaff ? String(req.body?.role || 'owner') : 'tenant',
      });
      return ApiResponseHelper.success(res, result, 'Device subscribed for background push notifications');
    } catch (err) {
      next(err);
    }
  }
);

// Mark all notifications read — only for the signed-in user's own account
notificationRouter.post(
  '/read-all',
  authMiddleware,
  enforceOwnPhone('body'),
  (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
      const isStaff = STAFF.includes(req.user!.role);
      const { phone } = req.body || {};
      const result = NotificationService.markAllRead(
        String(phone || ''),
        isStaff ? String(req.body?.role || 'owner') : 'tenant'
      );
      return ApiResponseHelper.success(res, result);
    } catch (err) {
      next(err);
    }
  }
);
