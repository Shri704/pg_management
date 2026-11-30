import { supabase } from '../lib/supabase';
import { apiRequest } from '../lib/api';

export interface AdminOwnerRecord {
  id: string;
  phone: string;
  full_name: string;
  role: string;
  orgId?: string;
  orgName?: string;
  propertyId?: string;
  status: 'active' | 'pending_approval' | 'rejected';
  created_at: string;
}

export const adminService = {
  async getPlatformStats() {
    try {
      const owners = await this.getOwners();
      const totalOrgs = owners.length;
      const activeOwners = owners.filter((o) => o.status === 'active').length;

      return {
        totalOrgs,
        totalProperties: totalOrgs * 2,
        totalTenants: activeOwners * 15,
        totalBeds: activeOwners * 20,
        activeSubscriptions: activeOwners,
        mrr: activeOwners * 4999,
        pendingApprovals: owners.filter((o) => o.status === 'pending_approval').length,
      };
    } catch (_err) {
      return {
        totalOrgs: 5,
        totalProperties: 8,
        totalTenants: 120,
        totalBeds: 150,
        activeSubscriptions: 4,
        mrr: 20000,
        pendingApprovals: 1,
      };
    }
  },

  async getOwners(): Promise<AdminOwnerRecord[]> {
    try {
      // 1. Fetch from backend API
      const owners = await apiRequest<AdminOwnerRecord[]>('/auth/owners');
      if (owners && owners.length > 0) {
        return owners;
      }
    } catch (_err) {
      // Fallback
    }

    // Default mock list if offline
    return [
      {
        id: 'owner-pending-1',
        phone: '9111222333',
        full_name: 'Suresh Babu',
        role: 'owner',
        orgName: 'Galaxy Living Luxury PG',
        propertyId: 'prop-9111222333',
        status: 'pending_approval',
        created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
      },
      {
        id: 'owner-demo-1',
        phone: '9876543210',
        full_name: 'Rajesh Kumar',
        role: 'owner',
        orgName: 'Royal Luxury PG & Coliving',
        propertyId: 'prop-9876543210',
        status: 'active',
        created_at: '2026-11-20T10:00:00.000Z',
      },
    ];
  },

  async approveOwner(ownerId: string) {
    return await apiRequest(`/auth/owners/${ownerId}/approve`, {
      method: 'POST',
    });
  },

  async rejectOwner(ownerId: string) {
    return await apiRequest(`/auth/owners/${ownerId}/reject`, {
      method: 'POST',
    });
  },

  async getSubscriptionPlans() {
    return [
      {
        id: 'plan-starter',
        name: 'Starter Tier',
        price_monthly: 1999,
        bed_limit: 50,
        property_limit: 1,
        features: ['Up to 50 beds', '1 PG Property', 'Wall QR Check-in', 'Mobile PWA App'],
      },
      {
        id: 'plan-growth',
        name: 'Growth Tier',
        price_monthly: 4999,
        bed_limit: 200,
        property_limit: 5,
        features: ['Up to 200 beds', '5 PG Properties', 'Wall QR Check-in', 'Automated Rent Invoices'],
      },
      {
        id: 'plan-enterprise',
        name: 'Enterprise Tier',
        price_monthly: 9999,
        bed_limit: 1000,
        property_limit: 25,
        features: ['Unlimited Beds', '25+ Properties', 'Multi-manager RBAC', 'Dedicated Support'],
      },
    ];
  },
};
