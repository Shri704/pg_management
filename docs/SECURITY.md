# Security & Compliance Specification
## Multi-Tenant PG Management SaaS Platform

---

## 1. Multi-Tenant Isolation Strategy

### 1.1 Row Level Security (RLS) Rules
Every query executed by the mobile or web client passes through Supabase RLS. No client directly queries the database without an authenticated session context.

1. **`org_id` Enforcement:** Every multi-tenant table requires `org_id UUID NOT NULL REFERENCES organizations(id)`.
2. **Context Resolution:** The helper function `is_org_member(org_id)` validates that the calling `auth.uid()` has an active membership record in `organization_members`.
3. **Tenant Privacy:** Tenants are locked to queries where `tenant_id = get_current_tenant_id()`. Tenants cannot enumerate other tenants' records or see organization financial overhead (expenses, profit margins, other properties).

---

## 2. Document & Storage Security

All tenant KYC documents (Aadhaar, Passport, PAN cards) are stored in private Supabase Storage buckets:

- **Bucket Name:** `tenant-documents` (Private)
- **Object Path Scheme:** `<org_id>/<tenant_id>/<document_id>.<ext>`
- **Access Protocol:** Mobile clients never obtain public URLs for KYC records. Instead, the backend generates short-lived Time-To-Live (TTL) signed URLs (valid for 15 minutes max) upon explicit authorized request.

---

## 3. Financial Transaction Integrity

1. **Zero Client Trust:** The mobile client is never allowed to mark an invoice as `paid` or insert records into `payments` directly for online transactions.
2. **Server-Side Verification:** Online payments are initiated via `create-razorpay-order` and verified server-side in `verify-payment` using Razorpay secret HMAC-SHA256 signatures.
3. **Idempotent Webhooks:** Payment gateways may dispatch duplicate webhooks for the same transaction. The `prevent_duplicate_webhook` trigger checks `payment_webhook_events` to ensure no payment is credited twice.
4. **Append-Only Auditing:** Financial transactions (invoices, payments, refunds) are never permanently hard-deleted. Corrections are executed via debit/credit adjustments or voiding with audit log entries.

---

## 4. Key Management & Environment Architecture

| Credential | Scope | Storage Location | Exposure Risk |
| :--- | :--- | :--- | :--- |
| **`EXPO_PUBLIC_SUPABASE_URL`** | Public | Mobile `.env` / Client bundle | Publicly visible (Safe, guarded by RLS) |
| **`EXPO_PUBLIC_SUPABASE_ANON_KEY`** | Public | Mobile `.env` / Client bundle | Publicly visible (Safe, guarded by RLS) |
| **`SUPABASE_SERVICE_ROLE_KEY`** | Secret | Supabase Edge Secrets only | **NEVER** exposed to client or Git |
| **`RAZORPAY_KEY_ID`** | Public | Mobile `.env` / Admin `.env` | Publicly visible for checkout widget |
| **`RAZORPAY_KEY_SECRET`** | Secret | Supabase Edge Secrets only | **NEVER** exposed to client or Git |
