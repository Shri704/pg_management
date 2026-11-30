import { supabaseAdmin } from '../config/supabase.js';

export class FinanceService {
  static async listInvoices(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('invoices')
      .select('*, tenants(full_name, phone)')
      .eq('org_id', orgId)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async getInvoice(invoiceId: string, orgId?: string) {
    let query = supabaseAdmin
      .from('invoices')
      .select('*, tenants(full_name, phone, email), payments(*)')
      .eq('id', invoiceId);

    if (orgId) {
      query = query.eq('org_id', orgId);
    }

    const { data, error } = await query.single();
    if (error) throw new Error(error.message);
    return data;
  }

  static async createInvoice(orgId: string, invoiceData: any) {
    const { data, error } = await supabaseAdmin
      .from('invoices')
      .insert({ ...invoiceData, org_id: orgId })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }

  static async listExpenses(orgId: string) {
    const { data, error } = await supabaseAdmin
      .from('expenses')
      .select('*, properties(name)')
      .eq('org_id', orgId)
      .order('expense_date', { ascending: false });

    if (error) throw new Error(error.message);
    return data;
  }

  static async createExpense(orgId: string, expenseData: any) {
    const { data, error } = await supabaseAdmin
      .from('expenses')
      .insert({ ...expenseData, org_id: orgId })
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  }
}
