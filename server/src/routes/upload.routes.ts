import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import { NotificationService } from '../services/notification.service.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
import { requireRole } from '../middlewares/role.middleware.js';
import { enforceOwnPhone } from '../middlewares/ownership.middleware.js';
import { AuthenticatedRequest } from '../types/index.js';

export const uploadRouter = Router();

// In-memory store for PG Owner's Payment QR Code & UPI ID (accessible cross-device by residents)
interface OwnerPaymentQr {
  property_id: string;
  pg_name: string;
  upi_id: string;
  qr_image_url?: string;
  updated_at: string;
}
const ownerPaymentQrStore = new Map<string, OwnerPaymentQr>();

export interface ServerUpiPayment {
  id: string;
  property_id: string;
  resident_name: string;
  resident_phone: string;
  room_number: string;
  amount: number;
  billing_month: string;
  utr_number: string;
  screenshot_data?: string;
  status: 'Pending Verification' | 'Verified' | 'Rejected';
  submitted_at: string;
  verified_at?: string;
}
const upiPaymentsStore: ServerUpiPayment[] = [];

const fmtNow = () =>
  `${new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} ${new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}`;

/**
 * Resident submits UPI payment proof (UTR + optional Cloudinary screenshot)
 * POST /api/v1/uploads/upi-payments
 */
