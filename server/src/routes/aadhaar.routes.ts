import { Router, Request, Response, NextFunction } from 'express';
import multer from 'multer';
import { ApiResponseHelper } from '../utils/apiResponse.js';
import {
  detectValidatedFileType,
  loadUidaiPublicCerts,
  verifyUploadedAadhaar,
} from '../services/aadhaarVerification.service.js';

export const aadhaarRouter = Router();

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_MIMES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'application/pdf',
]);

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
  (req: Request, res: Response, next: NextFunction) => {
    upload.single('file')(req, res, (err: any) => {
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
  async (req: Request, res: Response) => {
    try {
      const file = req.file;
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
