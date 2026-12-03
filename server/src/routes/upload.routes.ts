import crypto from 'crypto';
import { Router, Request, Response, NextFunction } from 'express';
import { ApiResponseHelper } from '../utils/apiResponse.js';

export const uploadRouter = Router();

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