uploadRouter.post(
  '/upi-payments',
  authMiddleware,
  enforceOwnPhone('body', 'resident_phone'),
  (req: AuthenticatedRequest, res: Response) => {
  const {
    property_id = 'default',
    resident_name = 'Resident',
    resident_phone = '',
    room_number = 'Allotted',
    amount = 0,
    billing_month = '',
    utr_number = '',
    screenshot_data = '',
  } = req.body || {};

  const cleanUtr = String(utr_number).trim();
  if (!cleanUtr || cleanUtr.length < 4) {
    return ApiResponseHelper.badRequest(res, 'Valid UTR / Transaction reference is required.');
  }

  // Prevent duplicate UTR submissions
  if (upiPaymentsStore.some((p) => p.utr_number.toLowerCase() === cleanUtr.toLowerCase())) {
    return ApiResponseHelper.badRequest(res, 'This UTR / Transaction reference has already been submitted.');
  }

  const numericAmount = Math.max(0, Number(amount) || 0);
  const record: ServerUpiPayment = {
    id: `pay-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    property_id: String(property_id),
    resident_name: String(resident_name).trim(),
    resident_phone: String(resident_phone).replace(/\D/g, '').slice(-10),
    room_number: String(room_number),
    amount: numericAmount,
    billing_month: String(billing_month || new Date().toLocaleDateString('en-GB', { month: 'short', year: 'numeric' })),
    utr_number: cleanUtr,
    screenshot_data: screenshot_data ? String(screenshot_data) : undefined,
    status: 'Pending Verification',
    submitted_at: fmtNow(),
  };

  upiPaymentsStore.unshift(record);

  // Immediately notify PG Owner across all devices + lock-screen Web Push!
  NotificationService.create({
    type: 'payment_confirmation',
    title: `Payment Received: ₹${numericAmount.toLocaleString('en-IN')} (${record.resident_name})`,
    message: `${record.resident_name} (Room ${record.room_number}) paid ₹${numericAmount.toLocaleString('en-IN')} for ${record.billing_month} • UTR: ${cleanUtr}. Open Dashboard to verify.`,
    target_phone: 'owner',
  });

  return ApiResponseHelper.success(res, record, 'Payment proof submitted for owner verification', 201);
});

/**
 * List all UPI payments + live collected/pending totals for Owner Dashboard
 * GET /api/v1/uploads/upi-payments
 */
uploadRouter.get(
  '/upi-payments',
  authMiddleware,
  enforceOwnPhone('query', 'phone'),
  (req: AuthenticatedRequest, res: Response) => {
  const phoneFilter = String(req.query.phone || '').replace(/\D/g, '').slice(-10);
  const items = phoneFilter
    ? upiPaymentsStore.filter((p) => p.resident_phone === phoneFilter)
    : upiPaymentsStore;

  const total_verified_collected = items
    .filter((p) => p.status === 'Verified')
    .reduce((sum, p) => sum + p.amount, 0);
  const total_pending_verification = items
    .filter((p) => p.status === 'Pending Verification')
    .reduce((sum, p) => sum + p.amount, 0);

  return ApiResponseHelper.success(res, {
    payments: items,
    total_verified_collected,
    total_pending_verification,
    pending_count: items.filter((p) => p.status === 'Pending Verification').length,
    verified_count: items.filter((p) => p.status === 'Verified').length,
  });
});

/**
 * PG Owner verifies or rejects a resident's UPI payment
 * POST /api/v1/uploads/upi-payments/:id/verify
 */
uploadRouter.post(
  '/upi-payments/:id/verify',
  authMiddleware,
  requireRole('owner', 'manager', 'super_admin'),
  (req: AuthenticatedRequest, res: Response) => {
  const { id } = req.params;
  const decision = req.body?.decision === 'Rejected' ? 'Rejected' : 'Verified';
  const target = upiPaymentsStore.find((p) => p.id === id);

  if (!target) {
    return ApiResponseHelper.notFound(res, 'Payment record not found');
  }

  target.status = decision;
  target.verified_at = fmtNow();

  // Notify resident immediately with live push notification
  NotificationService.create({
    type: 'payment_confirmation',
    title:
      decision === 'Verified'
        ? `Rent Verified: ₹${target.amount.toLocaleString('en-IN')} Paid!`
        : `Payment Rejected (UTR ${target.utr_number})`,
    message:
      decision === 'Verified'
        ? `PG Owner verified your ${target.billing_month} rent payment of ₹${target.amount.toLocaleString('en-IN')} (UTR: ${target.utr_number}).`
        : `Your payment proof for UTR ${target.utr_number} could not be verified. Please contact your PG Owner.`,
    target_phone: target.resident_phone,
  });

  return ApiResponseHelper.success(res, target, `Payment ${decision.toLowerCase()} successfully`);
});

/**
 * Save PG Owner's Payment QR Code & UPI ID
 * PUT /api/v1/uploads/owner-payment-qr
 */
uploadRouter.put(
  '/owner-payment-qr',
  authMiddleware,
  requireRole('owner', 'manager', 'super_admin'),
  (req: AuthenticatedRequest, res: Response) => {
  const { property_id = 'default', pg_name = 'PG Mate', upi_id = '', qr_image_url = '' } = req.body || {};
  const record: OwnerPaymentQr = {
    property_id: String(property_id),
    pg_name: String(pg_name),
    upi_id: String(upi_id).trim(),
    qr_image_url: qr_image_url ? String(qr_image_url) : undefined,
    updated_at: new Date().toISOString(),
  };
  ownerPaymentQrStore.set(record.property_id, record);
  ownerPaymentQrStore.set('default', record);
  return ApiResponseHelper.success(res, record, 'Owner payment QR saved');
});

/**
 * Get PG Owner's Payment QR Code & UPI ID for Resident Pay screen
 * GET /api/v1/uploads/owner-payment-qr
 */
uploadRouter.get('/owner-payment-qr', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const propertyId = String(req.query.propertyId || 'default');
  const record = ownerPaymentQrStore.get(propertyId) || ownerPaymentQrStore.get('default') || null;
  return ApiResponseHelper.success(res, record);
});

/**
 * Signed Cloudinary Upload Endpoint
 * POST /api/v1/uploads/cloudinary
 * Body: { file: "data:image/...;base64,...", folder?: "pg-mate/photos" }
 */
uploadRouter.post('/cloudinary', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const cloudName = (process.env.CLOUDINARY_CLOUD_NAME || '').trim();
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

    if (!cloudName || !apiKey || !apiSecret) {
      return ApiResponseHelper.badRequest(
        res,
        'Cloudinary is not configured on the server yet. Add CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.'
      );
    }

    const { file, folder = 'pg-mate/uploads' } = req.body || {};
    if (!file || typeof file !== 'string') {
      return ApiResponseHelper.badRequest(res, 'Base64 file data URL is required.');
    }

    const cleanFolder = String(folder).replace(/[^a-zA-Z0-9/_-]/g, '') || 'pg-mate/uploads';
    const timestamp = Math.floor(Date.now() / 1000);

    // Cloudinary SHA-1 signature (parameters sorted alphabetically)
    const stringToSign = `folder=${cleanFolder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

    const form = new URLSearchParams();
    form.append('file', file);
    form.append('api_key', apiKey);
    form.append('timestamp', String(timestamp));
    form.append('folder', cleanFolder);
    form.append('signature', signature);

    const cloudRes = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      }
    );

    const data: any = await cloudRes.json();
    if (!cloudRes.ok || !data?.secure_url) {
      return ApiResponseHelper.error(
        res,
        data?.error?.message || 'Cloudinary upload failed',
        502
      );
    }

    return ApiResponseHelper.success(
      res,
      {
        secure_url: data.secure_url,
        public_id: data.public_id,
        bytes: data.bytes,
        format: data.format,
      },
      'Uploaded to Cloudinary successfully',
      201
    );
  } catch (err) {
    next(err);
  }
});
