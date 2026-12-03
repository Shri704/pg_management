# Official UIDAI Public Certificates

Place official UIDAI Offline e-KYC / Secure QR public key certificates (`.cer` or `.pem`) downloaded from **https://uidai.gov.in** (*Ecosystem → Data & Downloads → Offline e-KYC public key certificates*) into this folder.

Example filenames:
- `uidai_offline_publickey_2026.cer`
- `uidai_offline_publickey_26022021.cer`

Both **DER binary `.cer`** and **Base64 PEM `.pem`/`.cer`** files are automatically loaded by `server/src/services/aadhaarVerification.service.ts`.

Alternatively, on Render / cloud deployments, you can set the environment variable `UIDAI_PUBLIC_CERTS_PEM` with one or more PEM-encoded certificates.
