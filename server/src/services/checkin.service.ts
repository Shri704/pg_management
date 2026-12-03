import { supabaseAdmin, isSupabaseConfigured } from '../config/supabase.js';
import { propertyRegistry, checkinRegistry, StudentCheckinRecord, CheckinFormConfig } from './property.registry.js';
import { AuthService } from './auth.service.js';
import { NotificationService } from './notification.service.js';

export class CheckinService {
  /**
   * Public endpoint called when a student scans a PG Owner's wall QR code.
   * Resolves the exact PG Owner's property information.
   */
  static async getPublicProperty(propertyId: string) {
    // 1. Check local property registry first
    const localProp = propertyRegistry.get(propertyId);
    if (localProp) {
      return localProp;
    }

    // 2. If Supabase is configured, query Supabase properties table
    if (isSupabaseConfigured) {
      try {
        const { data: prop, error } = await supabaseAdmin
          .from('properties')
          .select('id, org_id, name, address_line1, city, state, contact_phone, contact_email, gate_closing_time, rules_and_regulations, amenities, property_type')
          .eq('id', propertyId)
          .single();

        if (!error && prop) {
          return prop;
        }
      } catch (sbErr) {
        console.warn('Supabase property lookup note:', sbErr);
      }
    }

    // 3. Fallback: Parse property ID or return default PG property so the student is never blocked
    const fallbackProp = {
      id: propertyId,
      org_id: `org-${propertyId.replace('prop-', '')}`,
      name: 'Hostel & PG Accommodation Desk',
      property_type: 'coliving',
      address_line1: 'Main Reception & Admission Desk',
      city: 'Bengaluru',
      state: 'Karnataka',
      contact_phone: propertyId.startsWith('prop-') ? propertyId.replace('prop-', '') : '9876543210',
      contact_email: 'warden@pgsystem.local',
      gate_closing_time: '10:30 PM',
      rules_and_regulations: '1. Please submit valid Government ID proof. 2. Quiet hours after 10 PM.',
      amenities: ['Wi-Fi', 'Food', 'AC', 'Housekeeping', 'Security'],
    };

    propertyRegistry.set(propertyId, fallbackProp);
    return fallbackProp;
  }

  /**
   * Owner endpoint: Save custom Check-in Form configuration & PG poster details before generating QR code
   */
  static async saveFormConfig(
    propertyId: string,
    payload: {
      name?: string;
      address_line1?: string;
      contact_phone?: string;
      gate_closing_time?: string;
      rules_and_regulations?: string;
      checkin_form_config: CheckinFormConfig;
    }
  ) {
    const existing = await this.getPublicProperty(propertyId);
    const updated = {
      ...existing,
      name: payload.name || existing.name,
      address_line1: payload.address_line1 || existing.address_line1,
      contact_phone: payload.contact_phone || existing.contact_phone,
      gate_closing_time: payload.gate_closing_time || existing.gate_closing_time,
      rules_and_regulations: payload.rules_and_regulations || existing.rules_and_regulations,
      checkin_form_config: payload.checkin_form_config,
    };

    propertyRegistry.set(propertyId, updated);
    return updated;
  }

