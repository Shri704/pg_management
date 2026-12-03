import React, { useRef, useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  Camera,
  ShieldCheck,
  ShieldAlert,
  AlertTriangle,
  FileText,
  Image as ImageIcon,
  CheckCircle2,
  XCircle,
  RefreshCw,
  Loader2,
  Lock,
  X,
} from 'lucide-react';
import { API_BASE_URL } from '../lib/api';

export type AadhaarVerificationStatus =
  | 'VERIFIED'
  | 'INVALID_SIGNATURE'
  | 'PASSWORD_REQUIRED'
  | 'LEGACY_QR_UNVERIFIED'
  | 'CERT_NOT_CONFIGURED'
  | 'UNREADABLE_OR_NO_SIGNATURE';

export interface AadhaarVerificationResult {
  verified: boolean;
  status: AadhaarVerificationStatus;
  method: 'SECURE_QR' | 'PDF_SIGNATURE' | 'LEGACY_XML_QR' | 'NONE';
  fileType: 'JPG' | 'PNG' | 'PDF';
  signer?: string;
  issuer?: string;
  validFrom?: string;
  validTo?: string;
  integrityCheck?: boolean;
  signatureCheck?: boolean;
  uidaiAuthorityCheck?: boolean;
  details: {
    name?: string;
    dob?: string;
    gender?: string;
    maskedAadhaar?: string;
    careOf?: string;
    address?: string;
    pincode?: string;
    state?: string;
  };
  nameMatch: boolean | null;
  message: string;
  verifiedAt: string;
}

interface AadhaarUploadVerifierProps {
  expectedName?: string;
  phone?: string;
  initialResult?: AadhaarVerificationResult | null;
  onResult?: (payload: { file: File; result: AadhaarVerificationResult }) => void;
  title?: string;
  compact?: boolean;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = /\.(jpg|jpeg|png|pdf)$/i;

export const AadhaarUploadVerifier: React.FC<AadhaarUploadVerifierProps> = ({
  expectedName,
  phone,
  initialResult = null,
  onResult,
  title = 'Aadhaar Verification (UIDAI Digital Signature / Secure QR)',
  compact = false,
}) => {
  const imageInputRef = useRef<HTMLInputElement>(null);
  const pdfInputRef = useRef<HTMLInputElement>(null);
  const cameraFallbackInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [step, setStep] = useState<'idle' | 'validating' | 'extracting' | 'verifying' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AadhaarVerificationResult | null>(initialResult);
  const [showCameraModal, setShowCameraModal] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [cameraFacing, setCameraFacing] = useState<'environment' | 'user'>('environment');

  const stopCameraStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
  };

  useEffect(() => {
    return () => stopCameraStream();
  }, []);

  const verifyFile = async (file: File) => {
    setError(null);
    setResult(null);

    // Step 1: Client-side quick type & size check
    if (!ALLOWED_EXT.test(file.name) && !['image/jpeg', 'image/png', 'application/pdf'].includes(file.type)) {
      setError('Unsupported file type. Please upload an Aadhaar JPG, PNG, or PDF file.');
      return;
    }
    if (file.size > MAX_SIZE_BYTES) {
      setError('File exceeds 5 MB limit. Please upload a file smaller than 5 MB.');
      return;
    }

    setSelectedFile(file);
    setStep('validating');

    try {
      const formData = new FormData();
      formData.append('file', file);
      if (expectedName && expectedName.trim()) {
        formData.append('expectedName', expectedName.trim());
      }
      if (phone && phone.trim()) {
        formData.append('phone', phone.replace(/\D/g, '').slice(-10));
      }

      // Smooth visual step transition while backend runs Express validation + QR/PDF extraction + UIDAI verify
      const t1 = window.setTimeout(() => setStep('extracting'), 350);
      const t2 = window.setTimeout(() => setStep('verifying'), 900);

      const token = localStorage.getItem('auth_token');
      const headers: Record<string, string> = {};
      if (token) headers['Authorization'] = `Bearer ${token}`;

      const res = await fetch(`${API_BASE_URL}/aadhaar/verify`, {
        method: 'POST',
        headers,
        body: formData,
      });

      window.clearTimeout(t1);
      window.clearTimeout(t2);

      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        setStep('idle');
        setError(json?.message || 'Aadhaar verification request failed. Please try again.');
        return;
      }

      const verification: AadhaarVerificationResult = json.data;
      setResult(verification);
      setStep('done');
      onResult?.({ file, result: verification });
    } catch (err: any) {
      setStep('idle');
      setError(err?.message || 'Network error while verifying Aadhaar. Please check your connection.');
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await verifyFile(file);
  };

