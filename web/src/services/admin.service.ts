import { supabase } from '../lib/supabase';
import { apiRequest } from '../lib/api';

export interface AdminUserRecord {
  id: string;
  phone: string;
  full_name: string;
  role: 'owner' | 'tenant' | 'manager' | 'super_admin' | string;
  orgId?: string;
  orgName?: string;
  propertyId?: string;
  status: 'active' | 'pending_approval' | 'rejected' | 'suspended';
  created_at: string;
}

export type AdminOwnerRecord = AdminUserRecord;

export const adminService = {
  async getPlatformStats() {
    try {
      const users = await this.getAllUsers();
      const owners = users.filter((u) => u.role === 'owner');
      const residents = users.filter((u) => u.role === 'tenant');
      const activeOwners = owners.filter((o) => o.status === 'active').length;
      const suspendedOwners = owners.filter((o) => o.status === 'suspended').length;

      return {
        totalUsers: users.length,
        totalOrgs: owners.length,
        activeOrgs: activeOwners,
        suspendedOrgs: suspendedOwners,
        totalProperties: activeOwners,
        totalTenants: residents.length,
        totalBeds: 0,
        activeSubscriptions: activeOwners,
        mrr: activeOwners * 4999,
        pendingApprovals: owners.filter((o) => o.status === 'pending_approval').length,
      };
    } catch (_err) {
      return {
        totalUsers: 0,
        totalOrgs: 0,
        activeOrgs: 0,
        suspendedOrgs: 0,
        totalProperties: 0,
        totalTenants: 0,
        totalBeds: 0,
        activeSubscriptions: 0,
        mrr: 0,
        pendingApprovals: 0,
      };
    }
  },

  async getAllUsers(): Promise<AdminUserRecord[]> {
    try {
      const users = await apiRequest<AdminUserRecord[]>('/auth/users');
      return users || [];
    } catch (_err) {
      return [];
    }
  },

  async hardDeleteUser(userId: string) {
    return await apiRequest(`/auth/users/${userId}`, {
      method: 'DELETE',
    });
  },

  async getOwners(): Promise<AdminOwnerRecord[]> {
    try {
      // Fetch dynamic registered owners from backend API
      const owners = await apiRequest<AdminOwnerRecord[]>('/auth/owners');
      return owners || [];
    } catch (_err) {
      return [];
    }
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

  async suspendOwner(ownerId: string) {
    return await apiRequest(`/auth/owners/${ownerId}/suspend`, {
      method: 'POST',
    });
  },

  async reactivateOwner(ownerId: string) {
    return await apiRequest(`/auth/owners/${ownerId}/reactivate`, {
      method: 'POST',
    });
  },

  async deleteOwner(ownerId: string) {
    return await apiRequest(`/auth/owners/${ownerId}`, {
      method: 'DELETE',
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
