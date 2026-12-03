import React, { useRef, useState } from 'react';
import {
  Upload,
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
  initialResult?: AadhaarVerificationResult | null;
  onResult?: (payload: { file: File; result: AadhaarVerificationResult }) => void;
  title?: string;
  compact?: boolean;
}

const MAX_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_EXT = /\.(jpg|jpeg|png|pdf)$/i;

export const AadhaarUploadVerifier: React.FC<AadhaarUploadVerifierProps> = ({
  expectedName,
  initialResult = null,
  onResult,
  title = 'Aadhaar Verification (UIDAI Digital Signature / Secure QR)',
  compact = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [step, setStep] = useState<'idle' | 'validating' | 'extracting' | 'verifying' | 'done'>('idle');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AadhaarVerificationResult | null>(initialResult);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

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

      // Smooth visual step transition while backend runs Express validation + QR/PDF extraction + UIDAI verify
      const t1 = window.setTimeout(() => setStep('extracting'), 350);
      const t2 = window.setTimeout(() => setStep('verifying'), 900);

      const res = await fetch(`${API_BASE_URL}/aadhaar/verify`, {
        method: 'POST',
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
    } finally {
      if (inputRef.current) inputRef.current.value = '';
    }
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
            onClick={() => inputRef.current?.click()}
            disabled={isBusy}
            className="px-2.5 py-1.5 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 text-[11px] font-bold text-[#F2D7A4] hover:text-[#FFF5E1] flex items-center gap-1 shrink-0"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Re-upload</span>
          </button>
        )}
      </div>

      {/* Hidden File Input */}
      <input
        ref={inputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.pdf,image/jpeg,image/png,application/pdf"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Upload Dropzone */}
      {!result && !isBusy && (
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full p-4 rounded-2xl border-2 border-dashed border-[#D1A450]/55 hover:border-[#F2D7A4] bg-[#5C3311]/35 hover:bg-[#5C3311]/55 transition flex flex-col items-center justify-center gap-2 text-center"
        >
          <div className="w-10 h-10 rounded-xl bg-[#2E1A05] border border-[#D1A450]/50 text-[#D1A450] flex items-center justify-center">
            <Upload className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-extrabold text-[#FFF5E1]">
              Tap to Upload Aadhaar (JPG, PNG, or PDF)
            </p>
            <p className="text-[10px] text-[#F2D7A4]/80 mt-0.5">
              Offline UIDAI cryptographic verification • Full 12-digit number is never stored
            </p>
          </div>
        </button>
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
    </div>
  );
};