  const openLiveCamera = async () => {
    setCameraError(null);
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      // Fallback to native mobile camera picker if WebRTC camera API isn't available
      cameraFallbackInputRef.current?.click();
      return;
    }

    setShowCameraModal(true);
    const ok = await startCameraStream('environment');
    if (!ok) {
      setShowCameraModal(false);
      // Graceful fallback to native camera capture input (opens phone's back camera)
      cameraFallbackInputRef.current?.click();
    }
  };

  /**
   * Start a camera stream for the requested side.
   * Back camera strategy (works across Android Chrome, iOS Safari, Samsung Internet):
   *  1. facingMode: { exact: 'environment' }
   *  2. Pick a deviceId whose label contains back / rear / environment (last one = main lens on most Androids)
   *  3. facingMode: { ideal: 'environment' }
   */
  const startCameraStream = async (facing: 'environment' | 'user'): Promise<boolean> => {
    stopCameraStream();
    setCameraError(null);

    const baseRes = { width: { ideal: 1920 }, height: { ideal: 1080 } };
    const attempts: MediaStreamConstraints[] = [
      { video: { ...baseRes, facingMode: { exact: facing } }, audio: false },
    ];

    let stream: MediaStream | null = null;
    for (const c of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(c);
        break;
      } catch {
        // try next strategy
      }
    }

    // Strategy 2: choose camera by device label (labels are available after permission is granted once)
    if (!stream) {
      try {
        // Ask permission once so device labels become visible
        const tmp = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
        const devices = await navigator.mediaDevices.enumerateDevices();
        tmp.getTracks().forEach((t) => t.stop());
        const cams = devices.filter((d) => d.kind === 'videoinput');
        const isBack = (label: string) => /back|rear|environment|world|main/i.test(label);
        const matches = cams.filter((d) => (facing === 'environment' ? isBack(d.label) : !isBack(d.label)));
        const chosen =
          matches.length > 0
            ? matches[facing === 'environment' ? matches.length - 1 : 0]
            : cams.length > 1
            ? cams[facing === 'environment' ? cams.length - 1 : 0]
            : cams[0];
        if (chosen?.deviceId) {
          stream = await navigator.mediaDevices.getUserMedia({
            video: { ...baseRes, deviceId: { exact: chosen.deviceId } },
            audio: false,
          });
        }
      } catch {
        // fall through
      }
    }

    // Strategy 3: soft preference
    if (!stream) {
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { ...baseRes, facingMode: { ideal: facing } },
          audio: false,
        });
      } catch {
        return false;
      }
    }

    streamRef.current = stream;
    setCameraFacing(facing);
    window.setTimeout(() => {
      if (videoRef.current && streamRef.current) {
        videoRef.current.srcObject = streamRef.current;
        videoRef.current.play().catch(() => {});
      }
    }, 60);
    return true;
  };

  const flipCamera = async () => {
    const next = cameraFacing === 'environment' ? 'user' : 'environment';
    const ok = await startCameraStream(next);
    if (!ok) {
      setCameraError('Could not switch camera on this device.');
      await startCameraStream(cameraFacing);
    }
  };

  const closeLiveCamera = () => {
    stopCameraStream();
    setShowCameraModal(false);
    setCameraError(null);
  };

  const captureFromCamera = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) {
      setCameraError('Camera is still focusing. Please wait a second and tap Capture again.');
      return;
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob(
      (blob) => {
        if (!blob) {
          setCameraError('Could not capture photo. Please try again.');
          return;
        }
        const capturedFile = new File([blob], `aadhaar-camera-${Date.now()}.jpg`, {
          type: 'image/jpeg',
        });
        closeLiveCamera();
        void verifyFile(capturedFile);
      },
      'image/jpeg',
      0.94
    );
  };

  const isBusy = step === 'validating' || step === 'extracting' || step === 'verifying';

  return (
    <div
      className={`rounded-2xl border border-[#D1A450]/45 bg-[#2E1A05]/85 ${
        compact ? 'p-3.5' : 'p-4 sm:p-5'
      } space-y-3.5`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <h4 className="text-xs sm:text-sm font-black text-[#FFF5E1] flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#D1A450] shrink-0" />
            <span>{title}</span>
          </h4>
          <p className="text-[11px] text-[#F2D7A4]/85 mt-0.5">
            Upload e-Aadhaar <strong>PDF</strong> (UIDAI digital signature) or clear <strong>JPG/PNG</strong> (Secure QR) • Max 5 MB
          </p>
        </div>

        {result && (
          <button
            type="button"
            onClick={() => {
              setResult(null);
              setError(null);
              setStep('idle');
            }}
            disabled={isBusy}
            className="px-2.5 py-1.5 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 text-[11px] font-bold text-[#F2D7A4] hover:text-[#FFF5E1] flex items-center gap-1 shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Change</span>
          </button>
        )}
      </div>

      {/* Hidden File Inputs: Image, PDF, and Native Camera Fallback */}
      <input
        ref={imageInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,image/jpeg,image/png"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={pdfInputRef}
        type="file"
        accept=".pdf,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        ref={cameraFallbackInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* 3-Option Upload Bar: Live Camera / Image / e-Aadhaar PDF */}
      {!result && !isBusy && (
        <div className="space-y-2.5">
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={openLiveCamera}
              className="p-3 rounded-2xl border border-[#D1A450]/55 hover:border-[#F2D7A4] bg-[#5C3311]/45 hover:bg-[#5C3311]/70 transition flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-[#2E1A05] border border-[#D1A450]/50 text-[#D1A450] flex items-center justify-center">
                <Camera className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-[#FFF5E1] leading-tight">
                Live Camera
              </span>
              <span className="text-[9px] text-[#F2D7A4]/80">Scan Aadhaar</span>
            </button>

            <button
              type="button"
              onClick={() => imageInputRef.current?.click()}
              className="p-3 rounded-2xl border border-[#D1A450]/55 hover:border-[#F2D7A4] bg-[#5C3311]/45 hover:bg-[#5C3311]/70 transition flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-[#2E1A05] border border-[#D1A450]/50 text-[#D1A450] flex items-center justify-center">
                <ImageIcon className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-[#FFF5E1] leading-tight">
                Upload Image
              </span>
              <span className="text-[9px] text-[#F2D7A4]/80">JPG / PNG</span>
            </button>

            <button
              type="button"
              onClick={() => pdfInputRef.current?.click()}
              className="p-3 rounded-2xl border border-[#D1A450]/55 hover:border-[#F2D7A4] bg-[#5C3311]/45 hover:bg-[#5C3311]/70 transition flex flex-col items-center justify-center gap-1.5 text-center active:scale-[0.98]"
            >
              <div className="w-9 h-9 rounded-xl bg-[#2E1A05] border border-[#D1A450]/50 text-[#D1A450] flex items-center justify-center">
                <FileText className="w-4 h-4" />
              </div>
              <span className="text-[11px] font-extrabold text-[#FFF5E1] leading-tight">
                Upload PDF
              </span>
              <span className="text-[9px] text-[#F2D7A4]/80">e-Aadhaar</span>
            </button>
          </div>

          <p className="text-[10px] text-center text-[#F2D7A4]/80">
            Offline UIDAI cryptographic verification • Max 5 MB • Full 12-digit number is never stored
          </p>
        </div>
      )}

      {/* Live Multi-Step Verification Progress */}
      {isBusy && (
        <div className="p-4 rounded-2xl bg-[#5C3311]/45 border border-[#D1A450]/40 space-y-2.5">
          <div className="flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 text-[#D1A450] animate-spin shrink-0" />
            <span className="text-xs font-extrabold text-[#FFF5E1]">
              {step === 'validating'
                ? 'Validating file type & magic bytes...'
                : step === 'extracting'
                ? 'Extracting Secure QR Code / PDF Digital Signature...'
                : 'Validating UIDAI Digital Signature...'}
            </span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px] font-bold">
            <div
              className={`px-2 py-1 rounded-lg text-center ${
                step === 'validating'
                  ? 'bg-[#D1A450] text-[#2E1A05]'
                  : 'bg-emerald-500/20 text-emerald-300'
              }`}
            >
              1. File Check
            </div>
            <div
              className={`px-2 py-1 rounded-lg text-center ${
                step === 'extracting'
                  ? 'bg-[#D1A450] text-[#2E1A05]'
                  : step === 'verifying'
                  ? 'bg-emerald-500/20 text-emerald-300'
                  : 'bg-[#2E1A05]/70 text-[#F2D7A4]/60'
              }`}
            >
              2. Extract QR/Sig
            </div>
            <div
              className={`px-2 py-1 rounded-lg text-center ${
                step === 'verifying'
                  ? 'bg-[#D1A450] text-[#2E1A05]'
                  : 'bg-[#2E1A05]/70 text-[#F2D7A4]/60'
              }`}
            >
              3. UIDAI Verify
            </div>
          </div>
        </div>
      )}

      {/* Validation Error Banner */}
      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-bold flex items-start gap-2">
          <XCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Verification Result Card */}
      {result && (
        <div
          className={`p-4 rounded-2xl border space-y-3 ${
            result.verified
              ? 'bg-emerald-950/45 border-emerald-400/45'
              : result.status === 'INVALID_SIGNATURE'
              ? 'bg-rose-950/45 border-rose-400/45'
              : 'bg-amber-950/45 border-[#D1A450]/55'
          }`}
        >
          {/* Status Header */}
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              {result.verified ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
              ) : result.status === 'INVALID_SIGNATURE' ? (
                <ShieldAlert className="w-5 h-5 text-rose-400 shrink-0" />
              ) : (
                <AlertTriangle className="w-5 h-5 text-[#F2D7A4] shrink-0" />
              )}
              <div className="min-w-0">
                <p
                  className={`text-xs sm:text-sm font-black ${
                    result.verified
                      ? 'text-emerald-300'
                      : result.status === 'INVALID_SIGNATURE'
                      ? 'text-rose-300'
                      : 'text-[#F2D7A4]'
                  }`}
                >
                  {result.verified
                    ? 'UIDAI Digital Signature Verified'
                    : result.status === 'INVALID_SIGNATURE'
                    ? 'UIDAI Signature Invalid / Tampered'
                    : result.status === 'PASSWORD_REQUIRED'
                    ? 'Encrypted e-Aadhaar PDF'
                    : result.status === 'LEGACY_QR_UNVERIFIED'
                    ? 'Legacy Aadhaar QR — Manual Review'
                    : result.status === 'CERT_NOT_CONFIGURED'
                    ? 'Secure QR Decoded — UIDAI Cert Pending'
                    : 'Manual Owner Review Required'}
                </p>
                <p className="text-[11px] text-[#FFF5E1]/85 mt-0.5">{result.message}</p>
              </div>
            </div>

            <span className="px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-[#2E1A05]/80 text-[#F2D7A4] border border-[#D1A450]/40 shrink-0 flex items-center gap-1">
              {result.fileType === 'PDF' ? (
                <FileText className="w-3 h-3 text-[#D1A450]" />
              ) : (
                <ImageIcon className="w-3 h-3 text-[#D1A450]" />
              )}
              {result.fileType}
            </span>
          </div>

          {/* Cryptographic Check Pills */}
          {(result.method === 'SECURE_QR' || result.method === 'PDF_SIGNATURE') && (
            <div className="flex flex-wrap gap-1.5 text-[10px] font-extrabold">
              <span className="px-2.5 py-1 rounded-full bg-[#2E1A05]/80 text-[#F2D7A4] border border-[#A66B2E]/40">
                Method: {result.method === 'PDF_SIGNATURE' ? 'e-Aadhaar PDF PKCS#7' : 'UIDAI Secure QR'}
              </span>
              {typeof result.integrityCheck === 'boolean' && (
                <span
                  className={`px-2.5 py-1 rounded-full border ${
                    result.integrityCheck
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                  }`}
                >
                  {result.integrityCheck ? '✓ Integrity Intact' : '✕ Tampered'}
                </span>
              )}
              {typeof result.signatureCheck === 'boolean' && (
                <span
                  className={`px-2.5 py-1 rounded-full border ${
                    result.signatureCheck
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                  }`}
                >
                  {result.signatureCheck ? '✓ RSA Signature Valid' : '✕ RSA Invalid'}
                </span>
              )}
              {typeof result.uidaiAuthorityCheck === 'boolean' && (
                <span
                  className={`px-2.5 py-1 rounded-full border ${
                    result.uidaiAuthorityCheck
                      ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/40'
                      : 'bg-rose-500/20 text-rose-300 border-rose-400/40'
                  }`}
                >
                  {result.uidaiAuthorityCheck ? '✓ Official UIDAI Authority' : '✕ Non-UIDAI Signer'}
                </span>
              )}
            </div>
          )}

          {/* Extracted Aadhaar Details (Masked) */}
          {(result.details.name || result.details.maskedAadhaar || result.details.dob || result.signer) && (
            <div className="grid grid-cols-2 gap-2 text-[11px] bg-[#2E1A05]/75 p-3 rounded-xl border border-[#A66B2E]/35">
              {result.details.name && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Name on Aadhaar</span>
                  <span className="font-extrabold text-[#FFF5E1]">{result.details.name}</span>
                </div>
              )}
              {result.details.maskedAadhaar && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Masked Aadhaar</span>
                  <span className="font-extrabold text-[#FFF5E1] tracking-wider">
                    {result.details.maskedAadhaar}
                  </span>
                </div>
              )}
              {result.details.dob && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Date of Birth</span>
                  <span className="font-bold text-[#F2D7A4]">{result.details.dob}</span>
                </div>
              )}
              {result.details.gender && (
                <div>
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Gender</span>
                  <span className="font-bold text-[#F2D7A4]">{result.details.gender}</span>
                </div>
              )}
              {result.signer && (
                <div className="col-span-2">
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Digital Signer</span>
                  <span className="font-semibold text-[#F2D7A4] break-all">{result.signer}</span>
                </div>
              )}
              {result.nameMatch !== null && (
                <div className="col-span-2 pt-1 border-t border-[#A66B2E]/25 flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase text-[#D1A450]">Name Match Check</span>
                  <span
                    className={`text-[11px] font-extrabold ${
                      result.nameMatch ? 'text-emerald-300' : 'text-amber-300'
                    }`}
                  >
                    {result.nameMatch ? '✓ Matches Profile Name' : '⚠ Differs from Profile Name'}
                  </span>
                </div>
              )}
            </div>
          )}

          {selectedFile && (
            <p className="text-[10px] text-[#F2D7A4]/75 flex items-center gap-1.5">
              <Lock className="w-3 h-3 text-[#D1A450]" />
              <span className="truncate">
                File: {selectedFile.name} ({(selectedFile.size / 1024).toFixed(0)} KB) • Verified{' '}
                {new Date(result.verifiedAt).toLocaleTimeString('en-IN', {
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </span>
            </p>
          )}
        </div>
      )}

      {/* Live Camera Capture Modal (Portaled above all headers/navbars) */}
      {showCameraModal &&
        createPortal(
          <div className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/85 backdrop-blur-sm">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] rounded-3xl p-4 sm:p-5 max-w-md w-full border border-[#D1A450]/55 shadow-2xl space-y-3 text-[#FFF5E1]">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-black flex items-center gap-1.5">
                    <Camera className="w-4 h-4 text-[#D1A450]" />
                    <span>Capture Aadhaar Card</span>
                  </h3>
                  <p className="text-[11px] text-[#F2D7A4]">
                    Hold the Aadhaar Secure QR clearly inside the frame
                  </p>
                </div>
                <button
                  type="button"
                  onClick={closeLiveCamera}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4] hover:text-[#FFF5E1] border border-[#A66B2E]/40"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative rounded-2xl overflow-hidden bg-black aspect-[4/3] border border-[#D1A450]/45">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className={`w-full h-full object-cover ${cameraFacing === 'user' ? '-scale-x-100' : ''}`}
                />
                {/* Aadhaar Alignment Frame */}
                <div className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-[#F2D7A4]/80" />
                <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full bg-black/60 text-[10px] font-bold text-[#F2D7A4]">
                  {cameraFacing === 'environment' ? 'Back Camera' : 'Front Camera'}
                </span>
                <button
                  type="button"
                  onClick={flipCamera}
                  className="absolute bottom-2 right-2 px-3 py-1.5 rounded-full bg-black/65 border border-[#D1A450]/60 text-[11px] font-bold text-[#FFF5E1] flex items-center gap-1.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-[#D1A450]" />
                  <span>Switch to {cameraFacing === 'environment' ? 'Front' : 'Back'}</span>
                </button>
              </div>

              {cameraError && (
                <p className="text-xs font-bold text-rose-300 text-center">{cameraError}</p>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={closeLiveCamera}
                  className="flex-1 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/50 text-xs font-bold text-[#F2D7A4]"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={captureFromCamera}
                  className="flex-[2] py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] text-xs font-black shadow-lg flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-4 h-4" />
                  <span>Capture &amp; Verify</span>
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
