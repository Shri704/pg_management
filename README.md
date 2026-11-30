# Multi-Tenant PG Management SaaS Platform

A production-ready, scalable, and secure Multi-Tenant Paying Guest (PG) & Hostel Management SaaS platform tailored for the Indian market.

---

## Architecture Overview

```text
pg_management/
├── owner-app/                  # Expo Mobile App for PG Admin & Owners
│   ├── app/                    # Expo Router file-based mobile navigation
│   │   ├── (auth)/             # Owner Login & Register
│   │   └── (app)/              # Protected Owner experience
│   │       └── (owner)/        # Properties, Rooms, Wall QR Posters, Check-ins, Finance
│   ├── src/                    # Shared components, hooks, and services
│   └── package.json            # Expo 52 + NativeWind dependencies
│
├── user-web/                   # Web Portal for PG Users & Students (React + Vite + Tailwind)
│   ├── src/
│   │   ├── pages/
│   │   │   ├── home/           # Student portal landing page (/)
│   │   │   ├── checkin/        # QR Code Scan & Check-in form (/checkin/:propertyId)
│   │   │   └── student/        # Student Login, Signup & Resident Dashboard
│   │   ├── App.tsx             # React Router routing
│   │   └── main.tsx            # Entry point
│   └── package.json            # Vite + React + Tailwind
│
├── server/                     # Backend Infrastructure Layer
│   └── supabase/               # Supabase Database & Edge Functions
│       ├── migrations/         # PostgreSQL schema, RLS, QR check-ins & auth migrations
│       └── functions/          # Deno-based Edge Functions
│
└── docs/                       # Architectural & Planning Specifications
```

---

## Technology Stack

- **Mobile Application:** React Native, Expo (SDK 52), TypeScript, NativeWind, Expo Router, TanStack Query, React Hook Form, Zod.
- **Super Admin Web:** React 18, Vite, TypeScript, Tailwind CSS, Lucide React, Recharts.
- **Backend & Database:** Supabase (PostgreSQL 15), Supabase Auth, Row Level Security (RLS), Supabase Storage, Supabase Edge Functions.
- **External Integrations:** Razorpay (UPI, Cards, Netbanking), Firebase Cloud Messaging (FCM), SMS Gateway.

---

## Deliverables & Documentation

Please refer to the detailed documentation files under [`docs/`](./docs/):
1. **[SRS.md](docs/SRS.md):** Software Requirements Specification & 20 application modules.
2. **[ARCHITECTURE.md](docs/ARCHITECTURE.md):** System diagrams, deployment pipeline, and multi-tenancy models.
3. **[DATABASE.md](docs/DATABASE.md):** ERD, table definitions, and constraints.
4. **[SECURITY.md](docs/SECURITY.md):** RLS policies, key management, and private KYC storage.
5. **[API.md](docs/API.md):** Razorpay payment workflow and edge function contracts.
