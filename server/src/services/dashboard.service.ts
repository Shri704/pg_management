import { supabaseAdmin } from '../config/supabase.js';

export class DashboardService {
  static async getOwnerMetrics(orgId: string) {
    // Total properties
    const { count: totalProperties } = await supabaseAdmin
      .from('properties')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId);

    // Total rooms & beds
    const { data: beds } = await supabaseAdmin
      .from('beds')
      .select('status, properties!inner(org_id)')
      .eq('properties.org_id', orgId);

    const totalBeds = beds?.length || 0;
    const occupiedBeds = beds?.filter((b: any) => b.status === 'occupied').length || 0;
    const availableBeds = beds?.filter((b: any) => b.status === 'available').length || 0;

    // Active tenants
    const { count: activeTenants } = await supabaseAdmin
      .from('tenants')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('status', 'active');

    // Pending student check-ins
    const { count: pendingCheckins } = await supabaseAdmin
      .from('student_checkins')
      .select('*', { count: 'exact', head: true })
      .eq('org_id', orgId)
      .eq('status', 'pending');

    // Recent invoices & revenue calculation
    const { data: invoices } = await supabaseAdmin
      .from('invoices')
      .select('total_amount, paid_amount, status')
      .eq('org_id', orgId);

    const totalRevenue = invoices?.reduce((acc: number, curr: any) => acc + Number(curr.paid_amount || 0), 0) || 0;
    const pendingDues = invoices?.reduce((acc: number, curr: any) => {
      const remaining = Number(curr.total_amount || 0) - Number(curr.paid_amount || 0);
      return acc + (remaining > 0 ? remaining : 0);
    }, 0) || 0;

    return {
      properties: totalProperties || 0,
      tenants: activeTenants || 0,
      beds: {
        total: totalBeds,
        occupied: occupiedBeds,
        available: availableBeds,
        occupancyRate: totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0,
      },
      checkins: {
        pending: pendingCheckins || 0,
      },
      finance: {
        totalCollected: totalRevenue,
        pendingDues,
      },
    };
  }

  static async getStudentDashboard(userId: string) {
    const { data, error } = await supabaseAdmin.rpc('get_student_dashboard_data', {
      p_user_id: userId,
    });

    if (error) throw new Error(error.message);
    return data;
  }
}
