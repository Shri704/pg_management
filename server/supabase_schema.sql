-- ==============================================================================
-- PG Management Platform - Supabase PostgreSQL Schema & RPC Functions
-- Run this in your Supabase Dashboard: SQL Editor -> New Query -> Paste & Run
-- ==============================================================================

-- Enable UUID Extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Organizations (PG Businesses)
CREATE TABLE IF NOT EXISTS public.organizations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT,
    logo_url TEXT,
    contact_phone TEXT,
    contact_email TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Organization Members (Owners, Managers, Staff)
CREATE TABLE IF NOT EXISTS public.organization_members (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,
    role TEXT NOT NULL DEFAULT 'owner', -- 'owner', 'manager', 'staff'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Properties (PG Buildings / Branches)
CREATE TABLE IF NOT EXISTS public.properties (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    property_type TEXT DEFAULT 'coliving',
    address_line1 TEXT,
    city TEXT DEFAULT 'Bengaluru',
    state TEXT DEFAULT 'Karnataka',
    pincode TEXT,
    contact_phone TEXT,
    contact_email TEXT,
    gate_closing_time TEXT DEFAULT '10:30 PM',
    rules_and_regulations TEXT,
    amenities JSONB DEFAULT '["Wi-Fi", "Food Included", "AC", "Laundry", "Daily Cleaning", "CCTV", "Power Backup"]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Rooms
CREATE TABLE IF NOT EXISTS public.rooms (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
    room_number TEXT NOT NULL,
    floor_number INT DEFAULT 1,
    sharing_type TEXT DEFAULT '2-Sharing AC',
    rent_per_bed NUMERIC(10, 2) DEFAULT 9500.00,
    total_beds INT DEFAULT 2,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Beds
CREATE TABLE IF NOT EXISTS public.beds (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    room_id UUID REFERENCES public.rooms(id) ON DELETE CASCADE,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
    bed_number TEXT NOT NULL,
    status TEXT DEFAULT 'available', -- 'available', 'occupied', 'reserved', 'maintenance'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 6. Tenants / Residents
CREATE TABLE IF NOT EXISTS public.tenants (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
    user_id UUID,
    tenant_code TEXT UNIQUE,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    email TEXT,
    status TEXT DEFAULT 'active', -- 'active', 'inactive', 'pending_checkout'
    room_id UUID REFERENCES public.rooms(id) ON DELETE SET NULL,
    bed_id UUID REFERENCES public.beds(id) ON DELETE SET NULL,
    monthly_rent NUMERIC(10, 2) DEFAULT 9500.00,
    emergency_contact TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. Student Check-in Submissions (From Wall QR Scan)
CREATE TABLE IF NOT EXISTS public.student_checkins (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    property_id UUID REFERENCES public.properties(id) ON DELETE SET NULL,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    alternate_phone TEXT,
    email TEXT,
    gender TEXT DEFAULT 'male',
    date_of_birth DATE,
    photo_url TEXT,
    purpose_of_stay TEXT,
    purpose_details TEXT,
    stay_duration_months INT DEFAULT 6,
    expected_move_in DATE,
    preferred_room_type TEXT,
    id_proof_type TEXT DEFAULT 'aadhaar',
    id_proof_number TEXT,
    id_proof_url TEXT,
    emergency_contact_name TEXT,
    emergency_contact_phone TEXT,
    emergency_contact_relation TEXT,
    permanent_address TEXT,
    status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 8. Invoices & Rent Dues
CREATE TABLE IF NOT EXISTS public.invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE CASCADE,
    invoice_number TEXT NOT NULL,
    total_amount NUMERIC(10, 2) NOT NULL,
    paid_amount NUMERIC(10, 2) DEFAULT 0.00,
    status TEXT DEFAULT 'unpaid', -- 'paid', 'partially_paid', 'unpaid', 'overdue'
    due_date DATE,
    billing_period TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. Complaints / Maintenance Requests
CREATE TABLE IF NOT EXISTS public.complaints (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    property_id UUID REFERENCES public.properties(id) ON DELETE CASCADE,
    tenant_id UUID REFERENCES public.tenants(id) ON DELETE SET NULL,
    category TEXT DEFAULT 'general',
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    status TEXT DEFAULT 'open', -- 'open', 'in_progress', 'resolved'
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 10. SaaS Subscription Plans (for SuperAdmin)
CREATE TABLE IF NOT EXISTS public.subscription_plans (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    price_monthly NUMERIC(10, 2) NOT NULL,
    max_properties INT DEFAULT 1,
    max_beds INT DEFAULT 50,
    max_staff INT DEFAULT 2,
    features JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. Subscriptions
CREATE TABLE IF NOT EXISTS public.subscriptions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    org_id UUID REFERENCES public.organizations(id) ON DELETE CASCADE,
    plan_id UUID REFERENCES public.subscription_plans(id) ON DELETE SET NULL,
    status TEXT DEFAULT 'active',
    current_period_start TIMESTAMPTZ DEFAULT NOW(),
    current_period_end TIMESTAMPTZ DEFAULT NOW() + INTERVAL '30 days',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Seed Default Subscription Plans
INSERT INTO public.subscription_plans (name, slug, price_monthly, max_properties, max_beds, max_staff)
VALUES
('Starter Tier', 'starter', 1999.00, 1, 50, 2),
('Growth Tier', 'growth', 4999.00, 5, 200, 10),
('Enterprise Tier', 'enterprise', 9999.00, 25, 1000, 50)
ON CONFLICT (slug) DO NOTHING;

-- Seed Demo Organization & Property
INSERT INTO public.organizations (id, name, slug, contact_phone, contact_email)
VALUES
('a0000000-0000-0000-0000-000000000001', 'Royal Living Luxury PG', 'royal-living', '9876543210', 'owner@royalliving.in')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.properties (id, org_id, name, address_line1, city, state, contact_phone, contact_email)
VALUES
('b0000000-0000-0000-0000-000000000001', 'a0000000-0000-0000-0000-000000000001', 'Royal Living PG - Main Campus', 'Plot 42, 5th Cross, Koramangala 4th Block', 'Bengaluru', 'Karnataka', '9876543210', 'reception@royalliving.in')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.rooms (id, property_id, room_number, floor_number, sharing_type, rent_per_bed, total_beds)
VALUES
('c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', '101', 1, '2-Sharing AC', 9500.00, 2),
('c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', '102', 1, '2-Sharing AC', 9500.00, 2),
('c0000000-0000-0000-0000-000000000003', 'b0000000-0000-0000-0000-000000000001', '201', 2, '3-Sharing Non-AC', 7500.00, 3)
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.beds (id, room_id, property_id, bed_number, status)
VALUES
('d0000000-0000-0000-0000-000000000001', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Bed A', 'occupied'),
('d0000000-0000-0000-0000-000000000002', 'c0000000-0000-0000-0000-000000000001', 'b0000000-0000-0000-0000-000000000001', 'Bed B', 'available'),
('d0000000-0000-0000-0000-000000000003', 'c0000000-0000-0000-0000-000000000002', 'b0000000-0000-0000-0000-000000000001', 'Bed A', 'available')
ON CONFLICT (id) DO NOTHING;

-- Storage Bucket for KYC Documents & Photos
INSERT INTO storage.buckets (id, name, public)
VALUES ('student-kyc', 'student-kyc', true)
ON CONFLICT (id) DO NOTHING;