  /**
   * Submit student check-in form from wall QR code scan
   */
  static async submitCheckin(payload: {
    property_id: string;
    full_name: string;
    phone: string;
    alternate_phone?: string;
    email?: string;
    gender?: string;
    date_of_birth?: string;
    purpose_of_stay: string;
    purpose_details?: string;
    stay_duration_months?: number;
    expected_move_in?: string;
    preferred_room_type?: string;
    id_proof_type?: string;
    id_proof_number?: string;
    id_proof_url?: string;
    photo_url?: string;
    emergency_contact_name?: string;
    emergency_contact_phone?: string;
    emergency_contact_relation?: string;
    permanent_address?: string;
    password?: string;
    notes?: string;
  }) {
    // Resolve organization ID cleanly even after a server restart
    let orgId = payload.property_id?.startsWith('prop-')
      ? `org-${payload.property_id.replace('prop-', '')}`
      : 'org-demo-1';
    const localProp = propertyRegistry.get(payload.property_id);
    if (localProp) {
      orgId = localProp.org_id;
    }

    const checkinId = `chk-${Date.now()}`;

    // ── Validate password + account FIRST so a duplicate check-in is never created ──
    const studentPass = (payload.password || '').trim();
    if (studentPass.length < 6) {
      throw new Error('Please enter a Resident Portal Password of at least 6 characters.');
    }

    const cleanPhone = String(payload.phone || '').replace(/\D/g, '').slice(-10);
    const duplicatePending = Array.from(checkinRegistry.values()).find(
      (c) =>
        String(c.phone || '').replace(/\D/g, '').slice(-10) === cleanPhone &&
        (c.status === 'pending' || (c.status as string) === 'submitted')
    );
    if (duplicatePending) {
      throw new Error(
        'A check-in request for this mobile number is already pending PG Owner approval. Please wait for approval, then sign in with the password you created.'
      );
    }

    // Throws if this mobile number already has an account (owner / active / pending resident)
    await AuthService.registerStudent(
      payload.phone,
      studentPass,
      payload.full_name,
      payload.property_id,
      'pending_approval'
    );

    const checkinRecord: StudentCheckinRecord = {
      id: checkinId,
      org_id: orgId,
      property_id: payload.property_id,
      full_name: payload.full_name,
      phone: payload.phone,
      alternate_phone: payload.alternate_phone,
      email: payload.email,
      gender: payload.gender,
      purpose_of_stay: payload.purpose_of_stay,
      purpose_details: payload.purpose_details,
      stay_duration_months: payload.stay_duration_months,
      expected_move_in: payload.expected_move_in,
      preferred_room_type: payload.preferred_room_type,
      id_proof_type: payload.id_proof_type,
      id_proof_number: payload.id_proof_number,
      id_proof_url: payload.id_proof_url,
      photo_url: payload.photo_url,
      emergency_contact_name: payload.emergency_contact_name,
      emergency_contact_phone: payload.emergency_contact_phone,
      emergency_contact_relation: payload.emergency_contact_relation,
      permanent_address: payload.permanent_address,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    // Store in local registry
    checkinRegistry.set(checkinId, checkinRecord);

    // Save to Supabase if configured and table exists (strip password so it's only in Auth)
    if (isSupabaseConfigured) {
      try {
        const { password: _omitPassword, ...checkinFields } = payload;
        await supabaseAdmin.from('student_checkins').insert({
          ...checkinFields,
          org_id: orgId,
          status: 'pending',
        });
      } catch (sbErr) {
        console.warn('Supabase checkin insert note:', sbErr);
      }
    }

    return {
      ...checkinRecord,
      reference_code: `CHK-${checkinId.substring(4)}`,
    };
  }

  /**
   * List check-in submissions for PG Owner
   */
  static async listCheckins(orgId?: string, status?: string) {
    let all = Array.from(checkinRegistry.values());
    if (orgId) {
      all = all.filter((c) => c.org_id === orgId);
    }
    if (status) {
      all = all.filter((c) => c.status === status);
    }
    return all;
  }

  static async list(orgId?: string) {
    return this.listCheckins(orgId);
  }

  /**
   * Admit resident, assign room/bed, and activate their Resident Portal login
   */
  static async admitStudent(
    checkinId: string,
    bedId?: string,
    monthlyRent?: number,
    deposit?: number,
    extra?: { room_number?: string; bed_label?: string; phone?: string; full_name?: string; orgName?: string }
  ) {
    const record = checkinRegistry.get(checkinId);
    const residentPhone = record?.phone || extra?.phone || '';
    const residentName = record?.full_name || extra?.full_name || 'Resident';
    const propertyId = record?.property_id;

    if (record) {
      record.status = 'approved';
      (record as any).assigned_room = extra?.room_number ? `Room ${extra.room_number}` : undefined;
      (record as any).assigned_bed = extra?.bed_label || bedId;
    }

    // Activate resident account so they can immediately log in at /login with their mobile + password
    if (residentPhone) {
      await AuthService.activateResident(residentPhone, residentName, propertyId, extra?.orgName);

      // Notify resident that their admission is approved and bed is allotted
      NotificationService.create({
        type: 'notice',
        title: 'Admission Approved & Bed Allotted!',
        message: `Welcome ${residentName}! You have been allotted Room ${extra?.room_number || ''} (${extra?.bed_label || bedId || 'Bed'}). You can now sign in to your Resident Portal.`,
        target_phone: residentPhone,
      });
    }

    return {
      success: true,
      checkin_id: checkinId,
      status: 'approved',
      resident_activated: Boolean(residentPhone),
      monthly_rent: monthlyRent,
      deposit,
      message: `Admitted ${residentName} and activated their Resident Portal login.`,
    };
  }

  static async admit(checkinId: string, orgId: string, payload: any) {
    return this.admitStudent(checkinId, payload?.bed_id, payload?.monthly_rent, payload?.deposit, {
      room_number: payload?.room_number,
      bed_label: payload?.bed_label,
      phone: payload?.phone,
      full_name: payload?.full_name,
      orgName: payload?.org_name || orgId,
    });
  }
}
