import { supabaseAdmin } from '../config/supabase.js';

export class OperationsService {
  static async listComplaints(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('complaints')
      .select('*, tenants(full_name, phone), properties(name)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateComplaint(complaintId: string, orgId: string, updates: any) {
    const { data, error } = await supabaseAdmin
      .from('complaints')
      .update(updates)
      .eq('id', complaintId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async listAnnouncements(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('announcements')
      .select('*, properties(name)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async createAnnouncement(orgId: string, announcementData: any) {
    const { data, error } = await supabaseAdmin
      .from('announcements')
      .insert({ ...announcementData, org_id: orgId })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
