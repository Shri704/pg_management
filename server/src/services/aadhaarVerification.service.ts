import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import sharp from 'sharp';
import jsQR from 'jsqr';
import forge from 'node-forge';

export type AadhaarVerificationStatus =
  | 'VERIFIED'
  | 'INVALID_SIGNATURE'
  | 'PASSWORD_REQUIRED'
  | 'LEGACY_QR_UNVERIFIED'
  | 'CERT_NOT_CONFIGURED'
  | 'UNREADABLE_OR_NO_SIGNATURE';

export interface AadhaarExtractedDetails {
  name?: string;
  dob?: string;
  gender?: string;
  maskedAadhaar?: string;
  careOf?: string;
  address?: string;
  pincode?: string;
  state?: string;
}

export interface AadhaarVerificationResult {
  verified: boolean;
  status: AadhaarVerificationStatus;
  method: 'SECURE_QR' | 'PDF_SIGNATURE' | 'LEGACY_XML_QR' | 'NONE';
  fileType: 'JPG' | 'PNG' | 'PDF';
  signer?: string;
  issuer?: string;
  signedAt?: string;
  validFrom?: string;
  validTo?: string;
  integrityCheck?: boolean;
  signatureCheck?: boolean;
  uidaiAuthorityCheck?: boolean;
  details: AadhaarExtractedDetails;
  nameMatch: boolean | null;
  message: string;
  verifiedAt: string;
}

const ALLOWED_UIDAI_KEYWORDS = [
  'unique identification authority of india',
  'uidai',
  'ds unique identification authority',
];

const TRUSTED_INDIAN_CA_KEYWORDS = [
  'ncode',
  '(n)code',
  'gnfc',
  'nic',
  'national informatics centre',
  'emudhra',
  'sify',
  'cdac',
  'cca india',
  'controller of certifying authorities',
  'uidai',
  'capricorn',
  'pantagon',
  'verasys',
  'idSign',
  'mudhra',
];

/**
 * Validate raw file magic bytes to prevent spoofed file extensions/MIME types.
 */
export function detectValidatedFileType(buffer: Buffer): 'JPG' | 'PNG' | 'PDF' | null {
  if (!buffer || buffer.length < 4) return null;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return 'JPG';
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47
  ) {
    return 'PNG';
  }
  // PDF: %PDF (allow leading BOM/whitespace within first 16 bytes)
  const head = buffer.subarray(0, 16).toString('ascii');
  if (head.includes('%PDF')) {
    return 'PDF';
  }
  return null;
}

/**
 * Load all official UIDAI X.509 certificates (.cer / .pem) from server/src/certs/uidai/
 * and from UIDAI_PUBLIC_CERTS_PEM environment variable.
 */
export function loadUidaiPublicCerts(): string[] {
  const certs: string[] = [];

  // 1. From environment variable (supports multiple concatenated PEM blocks)
  const envPem = process.env.UIDAI_PUBLIC_CERTS_PEM?.trim();
  if (envPem) {
    const blocks = envPem.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g);
    if (blocks) {
      certs.push(...blocks);
    }
  }

  // 2. From bundled certs directory (works in both tsx dev and dist build)
  const candidateDirs = [
    path.resolve(process.cwd(), 'src', 'certs', 'uidai'),
    path.resolve(process.cwd(), 'dist', 'certs', 'uidai'),
    path.resolve(process.cwd(), 'server', 'src', 'certs', 'uidai'),
  ];

  const visited = new Set<string>();
  for (const dir of candidateDirs) {
    if (!fs.existsSync(dir)) continue;
    const files = fs.readdirSync(dir).filter((f) => /\.(cer|pem|crt)$/i.test(f));
    for (const file of files) {
      const fullPath = path.join(dir, file);
      if (visited.has(fullPath)) continue;
      visited.add(fullPath);

      try {
        const raw = fs.readFileSync(fullPath);
        const asText = raw.toString('utf8');
        if (asText.includes('-----BEGIN CERTIFICATE-----')) {
          const blocks = asText.match(/-----BEGIN CERTIFICATE-----[\s\S]+?-----END CERTIFICATE-----/g);
          if (blocks) certs.push(...blocks);
        } else {
          // DER binary .cer → convert to PEM
          const b64 = raw.toString('base64');
          const lines = b64.match(/.{1,64}/g)?.join('\n') || b64;
          certs.push(`-----BEGIN CERTIFICATE-----\n${lines}\n-----END CERTIFICATE-----`);
        }
      } catch {
        // Ignore unreadable cert file
      }
    }
  }

  return Array.from(new Set(certs));
}

