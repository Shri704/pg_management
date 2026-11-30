# System Architecture & Technical Design
## Multi-Tenant PG Management SaaS Platform

---

## 1. High-Level Architecture Diagram

```mermaid
graph TD
    subgraph Clients["Frontend Layer"]
        MobileApp["Mobile App (Expo / React Native)\n- PG Owners & Staff\n- Tenants"]
        AdminWeb["Super Admin Web (React / Vite / Tailwind)\n- Platform Super Admins"]
    end

    subgraph EdgeLayer["Edge / API Gateway (Supabase Edge)"]
        VerifyPayment["verify-payment (Edge Function)"]
        RazorpayWebhook["razorpay-webhook (Edge Function)"]
        CreateOrder["create-razorpay-order (Edge Function)"]
        SendNotification["send-notification (Edge Function)"]
        GeneratePDF["generate-invoice-pdf (Edge Function)"]
        RentReminders["send-rent-reminders (Cron Function)"]
    end

    subgraph SupabasePlatform["Supabase Managed Backend"]
        AuthService["Supabase Auth\n(JWT, Email, Phone OTP)"]
        PostgresDB[(PostgreSQL 15 Database\n- 48 Tables\n- Row Level Security\n- Triggers & Functions)]
        StorageService["Supabase Storage\n(tenant-docs, property-images, bills)"]
        RealtimeService["Supabase Realtime\n(Complaints, Notifications)"]
    end

    subgraph ExternalIntegrations["Third-Party Services"]
        RazorpayGateway["Razorpay / Cashfree\nPayment Gateway"]
        FCMService["Firebase Cloud Messaging (FCM)\nPush Notifications"]
        SMSProvider["Fast2SMS / MSG91\nSMS Gateway"]
        EmailProvider["Resend / SendGrid\nTransactional Email"]
    end

    MobileApp -->|Direct RLS Data Access| PostgresDB
    MobileApp -->|Auth Requests| AuthService
    MobileApp -->|Uploads / Downloads| StorageService
    MobileApp -->|Trigger Edge Functions| EdgeLayer

    AdminWeb -->|Direct RLS Data Access| PostgresDB
    AdminWeb -->|Auth Requests| AuthService

    EdgeLayer -->|Service Role Key| PostgresDB
    EdgeLayer -->|Payment Verification| RazorpayGateway
    RazorpayGateway -->|Signed Webhook Event| RazorpayWebhook
    SendNotification --> FCMService
    SendNotification --> SMSProvider
    SendNotification --> EmailProvider
```

---

## 2. Multi-Tenancy Architecture

### 2.1 Shared Database, Shared Process, Isolated Schema by RLS
The platform uses **Row Level Security (RLS)** in a shared PostgreSQL database. Every business tenant has an entry in `organizations`.

```mermaid
graph LR
    User["Authenticated User (JWT with auth.uid())"] --> Query["Client Query"]
    Query --> Postgres["Postgres Engine"]
    Postgres --> RLS{"RLS Evaluation\norg_id = current_user_org()"}
    RLS -->|Permitted| DataRows["Organization Tenant Data Only"]
    RLS -->|Denied| Empty["Zero Rows Returned / Access Error"]
```

### 2.2 Security Guarantees
1. **Tenant Isolation:** A PG Owner or Property Manager can only query rows where `org_id` matches an organization where they have an active `organization_members` record.
2. **Tenant User Isolation:** A Tenant can only query their own allocations, invoices, receipts, and personal complaints via `user_id = auth.uid()` or `tenant_id = get_current_tenant_id()`.
3. **Storage Isolation:** Private Supabase Storage buckets enforce RLS on file paths formatted as `<org_id>/<tenant_id>/<filename>`.

---

## 3. Technology Stack Decisions

| Component | Selected Technology | Architecture Rationale |
| :--- | :--- | :--- |
| **Mobile Client** | React Native + Expo SDK 52 | Native mobile performance on Android and iOS from a single TypeScript codebase. Native hardware access (Camera, SecureStore, Push Notifications). |
| **Mobile Styling** | NativeWind (Tailwind CSS) | Shared styling vocabulary with the Web Admin dashboard. Fast layout rendering with atomic styles. |
| **State & Data Fetching** | TanStack React Query v5 | Automatic background refetching, optimistic UI updates, and intelligent caching for mobile network resilience. |
| **Form Handling** | React Hook Form + Zod | Schema-based type-safe validation preventing invalid inputs before submission. |
| **Web Super Admin** | React 18 + Vite + Tailwind CSS | Blazing fast HMR, lightweight SPA bundle, responsive data tables, and Recharts analytics for platform managers. |
| **Backend & DB** | Supabase (PostgreSQL 15) | Enterprise-grade ACID compliance, built-in Auth, Row Level Security, Storage, and serverless Edge Functions. |

---

## 4. Deployment Architecture

```mermaid
flowchart TD
    subgraph MobileDeploy["Mobile Distribution"]
        ExpoEAS["Expo Application Services (EAS)"]
        PlayStore["Google Play Store (Android APK / AAB)"]
        AppStore["Apple App Store (iOS IPA)"]
        ExpoEAS --> PlayStore
        ExpoEAS --> AppStore
    end

    subgraph WebDeploy["Web Distribution"]
        VercelAdmin["Vercel / Cloudflare Pages\nSuper Admin Web Dashboard"]
    end

    subgraph BackendDeploy["Backend Infrastructure"]
        SupabaseProd["Supabase Managed Production Project\nAWS ap-south-1 (Mumbai, India)"]
    end

    MobileDeploy -.-> SupabaseProd
    WebDeploy -.-> SupabaseProd
```
