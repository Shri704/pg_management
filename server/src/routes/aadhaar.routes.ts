import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import {
  AadhaarVerificationResult,
  detectValidatedFileType,
  loadUidaiPublicCerts,
  verifyUploadedAadhaar,
} from '../services/aadhaarVerification.service.js';
import { authMiddleware, optionalAuth } from '../middlewares/auth.middleware.js';
import { AuthenticatedRequest } from '../types/index.js';

export const aadhaarRouter = Router();

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);

export interface StoredAadhaarRecord {
  phone: string;
  resident_name: string;
  file_name: string;
  file_type: 'JPG' | 'PNG' | 'PDF';
  document_url?: string;
  verification: AadhaarVerificationResult;
  uploaded_at: string;
}

// Cross-device Aadhaar KYC store (indexed by 10-digit resident phone) so PG Owner sees uploaded doc + UIDAI details
const aadhaarKycStore = new Map<string, StoredAadhaarRecord>();

const normalizePhone10 = (phone?: unknown) => {
  const digits = String(phone ?? '').replace(/\D/g, '');
  return digits.length > 10 ? digits.slice(-10) : digits;
};

const STAFF_ROLES = ['owner', 'manager', 'super_admin'];

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = (file.originalname || '').toLowerCase();
    const validExt = /\.(jpg|jpeg|png|pdf)$/.test(ext);
    const validMime = ALLOWED_MIMES.has(file.mimetype.toLowerCase());

    if (validMime || validExt) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, or PDF Aadhaar files are allowed.'));
    }
  },
});

/**
 * Health / config check for Aadhaar verification capability
 * GET /api/v1/aadhaar/status
 */
aadhaarRouter.get('/status', (_req: Request, res: Response) => {
  const certs = loadUidaiPublicCerts();
  return ApiResponseHelper.success(res, {
    pdfSignatureVerification: true,
    secureQrCertCount: certs.length,
    maxFileSizeMb: 5,
    allowedTypes: ['JPG', 'PNG', 'PDF'],
  });
});

/**
 * Upload & verify Aadhaar JPG, PNG, or PDF against UIDAI digital signature
 * POST /api/v1/aadhaar/verify
 */
aadhaarRouter.post(
  '/verify',
  optionalAuth,
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req as any, res as any, (err: any) => {
      if (!err) return next();

      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return ApiResponseHelper.badRequest(
            res,
            'File is too large. Maximum allowed Aadhaar file size is 5 MB.'
          );
        }
        return ApiResponseHelper.badRequest(res, err.message);
      }

      return ApiResponseHelper.badRequest(
        res,
        err?.message || 'Invalid file upload. Please upload a JPG, PNG, or PDF file.'
      );
    });
  },
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const file = (req as any).file as Express.Multer.File | undefined;
      if (!file || !file.buffer || file.buffer.length === 0) {
        return ApiResponseHelper.badRequest(
          res,
          'Please attach an Aadhaar JPG, PNG, or PDF file.'
        );
      }

      // Strict magic-byte validation (prevents renamed/spoofed files)
      const detectedType = detectValidatedFileType(file.buffer);
      if (!detectedType) {
        return ApiResponseHelper.badRequest(
          res,
          'File content does not match a valid JPG, PNG, or PDF format.'
        );
      }

      const expectedName =
        typeof req.body?.expectedName === 'string' ? req.body.expectedName.trim() : undefined;

      const result = await verifyUploadedAadhaar(file.buffer, expectedName);

      // Save record cross-device if resident phone is known (from session or check-in form)
      const sessionPhone = req.user && !STAFF_ROLES.includes(req.user.role) ? normalizePhone10(req.user.phone) : '';
      const bodyPhone = normalizePhone10(req.body?.phone);
      const recordPhone = sessionPhone || bodyPhone;
      if (recordPhone.length === 10) {
        const existing = aadhaarKycStore.get(recordPhone);
        aadhaarKycStore.set(recordPhone, {
          phone: recordPhone,
          resident_name: result.details.name || expectedName || existing?.resident_name || 'Resident',
          file_name: file.originalname || `aadhaar.${detectedType.toLowerCase()}`,
          file_type: detectedType,
          document_url: existing?.document_url,
          verification: result,
          uploaded_at: new Date().toISOString(),
        });
      }

      return ApiResponseHelper.success(res, result, result.message);
    } catch (err: any) {
      return ApiResponseHelper.badRequest(
        res,
        err?.message === 'INVALID_FILE_MAGIC'
          ? 'Unsupported or corrupted file. Please upload a valid JPG, PNG, or PDF.'
          : err?.message || 'Aadhaar verification failed.'
      );
    }
  }
);

/**
 * Save / attach Cloudinary document URL + Aadhaar verification metadata for PG Owner review
 * POST /api/v1/aadhaar/records
 */
aadhaarRouter.post('/records', optionalAuth, (req: AuthenticatedRequest, res: Response) => {
  const { phone, resident_name, file_name, file_type, document_url, verification } = req.body || {};
  const isTenant = req.user && !STAFF_ROLES.includes(req.user.role);
  const cleanPhone = isTenant ? normalizePhone10(req.user?.phone) : normalizePhone10(phone);

  if (cleanPhone.length !== 10) {
    return ApiResponseHelper.badRequest(res, 'Valid 10-digit resident mobile number is required.');
  }

  const existing = aadhaarKycStore.get(cleanPhone);
  const resolvedVerification: AadhaarVerificationResult | undefined =
    verification || existing?.verification;

  if (!resolvedVerification) {
    return ApiResponseHelper.badRequest(res, 'Aadhaar verification result is required.');
  }

  const record: StoredAadhaarRecord = {
    phone: cleanPhone,
    resident_name:
      String(resident_name || resolvedVerification.details?.name || existing?.resident_name || 'Resident').trim(),
    file_name: String(file_name || existing?.file_name || 'aadhaar'),
    file_type: (file_type || resolvedVerification.fileType || existing?.file_type || 'JPG') as 'JPG' | 'PNG' | 'PDF',
    document_url: document_url ? String(document_url) : existing?.document_url,
    verification: resolvedVerification,
    uploaded_at: new Date().toISOString(),
  };

  aadhaarKycStore.set(cleanPhone, record);
  return ApiResponseHelper.success(res, record, 'Aadhaar KYC record saved', 201);
});

/**
 * List Aadhaar verification records + uploaded document URLs
 * - PG Owner / Manager / SuperAdmin: sees all residents (or filtered by ?phone=...)
 * - Resident: sees ONLY their own record
 * GET /api/v1/aadhaar/records
 */
aadhaarRouter.get('/records', authMiddleware, (req: AuthenticatedRequest, res: Response) => {
  const user = req.user!;
  const isStaff = STAFF_ROLES.includes(user.role);

  if (!isStaff) {
    const ownPhone = normalizePhone10(user.phone);
    const own = ownPhone ? aadhaarKycStore.get(ownPhone) : undefined;
    return ApiResponseHelper.success(res, { records: own ? [own] : [] });
  }

  const phoneFilter = normalizePhone10(req.query.phone);
  const all = Array.from(aadhaarKycStore.values()).sort(
    (a, b) => new Date(b.uploaded_at).getTime() - new Date(a.uploaded_at).getTime()
  );
  const filtered = phoneFilter ? all.filter((r) => r.phone === phoneFilter) : all;
  return ApiResponseHelper.success(res, { records: filtered });
});