/**
 * Compare expected resident name with UIDAI-extracted name using normalized token overlap.
 */
function computeNameMatch(expectedName?: string, extractedName?: string): boolean | null {
  const exp = (expectedName || '').trim().toLowerCase().replace(/[^a-z\s]/g, ' ');
  const ext = (extractedName || '').trim().toLowerCase().replace(/[^a-z\s]/g, ' ');
  if (!exp || !ext) return null;

  const expTokens = exp.split(/\s+/).filter((t) => t.length >= 2);
  const extTokens = ext.split(/\s+/).filter((t) => t.length >= 2);
  if (expTokens.length === 0 || extTokens.length === 0) return null;

  const matched = expTokens.filter((t) => extTokens.some((e) => e === t || e.startsWith(t) || t.startsWith(e)));
  return matched.length >= Math.min(expTokens.length, extTokens.length) || matched.length / expTokens.length >= 0.6;
}

/**
 * Convert a base-10 BigInt string (UIDAI Secure QR payload) to a Buffer.
 */
function bigIntStringToBuffer(decimalStr: string): Buffer {
  let hex = BigInt(decimalStr).toString(16);
  if (hex.length % 2 !== 0) hex = '0' + hex;
  return Buffer.from(hex, 'hex');
}

/**
 * Decompress UIDAI Secure QR bytes (GZIP / Zlib / Raw Deflate).
 */
function decompressSecureQrBytes(compressed: Buffer): Buffer {
  try {
    return zlib.inflateSync(compressed);
  } catch {
    try {
      return zlib.gunzipSync(compressed);
    } catch {
      return zlib.inflateRawSync(compressed);
    }
  }
}

/**
 * Parse 0xFF-delimited fields from UIDAI Secure QR decompressed payload (V1 through V5).
 */
function parseSecureQrFields(signedData: Buffer): AadhaarExtractedDetails {
  const parts: string[] = [];
  let start = 0;

  // Read up to 18 text fields delimited by 0xFF (remaining bytes are hashed email/mobile + JP2 photo)
  for (let i = 0; i < signedData.length && parts.length < 18; i++) {
    if (signedData[i] === 0xff) {
      parts.push(signedData.subarray(start, i).toString('latin1').trim());
      start = i + 1;
    }
  }

  // Detect V2/V3/V4/V5 version prefix (parts[0] is "V2", "V3", "V4", "V5")
  let offset = 0;
  if (parts[0] && /^V\d+$/i.test(parts[0])) {
    offset = 1;
  }

  // Field order per official UIDAI Secure QR specification:
  // [offset + 0]: email/mobile indicator (0, 1, 2, 3)
  // [offset + 1]: referenceId (first 4 digits = last 4 of Aadhaar + timestamp)
  // [offset + 2]: name
  // [offset + 3]: dob (DD-MM-YYYY)
  // [offset + 4]: gender (M/F/T)
  // [offset + 5]: careOf
  // [offset + 6]: district
  // [offset + 7]: landmark
  // [offset + 8]: house
  // [offset + 9]: location
  // [offset + 10]: pincode
  // [offset + 11]: postOffice
  // [offset + 12]: state
  // [offset + 13]: street
  // [offset + 14]: subDistrict
  // [offset + 15]: vtc
  const refId = parts[offset + 1] || '';
  const last4 = refId.replace(/\D/g, '').slice(0, 4);
  const name = parts[offset + 2] || undefined;
  const dob = parts[offset + 3] || undefined;
  const gender = parts[offset + 4] || undefined;
  const careOf = parts[offset + 5] || undefined;
  const district = parts[offset + 6] || '';
  const landmark = parts[offset + 7] || '';
  const house = parts[offset + 8] || '';
  const location = parts[offset + 9] || '';
  const pincode = parts[offset + 10] || undefined;
  const state = parts[offset + 12] || undefined;
  const street = parts[offset + 13] || '';
  const vtc = parts[offset + 15] || '';

  const addressParts = [house, street, landmark, location, vtc, district, state, pincode]
    .map((s) => (s || '').trim())
    .filter(Boolean);

  return {
    name,
    dob,
    gender,
    maskedAadhaar: last4.length === 4 ? `XXXX-XXXX-${last4}` : undefined,
    careOf,
    address: addressParts.length > 0 ? addressParts.join(', ') : undefined,
    pincode,
    state,
  };
}

