import jwt from 'jsonwebtoken';
import { supabaseAdmin, supabaseClient, isSupabaseConfigured } from '../config/supabase.js';
import { env } from '../config/env.js';
import { UserRole } from '../types/index.js';
import { propertyRegistry, checkinRegistry } from './property.registry.js';

export type UserStatus = 'active' | 'pending_approval' | 'rejected' | 'suspended';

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

// User registry for registered PG owners and residents (SuperAdmin is authenticated via environment credentials)
export const userRegistry: Map<string, StoredUser> = new Map();

// Fast 30-second TTL cache for Supabase Auth users list (prevents slow 1-2s remote round-trips on every request)
let supabaseUsersCache: { users: any[]; expiresAt: number } | null = null;
const SUPABASE_CACHE_TTL_MS = 30_000;

export class AuthService {
  private static invalidateSupabaseUsersCache() {
    supabaseUsersCache = null;
  }

  private static async getCachedSupabaseUsers(): Promise<any[]> {
    if (!isSupabaseConfigured) return [];
    const now = Date.now();
    if (supabaseUsersCache && now < supabaseUsersCache.expiresAt) {
      return supabaseUsersCache.users;
    }
    try {
      const { data, error } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
      if (!error && data?.users) {
        supabaseUsersCache = { users: data.users, expiresAt: now + SUPABASE_CACHE_TTL_MS };
        return data.users;
      }
    } catch (err) {
      console.warn('Supabase listUsers cache fetch warning:', err);
    }
    return supabaseUsersCache?.users || [];
  }
  /**
   * Normalize phone numbers to 10 digits (handles "+91 9900334627", "9900334627", spaces, etc.)
   */
  private static normalizePhone(phone: string): string {
    const digits = phone.replace(/\D/g, '');
    return digits.length > 10 ? digits.slice(-10) : digits;
  }

  /**
   * Single source of truth: does an account already exist for this mobile number?
   * Checks the in-memory registry AND Supabase Auth (survives server restarts).
   */
  static async findExistingAccount(
    phone: string
  ): Promise<{ role: UserRole; status: UserStatus; source: 'memory' | 'supabase'; sbUser?: any } | null> {
    const cleanPhone = this.normalizePhone(phone);
    if (!cleanPhone) return null;

    const local = userRegistry.get(cleanPhone);
    if (local) {
      return { role: local.role, status: local.status, source: 'memory' };
    }

    if (isSupabaseConfigured) {
      const email = `${cleanPhone}@pgsystem.local`;
      const sbUsers = await this.getCachedSupabaseUsers();
      const sbUser = sbUsers.find(
        (u) => u.email?.toLowerCase() === email || this.normalizePhone(String(u.user_metadata?.phone || '')) === cleanPhone
      );
      if (sbUser) {
        const meta = sbUser.user_metadata || {};
        return {
          role: ((meta.role as UserRole) || 'tenant'),
          status: ((meta.status as UserStatus) || 'active'),
          source: 'supabase',
          sbUser,
        };
      }
    }

    return null;
  }

