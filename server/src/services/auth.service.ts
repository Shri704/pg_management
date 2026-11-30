import jwt from 'jsonwebtoken';
import { supabaseAdmin, supabaseClient, isSupabaseConfigured } from '../config/supabase.js';
import { env } from '../config/env.js';
import { UserRole } from '../types/index.js';
import { propertyRegistry } from './property.registry.js';

export type UserStatus = 'active' | 'pending_approval' | 'rejected';

export interface StoredUser {
  id: string;
  phone: string;
  password: string;
  full_name: string;
  role: UserRole;
  orgId?: string;
  orgName?: string;
  propertyId?: string;
  status: UserStatus;
  created_at: string;
}

// In-memory persistent user registry for reliable immediate operation
export const userRegistry: Map<string, StoredUser> = new Map();

// Initialize demo PG owner (pre-approved)
userRegistry.set('9876543210', {
  id: 'owner-demo-1',
  phone: '9876543210',
  password: 'Owner@123',
  full_name: 'Rajesh Kumar',
  role: 'owner',
  orgId: 'org-demo-1',
  orgName: 'Royal Luxury PG',
  propertyId: 'prop-9876543210',
  status: 'active',
  created_at: '2026-11-20T10:00:00.000Z',
});

// Initialize demo resident
userRegistry.set('9123456789', {
  id: 'resident-demo-1',
  phone: '9123456789',
  password: 'Student@123',
  full_name: 'Aarav Sharma',
  role: 'tenant',
  orgId: 'org-demo-1',
  propertyId: 'prop-9876543210',
  status: 'active',
  created_at: '2026-11-22T10:00:00.000Z',
});

// Seed a pending demo PG owner so SuperAdmin can test 1-click approval right away!
userRegistry.set('9111222333', {
  id: 'owner-pending-1',
  phone: '9111222333',
  password: 'Owner@123',
  full_name: 'Suresh Babu',
  role: 'owner',
  orgId: 'org-9111222333',
  orgName: 'Galaxy Living Luxury PG',
  propertyId: 'prop-9111222333',
  status: 'pending_approval',
  created_at: new Date(Date.now() - 3600000 * 2).toISOString(),
});

export class AuthService {
  /**
   * Universal Login using Phone Number + Password
   * Automatically validates role & approval status
   */
  static async login(phone: string, password: string) {
    const cleanPhone = phone.trim();

    // 1. Check Developer / SuperAdmin master credentials from .env
    if (
      cleanPhone === env.DEFAULT_SUPERADMIN_PHONE &&
      password === env.DEFAULT_SUPERADMIN_PASSWORD
    ) {
      const superAdminUser = {
        id: 'superadmin-dev-01',
        phone: cleanPhone,
        full_name: 'Developer / SuperAdmin',
        role: 'super_admin' as UserRole,
        status: 'active' as UserStatus,
      };

      const token = jwt.sign(superAdminUser, env.JWT_SECRET, { expiresIn: '7d' });

      return {
        access_token: token,
        token_type: 'bearer',
        expires_in: 604800,
        user: superAdminUser,
      };
    }

    // 2. Check in-memory registered users (Owners / Students)
    const localUser = userRegistry.get(cleanPhone);
    if (localUser && localUser.password === password) {
      // Check if PG Owner registration is pending approval by Super Admin
      if (localUser.role === 'owner' && localUser.status === 'pending_approval') {
        throw new Error(
          'Your PG registration is currently PENDING APPROVAL by the Super Admin. You will be granted dashboard access once approved.'
        );
      }

      if (localUser.status === 'rejected') {
        throw new Error('Your PG account request has been declined. Please contact platform support.');
      }

      const propertyId = localUser.propertyId || `prop-${localUser.phone}`;

      // Ensure property registry has owner's property
      if (localUser.role === 'owner' && !propertyRegistry.has(propertyId)) {
        propertyRegistry.set(propertyId, {
          id: propertyId,
          org_id: localUser.orgId || `org-${cleanPhone}`,
          name: `${localUser.orgName || 'Hostel'} - Main Campus`,
          property_type: 'coliving',
          address_line1: 'Reception & Student Admission Desk',
          city: 'Bengaluru',
          state: 'Karnataka',
          contact_phone: localUser.phone,
          contact_email: `contact@${localUser.phone}.pgsystem`,
          gate_closing_time: '10:30 PM',
          rules_and_regulations: '1. Please carry ID proof during check-in. 2. Quiet hours after 10 PM.',
          amenities: ['High-speed Wi-Fi', '3-Time Meals', 'AC', 'Housekeeping', 'CCTV Security'],
        });
      }

      const userPayload = {
        id: localUser.id,
        phone: localUser.phone,
        full_name: localUser.full_name,
        role: localUser.role,
        orgId: localUser.orgId,
        orgName: localUser.orgName,
        propertyId,
        status: localUser.status,
      };

      const token = jwt.sign(userPayload, env.JWT_SECRET, { expiresIn: '7d' });

      return {
        access_token: token,
        token_type: 'bearer',
        expires_in: 604800,
        user: userPayload,
      };
    }

    // 3. If Supabase is configured, check Supabase auth
    if (isSupabaseConfigured) {
      const email = `${cleanPhone}@pgsystem.local`;
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password,
      });