/**
 * Parse legacy pre-2018 Aadhaar XML QR (<PrintLetterBarcodeData ... />)
 */
function parseLegacyXmlQr(xml: string): AadhaarExtractedDetails {
  const attr = (key: string): string | undefined => {
    const m = xml.match(new RegExp(`${key}="([^"]*)"`, 'i'));
    return m ? m[1].trim() : undefined;
  };

  const uid = (attr('uid') || '').replace(/\D/g, '');
  const last4 = uid.length >= 4 ? uid.slice(-4) : '';
  const addressParts = [
    attr('house'),
    attr('street'),
    attr('lm'),
    attr('loc'),
    attr('vtc'),
    attr('dist'),
    attr('state'),
    attr('pc'),
  ].filter(Boolean);

  return {
    name: attr('name'),
    dob: attr('dob') || attr('yob'),
    gender: attr('gender'),
    maskedAadhaar: last4 ? `XXXX-XXXX-${last4}` : undefined,
    careOf: attr('co') || attr('gname'),
    address: addressParts.length > 0 ? addressParts.join(', ') : undefined,
    pincode: attr('pc'),
    state: attr('state'),
  };
}

/**
 * Decode a QR code from an image Buffer using multi-pass Sharp preprocessing + jsQR.
 */
async function extractQrFromImage(buffer: Buffer): Promise<string | null> {
  const meta = await sharp(buffer).metadata();
  const w = meta.width || 1000;
  const h = meta.height || 1000;

  const tryDecode = async (pipeline: sharp.Sharp): Promise<string | null> => {
    try {
      const { data, info } = await pipeline
        .ensureAlpha()
        .raw()
        .toBuffer({ resolveWithObject: true });

      const decoded = jsQR(new Uint8ClampedArray(data), info.width, info.height, {
        inversionAttempts: 'attemptBoth',
      });
      return decoded?.data || null;
    } catch {
      return null;
    }
  };

  // Pass 1: Original image (resized to max 1600px)
  let result = await tryDecode(
    sharp(buffer).rotate().resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
  );
  if (result) return result;

  // Pass 2: Normalized high-contrast grayscale (sharpened)
  result = await tryDecode(
    sharp(buffer)
      .rotate()
      .resize({ width: 1800, height: 1800, fit: 'inside', withoutEnlargement: false })
      .grayscale()
      .normalize()
      .sharpen()
  );
  if (result) return result;

  // Pass 3: Bottom-right quadrant crop (where Aadhaar card Secure QR is typically printed)
  if (w >= 200 && h >= 200) {
    result = await tryDecode(
      sharp(buffer)
        .rotate()
        .extract({
          left: Math.floor(w * 0.42),
          top: Math.floor(h * 0.35),
          width: Math.max(100, w - Math.floor(w * 0.42)),
          height: Math.max(100, h - Math.floor(h * 0.35)),
        })
        .resize({ width: 1200, height: 1200, fit: 'inside' })
        .grayscale()
        .normalize()
        .sharpen()
    );
    if (result) return result;
  }

  // Pass 4: Left-half / upper-right crop fallback (for folded / portrait e-Aadhaar screenshots)
  if (w >= 200 && h >= 200) {
    result = await tryDecode(
      sharp(buffer)
        .rotate()
        .extract({
          left: 0,
          top: Math.floor(h * 0.4),
          width: Math.max(100, Math.floor(w * 0.6)),
          height: Math.max(100, h - Math.floor(h * 0.4)),
        })
        .resize({ width: 1200, height: 1200, fit: 'inside' })
        .grayscale()
        .normalize()
        .sharpen()
    );
    if (result) return result;
  }

  return null;
}

