import { supabaseAdmin } from '../config/supabase.js';

export class PropertyService {
  static async listProperties(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('properties')
      .select('*, rooms(*, beds(*))')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getProperty(propertyId: string) {
    const { data, error } = await supabaseAdmin
      .from('properties')
      .select('*, rooms(*, beds(*))')
      .eq('id', propertyId)
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async createProperty(orgId: string, propertyData: any) {
    const { data, error } = await supabaseAdmin
      .from('properties')
      .insert({ ...propertyData, org_id: orgId })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async updateProperty(propertyId: string, orgId: string, updates: any) {
    const { data, error } = await supabaseAdmin
      .from('properties')
      .update(updates)
      .eq('id', propertyId)
      .eq('org_id', orgId)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async deleteProperty(propertyId: string, orgId: string) {
    const { error } = await supabaseAdmin
      .from('properties')
      .delete()
      .eq('id', propertyId)
      .eq('org_id', orgId);

    if (error) throw new Error(error.message);
    return true;
  }
}
