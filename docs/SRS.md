# Software Requirements Specification (SRS)
## Multi-Tenant PG Management SaaS Platform

**Version:** 1.0.0  
**Target Market:** India (PGs, Hostels, Co-living spaces)  
**Date:** November 2026  

---

## 1. Introduction

### 1.1 Purpose
The purpose of this document is to define the functional, non-functional, architectural, and data isolation requirements for a production-grade, multi-tenant Paying Guest (PG) Management Software as a Service (SaaS) platform tailored to the Indian accommodation ecosystem.

### 1.2 Scope
The platform provides a centralized, cloud-hosted ecosystem replacing paper registers, Excel spreadsheets, manual WhatsApp billing, and cash reconciliation. It serves:
1. **PG Owners and Staff:** Mobile application (React Native/Expo) for full property, room, tenant, billing, complaint, visitor, and staff management.
2. **Tenants:** Mobile self-service experience for digital onboarding, viewing bills, UPI/Card online payments, raising maintenance complaints, seeing food menus, and tracking security deposits.
3. **Super Admin:** Web application (React/Vite/Tailwind) for platform tenant monitoring, SaaS subscription revenue, plan provisioning, account suspension, and global audit logging.
4. **Backend Infrastructure:** Supabase PostgreSQL with multi-tenant Row Level Security (RLS), Edge Functions, and private object storage buckets.

---

## 2. User Roles and RBAC Matrix

The system implements strict Role-Based Access Control (RBAC):

| Role | Scope | Key Capabilities |
| :--- | :--- | :--- |
| **Super Admin** | Global Platform | Manage PG owners, subscriptions, revenue analytics, platform announcements, system health, audit logs. |
| **PG Owner** | Organization | Add properties, buildings, rooms, beds; assign staff; configure rent; manage bank/Razorpay; view P&L; upgrade subscription. |
| **Property Manager** | Assigned Properties | Manage tenant check-in/out, allocate rooms, handle complaints, record expenses, supervise daily operations. |
| **Accountant** | Organization (Finance) | Generate invoices, record cash/bank receipts, handle deposit refund vouchers, view financial ledger reports. |
| **Warden** | Assigned Hostels | Record tenant attendance, verify night curfews, oversee dining/menus, register room inspections. |
| **Security Guard** | Gate Entry | Record visitor check-in/out, capture emergency incident notes, verify resident credentials. |
| **Tenant** | Personal Account | Pay rent via UPI/cards, download tax-compliant receipts, raise repair tickets, view roommate info & food menus. |

---

## 3. Functional Requirements by Module

### Module 1: Authentication & Identity
- **FR-1.1:** Support email/password and mobile OTP authentication via Supabase Auth.
- **FR-1.2:** Auto-provision public profile records linked to `auth.users(id)` via database triggers.
- **FR-1.3:** Enforce role-based routing (Owner Dashboard vs Tenant Portal vs Web Admin).
- **FR-1.4:** Session persistence with auto-refresh tokens in Expo SecureStore.

### Module 2: Property & Bed Inventory Management
- **FR-2.1:** Hierarchical structure: `Organization -> Property -> Building -> Floor -> Room -> Bed`.
- **FR-2.2:** Bed availability status tracking: `available`, `occupied`, `maintenance`, `reserved`.
- **FR-2.3:** DB trigger to prevent overlapping active allocations for the same bed.
- **FR-2.4:** Property amenities tagging (Wi-Fi, AC, Food, Power Backup, Laundry, CCTV, Biometric).

### Module 3: Tenant Lifecycle & Onboarding
- **FR-3.1:** Digital KYC: Store Aadhaar/PAN/Passport documents in private Supabase Storage buckets with signed URL access.
- **FR-3.2:** Emergency contact capturing (blood group, parent/guardian phone).
- **FR-3.3:** Room & bed allocation with proration of first month's rent.
- **FR-3.4:** Check-in inventory audit (key handover, mattress/furniture condition checklist).

### Module 4: Billing, Invoicing & Payments
- **FR-4.1:** Automated monthly rent invoice generation on scheduled billing dates.
- **FR-4.2:** Support for multi-item invoices (Rent, Electricity, Laundry, Maintenance, Food, Late Fee).
- **FR-4.3:** Server-verified online payments via Razorpay / Cashfree Edge Functions (Never trust client payment status).
- **FR-4.4:** Idempotent webhook processing to prevent duplicate ledger entries.
- **FR-4.5:** Cash and offline payment recording with auto-generated receipt numbers (`RCT-YYYYMM-XXXX`).

### Module 5: Security Deposit Management
- **FR-5.1:** Track security deposits as liabilities (separated from operational rental income).
- **FR-5.2:** Settlement calculations on checkout: Deduct pending rent, notice-shortage penalties, and room damage charges.
- **FR-5.3:** Refund approvals and bank disbursement tracking.

### Module 6: Operations (Complaints, Maintenance & Visitors)
- **FR-6.1:** Photo-supported maintenance ticket submission by tenants.
- **FR-6.2:** SLA assignment, priority tagging (Low, Medium, High), and resolution commentary.
- **FR-6.3:** Visitor gate log with host tenant verification, in-time, and out-time tracking.
- **FR-6.4:** Hostel dining weekly food menu schedule viewer.

### Module 7: SaaS Platform Subscriptions (Super Admin)
- **FR-7.1:** Tiered subscription plans (Free Trial, Starter, Growth, Enterprise).
- **FR-7.2:** Capacity enforcement (max properties, max rooms, max beds allowed per plan).
- **FR-7.3:** Grace period and account status management (`active`, `past_due`, `suspended`).

---

## 4. Non-Functional Requirements

### 4.1 Security
- Row Level Security (RLS) enabled on all 48 database tables.
- All client queries filtered by authenticated `org_id` or `tenant_id`.
- Zero service-role keys bundled in mobile or web frontend builds.
- AES-256 encrypted object storage for sensitive identity documents.

### 4.2 Performance
- Sub-500ms API response time via Supabase connection pooler and composite B-tree indexes.
- Image uploads resized and compressed before storage transmission.
- Optimistic caching using TanStack React Query.

### 4.3 Scalability
- Horizontal scalability supported through Supabase PostgreSQL managed clusters.
- Stateless Edge Functions for payment webhooks and automated background crons.