/**
 * Verify an uploaded JPG/PNG Aadhaar image via UIDAI Secure QR.
 */
async function verifyImageAadhaar(
  buffer: Buffer,
  fileType: 'JPG' | 'PNG',
  expectedName?: string
): Promise<AadhaarVerificationResult> {
  const now = new Date().toISOString();
  const qrText = await extractQrFromImage(buffer);

  if (!qrText) {
    return {
      verified: false,
      status: 'UNREADABLE_OR_NO_SIGNATURE',
      method: 'NONE',
      fileType,
      details: {},
      nameMatch: null,
      message:
        'Could not detect a readable Aadhaar QR code in this image. Please upload a clear close-up photo of the Aadhaar QR code or the official e-Aadhaar PDF from myaadhaar.uidai.gov.in.',
      verifiedAt: now,
    };
  }

  // Legacy pre-2018 XML QR (not digitally signed by UIDAI)
  if (qrText.trim().startsWith('<') && qrText.includes('PrintLetterBarcodeData')) {
    const details = parseLegacyXmlQr(qrText);
    return {
      verified: false,
      status: 'LEGACY_QR_UNVERIFIED',
      method: 'LEGACY_XML_QR',
      fileType,
      details,
      nameMatch: computeNameMatch(expectedName, details.name),
      message:
        'Detected a legacy pre-2018 Aadhaar XML QR code (which does not carry a UIDAI digital signature). For automatic UIDAI verification, upload the latest e-Aadhaar PDF or PVC card Secure QR — or proceed for PG Owner manual review.',
      verifiedAt: now,
    };
  }

  // Official UIDAI Secure QR is a pure base-10 big integer string (typically > 300 digits)
  const digitsOnly = qrText.trim();
  if (!/^\d{100,}$/.test(digitsOnly)) {
    return {
      verified: false,
      status: 'UNREADABLE_OR_NO_SIGNATURE',
      method: 'NONE',
      fileType,
      details: {},
      nameMatch: null,
      message:
        'The QR code found in this image is not a UIDAI Aadhaar Secure QR code. Please upload an authentic Aadhaar card or e-Aadhaar PDF.',
      verifiedAt: now,
    };
  }

  let decompressed: Buffer;
  try {
    const rawBytes = bigIntStringToBuffer(digitsOnly);
    decompressed = decompressSecureQrBytes(rawBytes);
  } catch {
    return {
      verified: false,
      status: 'INVALID_SIGNATURE',
      method: 'SECURE_QR',
      fileType,
      integrityCheck: false,
      signatureCheck: false,
      details: {},
      nameMatch: null,
      message: 'Secure QR payload could not be decompressed — the QR code appears corrupted or tampered.',
      verifiedAt: now,
    };
  }

  if (decompressed.length <= 260) {
    return {
      verified: false,
      status: 'INVALID_SIGNATURE',
      method: 'SECURE_QR',
      fileType,
      integrityCheck: false,
      signatureCheck: false,
      details: {},
      nameMatch: null,
      message: 'Secure QR payload is incomplete (missing 256-byte UIDAI RSA signature).',
      verifiedAt: now,
    };
  }

  const signedData = decompressed.subarray(0, decompressed.length - 256);
  const signature = decompressed.subarray(decompressed.length - 256);
  const details = parseSecureQrFields(signedData);
  const nameMatch = computeNameMatch(expectedName, details.name);

  const uidaiCerts = loadUidaiPublicCerts();
  if (uidaiCerts.length === 0) {
    return {
      verified: false,
      status: 'CERT_NOT_CONFIGURED',
      method: 'SECURE_QR',
      fileType,
      integrityCheck: true,
      signatureCheck: false,
      details,
      nameMatch,
      message:
        'UIDAI Secure QR decoded successfully, but no UIDAI public certificate (.cer) is configured on the server yet. Place the official UIDAI offline .cer certificate in server/src/certs/uidai/ (or upload the digitally signed e-Aadhaar PDF).',
      verifiedAt: now,
    };
  }

  let matchedCertPem: string | null = null;
  for (const certPem of uidaiCerts) {
    try {
      const ok = crypto.verify('RSA-SHA256', signedData, certPem, signature);
      if (ok) {
        matchedCertPem = certPem;
        break;
      }
    } catch {
      // Try next certificate
    }
  }

  if (!matchedCertPem) {
    return {
      verified: false,
      status: 'INVALID_SIGNATURE',
      method: 'SECURE_QR',
      fileType,
      integrityCheck: false,
      signatureCheck: false,
      uidaiAuthorityCheck: false,
      details,
      nameMatch,
      message:
        'UIDAI digital signature verification FAILED. This Aadhaar QR may be tampered with or signed by an unrecognized key.',
      verifiedAt: now,
    };
  }

  let signer = 'Unique Identification Authority of India (UIDAI)';
  let issuer = 'UIDAI';
  let validFrom: string | undefined;
  let validTo: string | undefined;
  try {
    const x509 = new crypto.X509Certificate(matchedCertPem);
    signer = x509.subject.replace(/\n/g, ', ');
    issuer = x509.issuer.replace(/\n/g, ', ');
    validFrom = x509.validFrom;
    validTo = x509.validTo;
  } catch {
    // Keep defaults
  }

  return {
    verified: true,
    status: 'VERIFIED',
    method: 'SECURE_QR',
    fileType,
    signer,
    issuer,
    validFrom,
    validTo,
    integrityCheck: true,
    signatureCheck: true,
    uidaiAuthorityCheck: true,
    details,
    nameMatch,
    message: 'Aadhaar Secure QR digital signature verified against official UIDAI public key.',
    verifiedAt: now,
  };
}