  /**
   * Universal Login using Phone Number + Password
   * Automatically validates role & approval status
   */
  static async login(phone: string, password: string) {
    const cleanPhone = this.normalizePhone(phone);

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

    // 1B. Built-in Resident Portal Credentials (0000000000 / 0000)
    if (cleanPhone === '0000000000' && password === '0000') {
      const residentUser = {
        id: 'resident-demo-0000000000',
        phone: '0000000000',
        full_name: 'Resident Demo',
        role: 'tenant' as UserRole,
        orgId: 'org-pg-mate-demo',
        orgName: 'PG Mate Residence',
        propertyId: 'prop-pg-mate-demo',
        status: 'active' as UserStatus,
      };

      const token = jwt.sign(residentUser, env.JWT_SECRET, { expiresIn: '7d' });

      return {
        access_token: token,
        token_type: 'bearer',
        expires_in: 604800,
        user: residentUser,
      };
    }

    // 2. Check in-memory registered users (Owners / Students)
    const localUser = userRegistry.get(cleanPhone);
    if (localUser && localUser.password === password) {
      // Check if PG Owner or Resident registration is pending approval
      if (localUser.status === 'pending_approval') {
        throw new Error(
          localUser.role === 'owner'
            ? 'Your PG registration is currently PENDING APPROVAL by the Super Admin. You will be granted dashboard access once approved.'
            : 'Your check-in request is PENDING APPROVAL by the PG Owner. You can sign in as soon as your bed is allotted.'
        );
      }

      if (localUser.status === 'rejected') {
        throw new Error('Your PG account request has been declined. Please contact platform support.');
      }

      if (localUser.status === 'suspended') {
        throw new Error('Your PG account has been SUSPENDED by the Super Admin. Please contact platform support to reactivate.');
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
        const role = (metadata.role as UserRole) || 'tenant';
        const status = (metadata.status as UserStatus) || 'active';
        const propertyId = metadata.property_id || `prop-${cleanPhone}`;

        if (status === 'pending_approval') {
          throw new Error(
            role === 'owner'
              ? 'Your PG registration is currently PENDING APPROVAL by the Super Admin. You will be granted dashboard access once approved.'
              : 'Your check-in request is PENDING APPROVAL by the PG Owner. You can sign in as soon as your bed is allotted.'
          );
        }

        if (status === 'rejected') {
          throw new Error('Your PG account request has been declined. Please contact platform support.');
        }

        if (status === 'suspended') {
          throw new Error('Your PG account has been SUSPENDED by the Super Admin. Please contact platform support to reactivate.');
        }

        const userPayload = {
          id: data.user.id,
          phone: cleanPhone,
          full_name: (metadata.full_name as string) || 'PG User',
          role,
          orgId: (metadata.org_id as string) || `org-${cleanPhone}`,
          orgName: metadata.org_name as string | undefined,
          propertyId,
          status,
        };

        // Re-hydrate in-memory registry so subsequent lookups & restarts stay fast and consistent
        userRegistry.set(cleanPhone, {
          ...userPayload,
          password,
          created_at: data.user.created_at || new Date().toISOString(),
        });

        // Sign a standard app JWT containing role, orgId, orgName, propertyId
        const token = jwt.sign(userPayload, env.JWT_SECRET, { expiresIn: '7d' });

        return {
          access_token: token,
          token_type: 'bearer',
          expires_in: 604800,
          user: userPayload,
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
    const cleanPhone = this.normalizePhone(phone);

    if (cleanPhone.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }

    // Block duplicates in memory AND in Supabase Auth (prevents duplicate accounts after server restarts)
    const existingAccount = await this.findExistingAccount(cleanPhone);
    if (existingAccount || cleanPhone === env.DEFAULT_SUPERADMIN_PHONE) {
      throw new Error('An account with this mobile number already exists. Please sign in instead.');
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

    // Sync to Supabase using Admin createUser with email_confirm: true so re-login works even after server restarts
    if (isSupabaseConfigured) {
      try {
        const email = `${cleanPhone}@pgsystem.local`;
        const { data: created, error: createErr } = await supabaseAdmin.auth.admin.createUser({
          email,
          password,
          email_confirm: true,
          user_metadata: {
            full_name: fullName.trim(),
            phone: cleanPhone,
            role: 'owner',
            org_id: orgId,
            org_name: orgName.trim(),
            property_id: propertyId,
            status: 'pending_approval',
          },
        });
        if (createErr) {
          console.warn('Supabase admin.createUser warning:', createErr.message);
        } else if (created?.user?.id) {
          newOwner.id = created.user.id;
          userRegistry.set(cleanPhone, newOwner);
        }
        this.invalidateSupabaseUsersCache();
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
   * SuperAdmin: List ALL registered users (PG Owners, Students/Residents, Managers)
   * Merges in-memory registry and Supabase Auth users (if configured)
   */
  static async listAllUsers() {
    const mergedByPhone = new Map<string, Omit<StoredUser, 'password'> & { password: string }>();

    // 1. Add all in-memory registered users
    userRegistry.forEach((user) => {
      mergedByPhone.set(user.phone, {
        ...user,
        password: '***',
      });
    });

    // 2. Also fetch Supabase Auth users via 30s TTL cache (responds in <2ms on cache hit)
    if (isSupabaseConfigured) {
      const sbUsers = await this.getCachedSupabaseUsers();
      for (const sbUser of sbUsers) {
        const meta = sbUser.user_metadata || {};
        const phone =
          (meta.phone as string) ||
          (sbUser.phone as string) ||
          (sbUser.email ? sbUser.email.replace('@pgsystem.local', '') : sbUser.id);

        if (phone === env.DEFAULT_SUPERADMIN_PHONE) continue;

        if (!mergedByPhone.has(phone)) {
          mergedByPhone.set(phone, {
            id: sbUser.id,
            phone,
            password: '***',
            full_name: (meta.full_name as string) || sbUser.email || 'Registered User',
            role: ((meta.role as UserRole) || 'tenant'),
            orgId: meta.org_id as string | undefined,
            orgName: meta.org_name as string | undefined,
            propertyId: meta.property_id as string | undefined,
            status: ((meta.status as UserStatus) || 'active'),
            created_at: sbUser.created_at || new Date().toISOString(),
          });
        }
      }
    }

    const users = Array.from(mergedByPhone.values());
    return users.sort((a, b) => {
      if (a.status === 'pending_approval' && b.status !== 'pending_approval') return -1;
      if (b.status === 'pending_approval' && a.status !== 'pending_approval') return 1;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }

  /**
   * SuperAdmin: List all PG Owners & their approval status
   */
  static async listOwners() {
    const allUsers = await this.listAllUsers();
    return allUsers.filter((u) => u.role === 'owner');
  }

  /**
   * Internal helper to update a user's status in both in-memory registry and Supabase Auth
   */
  private static async updateOwnerStatus(ownerId: string, newStatus: UserStatus) {
    let foundOwner: StoredUser | null = null;
    let ownerPhone = '';
    let ownerName = '';

    for (const [phone, user] of userRegistry.entries()) {
      if (user.id === ownerId || user.phone === ownerId) {
        foundOwner = user;
        ownerPhone = phone;
        ownerName = user.orgName || user.full_name;
        break;
      }
    }

    if (foundOwner) {
      foundOwner.status = newStatus;
      userRegistry.set(ownerPhone, foundOwner);
    }

    let updatedInSupabase = false;
    if (isSupabaseConfigured) {
      try {
        const { data } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
        const match = data?.users?.find((u) => {
          const meta = u.user_metadata || {};
          const sbPhone =
            (meta.phone as string) ||
            (u.phone as string) ||
            (u.email ? u.email.replace('@pgsystem.local', '') : '');
          return u.id === ownerId || sbPhone === ownerId || (ownerPhone && sbPhone === ownerPhone);
        });

        if (match) {
          const meta = match.user_metadata || {};
          if (!ownerName) ownerName = (meta.org_name as string) || (meta.full_name as string) || match.email || match.id;
          if (!ownerPhone) ownerPhone = (meta.phone as string) || (match.phone as string) || '';
          await supabaseAdmin.auth.admin.updateUserById(match.id, {
            email_confirm: true,
            user_metadata: {
              ...meta,
              status: newStatus,
            },
          });
          this.invalidateSupabaseUsersCache();
          updatedInSupabase = true;
        }
      } catch (sbErr) {
        console.warn('Supabase status update warning:', sbErr);
      }
    }

    if (!foundOwner && !updatedInSupabase) {
      throw new Error('PG Owner account not found');
    }

    return {
      id: foundOwner?.id || ownerId,
      phone: foundOwner?.phone || ownerPhone,
      full_name: foundOwner?.full_name || ownerName,
      orgName: foundOwner?.orgName || ownerName,
      status: newStatus,
    };
  }

  /**
   * SuperAdmin: Approve PG Owner
   */
  static async approveOwner(ownerId: string) {
    const owner = await this.updateOwnerStatus(ownerId, 'active');
    return {
      success: true,
      message: `PG "${owner.orgName || owner.full_name}" has been approved! They can now access their dashboard.`,
      owner,
    };
  }

  /**
   * SuperAdmin: Reject PG Owner
   */
  static async rejectOwner(ownerId: string) {
    const owner = await this.updateOwnerStatus(ownerId, 'rejected');
    return {
      success: true,
      message: `PG "${owner.orgName || owner.full_name}" has been rejected.`,
      owner,
    };
  }

  /**
   * SuperAdmin: Suspend PG Business (blocks owner login until reactivated)
   */
  static async suspendOwner(ownerId: string) {
    const owner = await this.updateOwnerStatus(ownerId, 'suspended');
    return {
      success: true,
      message: `PG "${owner.orgName || owner.full_name}" has been SUSPENDED. Owner dashboard access is blocked.`,
      owner,
    };
  }

  /**
   * SuperAdmin: Reactivate a Suspended PG Business
   */
  static async reactivateOwner(ownerId: string) {
    const owner = await this.updateOwnerStatus(ownerId, 'active');
    return {
      success: true,
      message: `PG "${owner.orgName || owner.full_name}" has been REACTIVATED.`,
      owner,
    };
  }

  /**
   * SuperAdmin: Hard Delete ANY user (PG Owner or Student/Resident) permanently
   * Removes all in-memory records AND hard-deletes from Supabase Auth & DB tables so zero storage remains.
   */
  static async hardDeleteUser(userIdOrPhone: string) {
    if (
      userIdOrPhone === 'superadmin-dev-01' ||
      userIdOrPhone === env.DEFAULT_SUPERADMIN_PHONE
    ) {
      throw new Error('Cannot delete the Super Admin account.');
    }

    let foundPhone = '';
    let foundName = '';
    let foundPropertyId = '';
    let foundOrgId = '';

    // 1. Search and hard-delete from in-memory userRegistry
    for (const [phone, user] of userRegistry.entries()) {
      if (user.id === userIdOrPhone || user.phone === userIdOrPhone) {
        foundPhone = phone;
        foundName = user.orgName || user.full_name;
        foundPropertyId = user.propertyId || '';
        foundOrgId = user.orgId || '';
        break;
      }
    }

    if (foundPhone) {
      userRegistry.delete(foundPhone);
    }

    // 2. Hard-delete associated property from in-memory propertyRegistry
    if (foundPropertyId && propertyRegistry.has(foundPropertyId)) {
      propertyRegistry.delete(foundPropertyId);
    }

    // 3. Hard-delete associated check-ins from in-memory checkinRegistry
    for (const [chkId, chk] of checkinRegistry.entries()) {
      if (
        (foundPhone && chk.phone === foundPhone) ||
        (foundPropertyId && chk.property_id === foundPropertyId)
      ) {
        checkinRegistry.delete(chkId);
      }
    }

    // 4. Hard-delete from Supabase Auth & Postgres tables if configured (zero DB storage left behind)
    if (isSupabaseConfigured) {
      try {
        let supabaseUserId: string | null = null;
        const { data } = await supabaseAdmin.auth.admin.listUsers({ perPage: 1000 });
        if (data?.users) {
          const match = data.users.find((u) => {
            const meta = u.user_metadata || {};
            const sbPhone =
              (meta.phone as string) ||
              (u.phone as string) ||
              (u.email ? u.email.replace('@pgsystem.local', '') : '');
            return (
              u.id === userIdOrPhone ||
              sbPhone === userIdOrPhone ||
              (foundPhone && sbPhone === foundPhone)
            );
          });

          if (match) {
            supabaseUserId = match.id;
            const meta = match.user_metadata || {};
            if (!foundName) foundName = (meta.org_name as string) || (meta.full_name as string) || match.email || match.id;
            if (!foundPhone) foundPhone = (meta.phone as string) || (match.phone as string) || '';
            if (!foundPropertyId) foundPropertyId = (meta.property_id as string) || '';
            if (!foundOrgId) foundOrgId = (meta.org_id as string) || '';
          }
        }

        // Hard-delete database rows if tables exist
        if (supabaseUserId) {
          await supabaseAdmin.from('profiles').delete().eq('id', supabaseUserId).then(() => {}, () => {});
          await supabaseAdmin.from('tenants').delete().eq('user_id', supabaseUserId).then(() => {}, () => {});
        }
        if (foundPhone) {
          await supabaseAdmin.from('tenants').delete().eq('phone', foundPhone).then(() => {}, () => {});
        }
        if (foundPropertyId) {
          await supabaseAdmin.from('properties').delete().eq('id', foundPropertyId).then(() => {}, () => {});
        }
        if (foundOrgId) {
          await supabaseAdmin.from('organizations').delete().eq('id', foundOrgId).then(() => {}, () => {});
        }

        // Finally, hard-delete from Supabase Auth
        if (supabaseUserId) {
          await supabaseAdmin.auth.admin.deleteUser(supabaseUserId);
          this.invalidateSupabaseUsersCache();
        }
      } catch (sbErr) {
        console.warn('Supabase hard delete warning:', sbErr);
      }
    }

    return {
      success: true,
      hard_deleted: true,
      message: `User "${foundName || userIdOrPhone}" permanently hard-deleted with all associated data.`,
    };
  }

  /**
   * SuperAdmin: Delete PG Owner & Organization (Hard Delete)
   */
  static async deleteOwner(ownerId: string) {
    return this.hardDeleteUser(ownerId);
  }

  /**
   * Register / upsert a Student / Resident account (called during Wall QR Check-in)
   * Starts as 'pending_approval' until the PG Owner clicks Approve & Assign Bed.
   */
  static async registerStudent(
    phone: string,
    password: string,
    fullName: string,
    propertyId?: string,
    initialStatus: UserStatus = 'pending_approval'
  ) {
    const cleanPhone = this.normalizePhone(phone);
    if (cleanPhone.length !== 10) {
      throw new Error('Please enter a valid 10-digit mobile number.');
    }
    if (cleanPhone === env.DEFAULT_SUPERADMIN_PHONE || cleanPhone === '0000000000') {
      throw new Error('This mobile number cannot be used for resident registration.');
    }

    // ── One mobile number = one account. Never overwrite an existing account's password/role. ──
    const existingAccount = await this.findExistingAccount(cleanPhone);
    if (existingAccount) {
      if (existingAccount.role !== 'tenant') {
        throw new Error(
          'This mobile number is already registered as a PG Owner / staff account. Please use a different number or sign in.'
        );
      }
      if (existingAccount.status === 'active') {
        throw new Error(
          'You already have an active Resident account with this mobile number. Please sign in with your password instead of checking in again.'
        );
      }
      if (existingAccount.status === 'pending_approval') {
        throw new Error(
          'A check-in request for this mobile number is already pending PG Owner approval. Please wait for approval, then sign in with the password you created.'
        );
      }
      if (existingAccount.status === 'suspended') {
        throw new Error('This Resident account is suspended. Please contact your PG Owner.');
      }
      // status === 'rejected' → allowed to re-apply (account is re-used below, not duplicated)
    }

    const existing = userRegistry.get(cleanPhone);
    let userId = existing?.id || `resident-${Date.now()}`;

    const newStudent: StoredUser = {
      id: userId,
      phone: cleanPhone,
      password,
      full_name: fullName.trim(),
      role: 'tenant',
      orgId: propertyId,
      propertyId,
      status: existing?.status === 'active' ? 'active' : initialStatus,
      created_at: existing?.created_at || new Date().toISOString(),
    };
    userRegistry.set(cleanPhone, newStudent);

    // Also persist / update resident in Supabase Auth (confirmed) so login works across server restarts
    if (isSupabaseConfigured) {
      try {
        const email = `${cleanPhone}@pgsystem.local`;
        const sbUsers = await this.getCachedSupabaseUsers();
        const existingSb = sbUsers.find(
          (u) => u.email?.toLowerCase() === email.toLowerCase() || u.user_metadata?.phone === cleanPhone
        );

        if (existingSb) {
          userId = existingSb.id;
          newStudent.id = userId;
          userRegistry.set(cleanPhone, newStudent);
          await supabaseAdmin.auth.admin.updateUserById(existingSb.id, {
            password,
            email_confirm: true,
            user_metadata: {
              ...existingSb.user_metadata,
              full_name: fullName.trim(),
              phone: cleanPhone,
              role: 'tenant',
              org_id: propertyId,
              property_id: propertyId,
              status: newStudent.status,
            },
          });
        } else {
          const { data: created } = await supabaseAdmin.auth.admin.createUser({
            email,
            password,
            email_confirm: true,
            user_metadata: {
              full_name: fullName.trim(),
              phone: cleanPhone,
              role: 'tenant',
              org_id: propertyId,
              property_id: propertyId,
              status: newStudent.status,
            },
          });
          if (created?.user?.id) {
            userId = created.user.id;
            newStudent.id = userId;
            userRegistry.set(cleanPhone, newStudent);
          }
        }
        this.invalidateSupabaseUsersCache();
      } catch (sbErr) {
        console.warn('Supabase resident sync warning:', sbErr);
      }
    }

    const isActive = newStudent.status === 'active';
    const token = isActive
      ? jwt.sign(
          {
            id: userId,
            phone: cleanPhone,
            full_name: fullName.trim(),
            role: 'tenant',
            propertyId,
            status: newStudent.status,
          },
          env.JWT_SECRET,
          { expiresIn: '7d' }
        )
      : undefined;

    return {
      // Pending residents get NO session token — they can sign in only after owner approval
      access_token: token,
      token_type: token ? 'bearer' : undefined,
      user: {
        id: userId,
        phone: cleanPhone,
        full_name: fullName.trim(),
        role: 'tenant',
        propertyId,
        status: newStudent.status,
      },
    };
  }

  /**
   * Activate a Resident account when PG Owner clicks Approve & Assign Bed
   */
  static async activateResident(phone: string, fullName?: string, propertyId?: string, orgName?: string) {
    const cleanPhone = this.normalizePhone(phone);
    if (!cleanPhone) return { activated: false };

    const existing = userRegistry.get(cleanPhone);
    if (existing) {
      existing.status = 'active';
      if (orgName) existing.orgName = orgName;
      if (propertyId) existing.propertyId = propertyId;
      userRegistry.set(cleanPhone, existing);
    }

    if (isSupabaseConfigured) {
      try {
        const email = `${cleanPhone}@pgsystem.local`;
        const sbUsers = await this.getCachedSupabaseUsers();
        const existingSb = sbUsers.find(
          (u) => u.email?.toLowerCase() === email.toLowerCase() || u.user_metadata?.phone === cleanPhone
        );
        if (existingSb) {
          await supabaseAdmin.auth.admin.updateUserById(existingSb.id, {
            email_confirm: true,
            user_metadata: {
              ...existingSb.user_metadata,
              full_name: fullName || existingSb.user_metadata?.full_name || 'Resident',
              phone: cleanPhone,
              role: 'tenant',
              org_name: orgName || existingSb.user_metadata?.org_name,
              property_id: propertyId || existingSb.user_metadata?.property_id,
              status: 'active',
            },
          });
          this.invalidateSupabaseUsersCache();
        }
      } catch (sbErr) {
        console.warn('Supabase resident activation warning:', sbErr);
      }
    }

    return { activated: true, phone: cleanPhone };
  }

  /**
   * Owner/Admin: Reset a resident's login password (min 6 chars) in both memory & Supabase Auth
   */
  static async resetResidentPassword(phone: string, newPassword: string) {
    const cleanPhone = this.normalizePhone(phone);
    if (!cleanPhone || cleanPhone.length < 10) {
      throw new Error('Valid 10-digit mobile number is required.');
    }
    if (!newPassword || newPassword.trim().length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }
    const cleanPass = newPassword.trim();

    const existing = userRegistry.get(cleanPhone);
    if (existing) {
      existing.password = cleanPass;
      existing.status = 'active';
      userRegistry.set(cleanPhone, existing);
    }

    if (isSupabaseConfigured) {
      const email = `${cleanPhone}@pgsystem.local`;
      const sbUsers = await this.getCachedSupabaseUsers();
      const existingSb = sbUsers.find(
        (u) => u.email?.toLowerCase() === email.toLowerCase() || u.user_metadata?.phone === cleanPhone
      );
      if (existingSb) {
        const { error } = await supabaseAdmin.auth.admin.updateUserById(existingSb.id, {
          password: cleanPass,
          email_confirm: true,
          user_metadata: {
            ...existingSb.user_metadata,
            phone: cleanPhone,
            role: existingSb.user_metadata?.role || 'tenant',
            status: 'active',
          },
        });
        if (error) {
          throw new Error(error.message || 'Could not update password in auth store.');
        }
      } else {
        const { error } = await supabaseAdmin.auth.admin.createUser({
          email,
          password: cleanPass,
          email_confirm: true,
          user_metadata: {
            full_name: existing?.full_name || 'Resident',
            phone: cleanPhone,
            role: 'tenant',
            status: 'active',
          },
        });
        if (error) {
          throw new Error(error.message || 'Could not create resident auth account.');
        }
      }
      this.invalidateSupabaseUsersCache();
    }

    return { success: true, phone: cleanPhone, message: `Password updated for +91 ${cleanPhone}. Resident can sign in now.` };
  }

  static async linkStudentProfile(userId: string, phone: string, fullName: string) {
    return { success: true, message: 'Profile linked locally' };
  }

  /**
   * Signed-in user changes their OWN password (verifies current password first).
   * Updates both the in-memory registry and Supabase Auth so the new password works after logout/restart.
   */
  static async changeOwnPassword(phone: string, currentPassword: string, newPassword: string) {
    const cleanPhone = this.normalizePhone(phone || '');
    if (cleanPhone.length !== 10) {
      throw new Error('Your session has no valid mobile number. Please sign in again.');
    }
    if (cleanPhone === '0000000000' || cleanPhone === env.DEFAULT_SUPERADMIN_PHONE) {
      throw new Error('Password cannot be changed for this built-in account.');
    }
    const nextPass = (newPassword || '').trim();
    if (nextPass.length < 6) {
      throw new Error('New password must be at least 6 characters.');
    }
    if (!currentPassword) {
      throw new Error('Please enter your current password.');
    }

    // 1. Verify the current password
    let verified = false;
    const local = userRegistry.get(cleanPhone);
    if (local && local.password === currentPassword) {
      verified = true;
    }
    if (!verified && isSupabaseConfigured) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: `${cleanPhone}@pgsystem.local`,
        password: currentPassword,
      });
      verified = !error && Boolean(data?.user);
    }
    if (!verified) {
      throw new Error('Current password is incorrect.');
    }

    // 2. Persist new password everywhere
    if (local) {
      local.password = nextPass;
      userRegistry.set(cleanPhone, local);
    }
    if (isSupabaseConfigured) {
      const account = await this.findExistingAccount(cleanPhone);
      const sbUser =
        account?.sbUser ||
        (await this.getCachedSupabaseUsers()).find(
          (u) => u.email?.toLowerCase() === `${cleanPhone}@pgsystem.local`
        );
      if (sbUser) {
        const { error } = await supabaseAdmin.auth.admin.updateUserById(sbUser.id, { password: nextPass });
        if (error) throw new Error(error.message || 'Could not update password.');
        this.invalidateSupabaseUsersCache();
      }
    }

    return { success: true, message: 'Password changed successfully. Use your new password next time you sign in.' };
  }
}
