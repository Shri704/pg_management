# API & Edge Functions Specification
## Multi-Tenant PG Management SaaS Platform

---

## 1. Supabase Edge Functions

### 1.1 `create-razorpay-order`
Creates an authenticated Razorpay checkout order for an invoice.

- **Endpoint:** `POST /functions/v1/create-razorpay-order`
- **Headers:** `Authorization: Bearer <supabase_jwt>`
- **Request Body:**
  ```json
  {
    "invoice_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d"
  }
  ```
- **Process:**
  1. Validates JWT and verifies caller owns the invoice or is org staff.
  2. Re-fetches the outstanding balance directly from `invoices` (never trusts client amount).
  3. Calls Razorpay Orders API: `POST https://api.razorpay.com/v1/orders`.
- **Response:**
  ```json
  {
    "order_id": "order_EKzXmEr0acHgHQ",
    "amount": 750000,
    "currency": "INR",
    "key_id": "rzp_test_..."
  }
  ```

---

### 1.2 `verify-payment`
Server-side cryptographic signature verification of Razorpay payment success.

- **Endpoint:** `POST /functions/v1/verify-payment`
- **Headers:** `Authorization: Bearer <supabase_jwt>`
- **Request Body:**
  ```json
  {
    "invoice_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "razorpay_order_id": "order_EKzXmEr0acHgHQ",
    "razorpay_payment_id": "pay_29QQoUBcxrhLE5",
    "razorpay_signature": "9ef4b630d2730411462a52f28002fc183f360832045"
  }
  ```
- **Process:**
  1. Verifies HMAC-SHA256(`order_id + "|" + payment_id`, `RAZORPAY_KEY_SECRET`).
  2. If valid, inserts record into `payments` table with status `completed`.
  3. Inserts `payment_allocations` referencing `invoice_id`.
  4. Triggers automatic invoice status update (`paid` or `partially_paid`).
  5. Dispatches notification to tenant.
- **Response:**
  ```json
  {
    "success": true,
    "payment_id": "pay_29QQoUBcxrhLE5",
    "receipt_number": "RCT-202611-0001",
    "status": "completed"
  }
  ```

---

### 1.3 `razorpay-webhook`
Handles asynchronous payment updates, refunds, and bank transfer notifications.

- **Endpoint:** `POST /functions/v1/razorpay-webhook`
- **Headers:** `X-Razorpay-Signature: <hmac_hex>`
- **Process:**
  1. Validates webhook signature using secret.
  2. Checks for duplicates in `payment_webhook_events`.
  3. Processes events: `payment.captured`, `payment.failed`, `refund.created`.
- **Response:** `200 OK`

---

### 1.4 `send-notification`
Unified push/SMS/email dispatch router.

- **Endpoint:** `POST /functions/v1/send-notification`
- **Request Body:**
  ```json
  {
    "type": "push",
    "recipient_user_id": "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
    "title": "Rent Due Notice",
    "body": "Your rent invoice for November is due on 5th Nov.",
    "data": { "screen": "rent", "invoice_id": "..." }
  }
  ```
