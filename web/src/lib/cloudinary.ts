/**
 * PG Mate — Cloudinary Image & Document Uploader
 * - Auto-compresses large mobile camera photos (< 400KB) for fast uploads.
 * - Mode A (Direct Unsigned): Uses VITE_CLOUDINARY_CLOUD_NAME + VITE_CLOUDINARY_UPLOAD_PRESET if configured.
 * - Mode B (Signed Backend): Uses Render backend POST /api/v1/uploads/cloudinary (CLOUDINARY_* env vars).
 * - Safe Fallback: Returns compressed Data URL if Cloudinary keys are not configured yet (never crashes).
 */

import { apiRequest } from './api';

const readFileAsDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read file'));
    reader.readAsDataURL(file);
  });

const compressImageFile = async (file: File, maxDim = 1400, quality = 0.82): Promise<string> => {
  const dataUrl = await readFileAsDataUrl(file);
  if (!file.type.startsWith('image/')) {
    return dataUrl;
  }

  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width >= height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(dataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
};

export async function uploadToCloudinary(
  file: File,
  folder: string = 'pg-mate/uploads'
): Promise<string> {
  const preparedDataUrl = await compressImageFile(file);

  // Mode A: Direct unsigned Cloudinary upload from browser (fastest when preset is configured)
  const cloudName = (import.meta.env.VITE_CLOUDINARY_CLOUD_NAME || '').trim();
  const uploadPreset = (import.meta.env.VITE_CLOUDINARY_UPLOAD_PRESET || '').trim();

  if (cloudName && uploadPreset) {
    try {
      const formData = new FormData();
      formData.append('file', preparedDataUrl);
      formData.append('upload_preset', uploadPreset);
      formData.append('folder', folder);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/auto/upload`,
        { method: 'POST', body: formData }
      );
      const json = await res.json();
      if (res.ok && json?.secure_url) {
        return json.secure_url as string;
      }
    } catch (err) {
      console.warn('Direct Cloudinary upload fallback:', err);
    }
  }

  // Mode B: Signed upload via our Render backend (/api/v1/uploads/cloudinary)
  try {
    const resp = await apiRequest<{ secure_url: string }>('/uploads/cloudinary', {
      method: 'POST',
      body: JSON.stringify({ file: preparedDataUrl, folder }),
    });
    if (resp?.secure_url) {
      return resp.secure_url;
    }
  } catch {
    // Graceful fallback to compressed data URL until Cloudinary keys are added
  }

  return preparedDataUrl;
}
