# Database Architecture & Entity Relationship Design
## Multi-Tenant PG Management SaaS Platform

---

## 1. High-Level Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    ORGANIZATIONS ||--o{ PROPERTIES : owns
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : employs
    PROFILES ||--o{ ORGANIZATION_MEMBERS : belongs_to
    PROFILES ||--o{ TENANTS : represents
    
    PROPERTIES ||--o{ BUILDINGS : contains
    BUILDINGS ||--o{ FLOORS : contains
    FLOORS ||--o{ ROOMS : contains
    ROOMS ||--o{ BEDS : contains

    TENANTS ||--o{ BED_ALLOCATIONS : receives
    BEDS ||--o{ BED_ALLOCATIONS : allocated_to
    
    TENANTS ||--o{ INVOICES : billed_to
    INVOICES ||--o{ INVOICE_ITEMS : includes
    INVOICES ||--o{ PAYMENT_ALLOCATIONS : settled_by
    PAYMENTS ||--o{ PAYMENT_ALLOCATIONS : allocates
    
    TENANTS ||--o{ SECURITY_DEPOSITS : holds
    SECURITY_DEPOSITS ||--o{ DEPOSIT_TRANSACTIONS : logs
    
    ORGANIZATIONS ||--o{ EXPENSES : records
    TENANTS ||--o{ COMPLAINTS : submits
    COMPLAINTS ||--o{ COMPLAINT_COMMENTS : receives
    PROPERTIES ||--o{ VISITORS : logs
    ORGANIZATIONS ||--o{ SUBSCRIPTIONS : subscribes
    SUBSCRIPTION_PLANS ||--o{ SUBSCRIPTIONS : specifies
```

---

## 2. Table Summary by Module

The database schema is partitioned into 7 functional domains across 48 tables:

### Domain 1: Identity & Multi-Tenancy (6 tables)
1. `profiles`: User details linked 1-to-1 to `auth.users(id)`.
2. `organizations`: Tenant business accounts (PG brands/chains).
3. `organization_members`: Junction table mapping users to orgs with status and role.
4. `roles`: Defined roles (`super_admin`, `pg_owner`, `property_manager`, `accountant`, etc.).
5. `permissions`: Atomic capability flags (`properties:manage`, `finance:collect`, etc.).
6. `role_permissions`: Role-to-permission mapping.

### Domain 2: Property & Bed Inventory (8 tables)
7. `properties`: PG buildings/properties with address, rules, and coordinates.
8. `buildings`: Blocks/wings within a property campus.
9. `floors`: Floors within a building.
10. `rooms`: Rooms with capacity, AC/non-AC status, and base rent.
11. `beds`: Individual rentable units with unique bed codes and availability status.
12. `amenities`: Standard master list of facilities (Wi-Fi, Food, AC, etc.).
13. `property_amenities`: Amenities enabled for a specific property.
14. `property_managers`: Assigned staff managing designated properties.

### Domain 3: Tenants, KYC & Bookings (8 tables)
15. `enquiries`: Prospective tenant leads with budget, room preference, and visit status.
16. `tenants`: Registered residents with personal, emergency, and guardian records.
17. `tenant_documents`: KYC attachments (Aadhaar, PAN, College/Company ID).
18. `bookings`: Bed reservations with expiry and advance token payment.
19. `bed_allocations`: Active and historical occupant allocations per bed.
20. `rental_agreements`: Terms, notice period, lock-in duration, and agreement status.
21. `checkin_records`: Room key handover, inventory checklist, condition notes.
22. `checkout_records`: Move-out inspection, damages deducted, deposit refund status.

### Domain 4: Financial Management & Invoicing (9 tables)
23. `rent_plans`: Tiered pricing plans per room/bed configuration.
24. `invoices`: Monthly bills with due dates, total amounts, and payment status.
25. `invoice_items`: Line items (Rent, Electricity, Laundry, Maintenance, Food).
26. `payments`: Monies received via Cash, UPI, Razorpay, or Bank Transfer.
27. `payment_allocations`: Maps a payment to one or more invoices.
28. `payment_webhook_events`: Idempotency tracking for gateway webhooks.
29. `security_deposits`: Deposit ledger held as liability.
30. `deposit_transactions`: Audit log of deposit additions, deductions, and refunds.
31. `refunds`: Outgoing refund vouchers with approval states.

### Domain 5: Operating Expenses (2 tables)
32. `expense_categories`: Master categories (Electricity, Groceries, Salaries, Repairs).
33. `expenses`: Operating disbursements with bill receipts, dates, and amounts.

### Domain 6: Daily Operations & Hospitality (10 tables)
34. `complaints`: Maintenance tickets with priority, category, and status.
35. `complaint_comments`: Discussion timeline between tenant and property staff.
36. `complaint_attachments`: Photos submitted with complaints.
37. `maintenance_requests`: Internal maintenance tasks assigned to technicians.
38. `maintenance_assignments`: Staff/vendor assignment mapping.
39. `staff_profiles`: Staff designations, emergency contacts, and joining dates.
40. `attendance`: Daily resident or staff attendance registers.
41. `visitors`: Visitor gate registration with in/out timestamps.
42. `food_menus`: Weekly dining menus.
43. `food_menu_items`: Meal-level details (breakfast/lunch/dinner items).

### Domain 7: Communications & SaaS Platform (5 tables)
44. `announcements`: Broadcast messages targeted by property or tenant group.
45. `notifications`: Personal push/in-app alert queue.
46. `notification_preferences`: Channel toggles (Push, SMS, WhatsApp).
47. `subscription_plans`: SaaS tiers (Free Trial, Starter, Growth, Enterprise).
48. `subscriptions`: Active SaaS licenses held by PG owners.
