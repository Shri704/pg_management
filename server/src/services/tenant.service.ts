import { supabaseAdmin } from '../config/supabase.js';

export class TenantService {
  static async listTenants(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('tenants')
      .select('*, properties(name), rooms(room_number), beds(bed_number)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getTenant(tenantId: string, orgId?: string) {
    let query = supabaseAdmin
      .from('tenants')
      .select('*, properties(name, address, contact_number), rooms(room_number), beds(bed_number), invoices(*)')
      .eq('id', tenantId);

    if (orgId) {
      query = query.eq('org_id', orgId);
    }

    const { data, error } = await query.single();
    if (error) throw new Error(error.message);
    return data;
  }

  static async updateTenantStatus(tenantId: string, orgId: string, status: string) {
    const { data, error } = await supabaseAdmin
      .from('tenants')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', tenantId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