      if (!error && data.session && data.user) {
        const metadata = data.user.user_metadata || {};
        const role = (metadata.role as UserRole) || 'owner';
        const status = (metadata.status as UserStatus) || 'active';
        const propertyId = metadata.property_id || `prop-${cleanPhone}`;

        if (role === 'owner' && status === 'pending_approval') {
          throw new Error(
            'Your PG registration is currently PENDING APPROVAL by the Super Admin. You will be granted dashboard access once approved.'
          );
        }

        return {
          access_token: data.session.access_token,
          token_type: 'bearer',
          expires_in: data.session.expires_in,
          user: {
            id: data.user.id,
            phone: cleanPhone,
            full_name: metadata.full_name || 'PG User',
            role,
            orgId: metadata.org_id,
            orgName: metadata.org_name,
            propertyId,
            status,
          },
        };
      }
    }

    throw new Error('Invalid phone number or password. Please check your credentials.');
  }

  /**
   * Register a new PG Owner using Phone Number + Password
   * Automatically sets status to 'pending_approval' for Super Admin verification
   */
  static async registerOwner(phone: string, password: string, fullName: string, orgName: string) {
    const cleanPhone = phone.trim();

    if (userRegistry.has(cleanPhone)) {
      throw new Error('A user with this mobile number already exists. Please sign in instead.');
    }

    const userId = `owner-${Date.now()}`;
    const orgId = `org-${cleanPhone}`;
    const propertyId = `prop-${cleanPhone}`;

    // Create unique property in registry for this owner
    propertyRegistry.set(propertyId, {
      id: propertyId,
      org_id: orgId,
      name: `${orgName.trim()}`,
      property_type: 'coliving',
      address_line1: 'Main Entrance & Reception Desk',
      city: 'Bengaluru',
      state: 'Karnataka',
      contact_phone: cleanPhone,
      contact_email: `warden@${cleanPhone}.pgsystem`,
      gate_closing_time: '10:30 PM',
      rules_and_regulations: '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only.',
      amenities: ['High-speed Wi-Fi', '3-Time Meals', 'AC', 'Housekeeping', 'CCTV Security'],
    });

    // Store in local registry with pending_approval status
    const newOwner: StoredUser = {
      id: userId,
      phone: cleanPhone,
      password,
      full_name: fullName.trim(),
      role: 'owner',
      orgId,
      orgName: orgName.trim(),
      propertyId,
      status: 'pending_approval',
      created_at: new Date().toISOString(),
    };
    userRegistry.set(cleanPhone, newOwner);

    // Sync to Supabase if configured
    if (isSupabaseConfigured) {
      try {
        const email = `${cleanPhone}@pgsystem.local`;
        await supabaseAdmin.auth.signUp({
          email,
          password,
          phone: cleanPhone,
          options: {
            data: {
              full_name: fullName,
              phone: cleanPhone,
              role: 'owner',
              org_id: orgId,
              org_name: orgName,
              property_id: propertyId,
              status: 'pending_approval',
            },
          },
        });
      } catch (sbErr) {
        console.warn('Supabase sync warning:', sbErr);
      }
    }

    return {
      message: 'PG registration submitted successfully and is pending SuperAdmin approval.',
      status: 'pending_approval',
      user: {
        id: userId,
        phone: cleanPhone,
        full_name: fullName.trim(),
        role: 'owner',
        orgId,
        orgName: orgName.trim(),
        propertyId,
        status: 'pending_approval',
      },
    };
  }

  /**
   * SuperAdmin: List all PG Owners & their approval status
   */
  static async listOwners() {
    const owners: StoredUser[] = [];
    userRegistry.forEach((user) => {
      if (user.role === 'owner') {
        owners.push({
          ...user,
          password: '***', // Mask password
        });
      }
    });

    // Sort: pending first, then newest
    return owners.sort((a, b) => {
      if (a.status === 'pending_approval' && b.status !== 'pending_approval') return -1;
      if (b.status === 'pending_approval' && a.status !== 'pending_approval') return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }

  /**
   * SuperAdmin: Approve PG Owner
   */
  static async approveOwner(ownerId: string) {
    let foundOwner: StoredUser | null = null;
    let ownerPhone = '';

    for (const [phone, user] of userRegistry.entries()) {
      if (user.id === ownerId || user.phone === ownerId) {
        foundOwner = user;
        ownerPhone = phone;
        break;
      }
    }

    if (!foundOwner) {
      throw new Error('PG Owner account not found');
    }

    const owner: StoredUser = foundOwner;
    owner.status = 'active';
    userRegistry.set(ownerPhone, owner);

    return {
      success: true,
      message: `PG Owner "${owner.orgName || owner.full_name}" has been approved! They can now access their dashboard.`,
      owner: {
        id: owner.id,
        phone: owner.phone,
        full_name: owner.full_name,
        orgName: owner.orgName,
        status: 'active',
      },
    };
  }

  /**
   * SuperAdmin: Reject PG Owner
   */
  static async rejectOwner(ownerId: string) {
    let foundOwner: StoredUser | null = null;
    let ownerPhone = '';

    for (const [phone, user] of userRegistry.entries()) {
      if (user.id === ownerId || user.phone === ownerId) {
        foundOwner = user;
        ownerPhone = phone;
        break;
      }
    }

    if (!foundOwner) {
      throw new Error('PG Owner account not found');
    }

    const owner: StoredUser = foundOwner;
    owner.status = 'rejected';
    userRegistry.set(ownerPhone, owner);

    return {
      success: true,
      message: `PG Owner "${owner.orgName || owner.full_name}" has been rejected.`,
    };
  }

  /**
   * Register a Student / Resident account (called during Wall QR Check-in)
   */
  static async registerStudent(phone: string, password: string, fullName: string, propertyId?: string) {
    const cleanPhone = phone.trim();

    if (userRegistry.has(cleanPhone)) {
      throw new Error('An account with this phone number already exists.');
    }

    const userId = `resident-${Date.now()}`;

    const newStudent: StoredUser = {
      id: userId,
      phone: cleanPhone,
      password,
      full_name: fullName.trim(),
      role: 'tenant',
      orgId: propertyId,
      propertyId,
      status: 'active',
      created_at: new Date().toISOString(),
    };
    userRegistry.set(cleanPhone, newStudent);

    const token = jwt.sign(
      {
        id: userId,
        phone: cleanPhone,
        full_name: fullName.trim(),
        role: 'tenant',
        propertyId,
      },
      env.JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      access_token: token,
      token_type: 'bearer',
      user: {
        id: userId,
        phone: cleanPhone,
        full_name: fullName.trim(),
        role: 'tenant',
        propertyId,
      },
    };
  }

  static async linkStudentProfile(userId: string, phone: string, fullName: string) {
    return { success: true, message: 'Profile linked locally' };
  }
}
