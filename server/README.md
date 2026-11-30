# PG Management System - Backend Server

Production REST API and Database migrations for the PG Management System. It powers both the **Owner Mobile App** (`owner-app/`) and the **Student Web Portal** (`user-web/`).

---

## 📁 Project Architecture

```
server/
├── .env.example                     # Environment template (copy to .env)
├── package.json
├── tsconfig.json
├── src/
│   ├── index.ts                     # Server HTTP listener & graceful shutdown
│   ├── app.ts                       # Express app configuration & middlewares
│   ├── config/
│   │   ├── env.ts                   # Validated environment configuration (Zod)
│   │   └── supabase.ts              # Supabase admin client initialization
│   ├── controllers/                 # Request handlers
│   │   ├── auth.controller.ts
│   │   ├── checkin.controller.ts    # QR code check-in & KYC admissions
│   │   ├── dashboard.controller.ts  # Analytics & metrics
│   │   ├── finance.controller.ts    # Invoices & expenses
│   │   ├── operations.controller.ts # Complaints & announcements
│   │   ├── property.controller.ts   # PG properties, rooms, beds
│   │   └── tenant.controller.ts     # Residents & student tenants
│   ├── middlewares/                 # Auth, Role RBAC, Zod Validator, Error handling
│   ├── routes/                      # API routing tree (/api/v1)
│   ├── services/                    # Business logic & Supabase database queries
│   ├── types/                       # Shared TypeScript interfaces
│   └── utils/                       # Response helpers & structured logger
└── supabase/
    ├── config.toml                  # Supabase local CLI configuration
    ├── migrations/                  # Complete PostgreSQL schemas & RLS policies
    │   ├── 00001_initial_schema.sql
    │   ├── 00002_rls_policies.sql
    │   ├── 00003_functions_triggers.sql
    │   ├── 00004_seed_data.sql
    │   ├── 00005_student_checkin_qr.sql
    │   └── 00006_auth_and_student_portal.sql
    └── functions/                   # Supabase edge functions
```

---

## 🚀 Getting Started

### 1. Setup Environment Variables
Create a `.env` file in the `server` directory by copying `.env.example`:
```bash
cp .env.example .env
```
Fill in your Supabase credentials:
```env
PORT=5000
SUPABASE_URL=https://your-project-id.supabase.co
SUPABASE_ANON_KEY=your-supabase-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-role-key
JWT_SECRET=your-jwt-secret
PUBLIC_WEB_URL=http://localhost:5173
```

### 2. Install Dependencies
```bash
cd server
npm install
```

### 3. Run Development Server
```bash
npm run dev
```
The server will start at `http://localhost:5000` with live reloading.

### 4. Build for Production
```bash
npm run build
npm start
```

---

## 📡 API Endpoints Overview

| Method | Endpoint | Description | Auth Required |
|---|---|---|---|
| `GET` | `/health` | Server health check | No |
| `POST` | `/api/v1/auth/register-owner` | Register PG Owner & Organization | No |
| `POST` | `/api/v1/auth/login` | Owner & Tenant email login | No |
| `GET` | `/api/v1/auth/me` | Current user profile | Bearer Token |
| `GET` | `/api/v1/checkin/public/:propertyId` | Public PG info for QR code scan | No |
| `POST` | `/api/v1/checkin/public/submit` | Student QR check-in & KYC form submission | No |
| `GET` | `/api/v1/checkin` | Owner review list of student check-ins | Owner / Manager |
| `POST` | `/api/v1/checkin/:id/admit` | 1-Click student admission & bed allocation | Owner / Manager |
| `GET` | `/api/v1/properties` | List all PG properties | Owner / Manager |
| `POST` | `/api/v1/properties` | Create new PG property | Owner / Manager |
| `GET` | `/api/v1/tenants` | List all residents | Owner / Manager |
| `GET` | `/api/v1/finance/invoices` | List rent invoices | Owner / Manager |
| `GET` | `/api/v1/dashboard/owner` | Owner metrics (occupancy, revenue, dues) | Owner / Manager |
| `GET` | `/api/v1/dashboard/student` | Student resident dashboard | Tenant |