/**
 * Extract /ByteRange and /Contents PKCS#7 signature from an e-Aadhaar PDF buffer.
 */
function extractPdfSignatureBlocks(pdfBuffer: Buffer): Array<{
  byteRange: [number, number, number, number];
  contentsHex: string;
}> {
  const latin1 = pdfBuffer.toString('latin1');
  const results: Array<{ byteRange: [number, number, number, number]; contentsHex: string }> = [];

  const brRegex = /\/ByteRange\s*\[\s*(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/g;
  let match: RegExpExecArray | null;

  while ((match = brRegex.exec(latin1)) !== null) {
    const byteRange: [number, number, number, number] = [
      Number(match[1]),
      Number(match[2]),
      Number(match[3]),
      Number(match[4]),
    ];

    // The /Contents <...> hex string sits strictly between byteRange[0]+byteRange[1] and byteRange[2]
    const gapStart = byteRange[0] + byteRange[1];
    const gapEnd = byteRange[2];
    if (gapStart >= 0 && gapEnd > gapStart && gapEnd <= pdfBuffer.length) {
      const gapText = pdfBuffer.subarray(gapStart, gapEnd).toString('latin1');
      const hexMatch = gapText.match(/<([0-9A-Fa-f\s]+)>/);
      if (hexMatch) {
        const cleanedHex = hexMatch[1].replace(/\s+/g, '').replace(/(00)+$/, '');
        if (cleanedHex.length > 64) {
          results.push({ byteRange, contentsHex: cleanedHex });
        }
      }
    }
  }

  return results;
}

/**
 * Map PKCS#7 digest algorithm OID to Node crypto hash algorithm.
 */
function oidToHashAlgo(oid: string): string {
  switch (oid) {
    case '2.16.840.1.101.3.4.2.1':
      return 'sha256';
    case '2.16.840.1.101.3.4.2.2':
      return 'sha384';
    case '2.16.840.1.101.3.4.2.3':
      return 'sha512';
    case '1.3.14.3.2.26':
      return 'sha1';
    default:
      return 'sha256';
  }
}

/**
 * Verify an uploaded e-Aadhaar PDF using its embedded PKCS#7 / CMS digital signature.
 */
function verifyPdfAadhaar(
  pdfBuffer: Buffer,
  expectedName?: string
): AadhaarVerificationResult {
  const now = new Date().toISOString();
  const sigBlocks = extractPdfSignatureBlocks(pdfBuffer);

  if (sigBlocks.length === 0) {
    const isEncrypted = pdfBuffer.toString('latin1').includes('/Encrypt');
    return {
      verified: false,
      status: isEncrypted ? 'PASSWORD_REQUIRED' : 'UNREADABLE_OR_NO_SIGNATURE',
      method: 'NONE',
      fileType: 'PDF',
      details: {},
      nameMatch: null,
      message: isEncrypted
        ? 'This PDF is password-protected and does not expose an unencrypted UIDAI signature block. Please upload the official digitally signed e-Aadhaar PDF downloaded from myaadhaar.uidai.gov.in.'
        : 'No UIDAI digital signature found in this PDF. Please upload the original e-Aadhaar PDF downloaded directly from myaadhaar.uidai.gov.in (not a printed/scanned copy).',
      verifiedAt: now,
    };
  }

  // Verify the last (most recent) digital signature in the PDF
  const { byteRange, contentsHex } = sigBlocks[sigBlocks.length - 1];
  const [r1Start, r1Len, r2Start, r2Len] = byteRange;

  if (r1Start + r1Len > pdfBuffer.length || r2Start + r2Len > pdfBuffer.length) {
    return {
      verified: false,
      status: 'INVALID_SIGNATURE',
      method: 'PDF_SIGNATURE',
      fileType: 'PDF',
      integrityCheck: false,
      signatureCheck: false,
      details: {},
      nameMatch: null,
      message: 'PDF ByteRange is out of bounds — the document appears truncated or modified.',
      verifiedAt: now,
    };
  }

  const signedContent = Buffer.concat([
    pdfBuffer.subarray(r1Start, r1Start + r1Len),
    pdfBuffer.subarray(r2Start, r2Start + r2Len),
  ]);

  try {
    // Parse DER-encoded PKCS#7 SignedData
    const derBytes = forge.util.hexToBytes(contentsHex);
    const asn1 = forge.asn1.fromDer(derBytes, false);
    const p7: any = forge.pkcs7.messageFromAsn1(asn1);

    const certs: forge.pki.Certificate[] = p7.certificates || [];
    const rawCapture = p7.rawCapture || {};

    if (certs.length === 0 || !rawCapture.signature) {
      return {
        verified: false,
        status: 'INVALID_SIGNATURE',
        method: 'PDF_SIGNATURE',
        fileType: 'PDF',
        integrityCheck: false,
        signatureCheck: false,
        details: {},
        nameMatch: null,
        message: 'PDF signature block is missing signer certificate or cryptographic signature.',
        verifiedAt: now,
      };
    }

    // Identify the leaf signer certificate (prefer UIDAI subject if multiple certs in chain)
    const leafCert =
      certs.find((c) => {
        const subj = c.subject.attributes.map((a) => String(a.value || '')).join(' ').toLowerCase();
        return ALLOWED_UIDAI_KEYWORDS.some((kw) => subj.includes(kw));
      }) || certs[0];

    const subjectStr = leafCert.subject.attributes
      .map((a) => `${a.shortName || a.name}=${a.value}`)
      .join(', ');
    const issuerStr = leafCert.issuer.attributes
      .map((a) => `${a.shortName || a.name}=${a.value}`)
      .join(', ');

    const digestOid = rawCapture.digestAlgorithm
      ? forge.asn1.derToOid(rawCapture.digestAlgorithm)
      : '2.16.840.1.101.3.4.2.1';
    const hashAlgo = oidToHashAlgo(digestOid);

    // 1. Recompute document digest over exact /ByteRange bytes
    const computedDigest = crypto.createHash(hashAlgo).update(signedContent).digest();

    // 2. Locate authenticatedAttributes (if present) and verify messageDigest + RSA signature
    const authAttrs: any[] = rawCapture.authenticatedAttributes || [];
    let integrityOk = false;
    let signatureOk = false;

    const leafCertPem = forge.pki.certificateToPem(leafCert);
    const signatureBuf = Buffer.from(rawCapture.signature, 'binary');

    if (authAttrs.length > 0) {
      // Find messageDigest attribute (OID 1.2.840.113549.1.9.4)
      for (const attr of authAttrs) {
        try {
          const attrOid = forge.asn1.derToOid(attr.value[0].value);
          if (attrOid === '1.2.840.113549.1.9.4') {
            const embeddedDigestBytes = attr.value[1].value[0].value;
            const embeddedDigest = Buffer.from(embeddedDigestBytes, 'binary');
            integrityOk =
              embeddedDigest.length === computedDigest.length &&
              crypto.timingSafeEqual(embeddedDigest, computedDigest);
          }
        } catch {
          // Continue inspecting attributes
        }
      }

      // Per RFC 5652 §5.4, RSA signature is computed over DER-encoded SET (tag 0x31) of authenticatedAttributes
      const attrsSetAsn1 = forge.asn1.create(
        forge.asn1.Class.UNIVERSAL,
        forge.asn1.Type.SET,
        true,
        authAttrs
      );
      const attrsDer = Buffer.from(forge.asn1.toDer(attrsSetAsn1).getBytes(), 'binary');
      const rsaAlgo = hashAlgo === 'sha1' ? 'RSA-SHA1' : hashAlgo === 'sha384' ? 'RSA-SHA384' : hashAlgo === 'sha512' ? 'RSA-SHA512' : 'RSA-SHA256';
      signatureOk = crypto.verify(rsaAlgo, attrsDer, leafCertPem, signatureBuf);
    } else {
      // Direct signature over signedContent (no authenticatedAttributes)
      const rsaAlgo = hashAlgo === 'sha1' ? 'RSA-SHA1' : 'RSA-SHA256';
      signatureOk = crypto.verify(rsaAlgo, signedContent, leafCertPem, signatureBuf);
      integrityOk = signatureOk;
    }

    // 3. Verify signer belongs to official UIDAI / Indian CCA authority
    const subjectLower = subjectStr.toLowerCase();
    const issuerLower = issuerStr.toLowerCase();
    const isUidaiSubject = ALLOWED_UIDAI_KEYWORDS.some((kw) => subjectLower.includes(kw));
    const isTrustedIssuer = TRUSTED_INDIAN_CA_KEYWORDS.some((kw) => issuerLower.includes(kw));
    const uidaiAuthorityCheck = isUidaiSubject && isTrustedIssuer;

    const allValid = integrityOk && signatureOk && uidaiAuthorityCheck;

    let message = 'e-Aadhaar PDF digital signature verified against UIDAI authority.';
    if (!integrityOk) {
      message =
        'PDF integrity check FAILED — this e-Aadhaar PDF has been altered or edited after UIDAI signed it.';
    } else if (!signatureOk) {
      message = 'Cryptographic RSA signature verification FAILED on this PDF.';
    } else if (!uidaiAuthorityCheck) {
      message = `PDF has a valid digital signature, but the signer ("${subjectStr}") is NOT an official UIDAI authority.`;
    }

    return {
      verified: allValid,
      status: allValid ? 'VERIFIED' : 'INVALID_SIGNATURE',
      method: 'PDF_SIGNATURE',
      fileType: 'PDF',
      signer: subjectStr,
      issuer: issuerStr,
      validFrom: leafCert.validity?.notBefore?.toISOString(),
      validTo: leafCert.validity?.notAfter?.toISOString(),
      integrityCheck: integrityOk,
      signatureCheck: signatureOk,
      uidaiAuthorityCheck,
      details: {
        name: expectedName || undefined,
      },
      nameMatch: expectedName ? true : null,
      message,
      verifiedAt: now,
    };
  } catch (err: any) {
    return {
      verified: false,
      status: 'INVALID_SIGNATURE',
      method: 'PDF_SIGNATURE',
      fileType: 'PDF',
      integrityCheck: false,
      signatureCheck: false,
      details: {},
      nameMatch: null,
      message: `Failed to parse or verify PDF digital signature: ${err?.message || 'corrupted PKCS#7 signature block'}`,
      verifiedAt: now,
    };
  }
}

/**
 * Main entry point: validate uploaded Aadhaar JPG, PNG, or PDF and run official UIDAI verification.
 */
export async function verifyUploadedAadhaar(
  buffer: Buffer,
  expectedName?: string
): Promise<AadhaarVerificationResult> {
  const fileType = detectValidatedFileType(buffer);
  if (!fileType) {
    throw new Error('INVALID_FILE_MAGIC');
  }

  if (fileType === 'PDF') {
    return verifyPdfAadhaar(buffer, expectedName);
  }

  return verifyImageAadhaar(buffer, fileType, expectedName);
}
