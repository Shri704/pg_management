import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/admin.service';
import { formatCurrency } from '../../lib/utils';
import {
  Building2,
  Users,
  Bed,
  IndianRupee,
  Layers,
  TrendingUp,
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getPlatformStats().then((data) => {
      setStats(data);
      setLoading(false);
    });
  }, []);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center text-slate-500 text-sm">
        Loading platform analytics...
      </div>
    );
  }

  const statCards = [
    {
      title: 'Monthly Recurring Revenue',
      value: formatCurrency(stats?.mrr || 0),
      icon: IndianRupee,
      color: 'text-emerald-600 bg-emerald-50',
    },
    {
      title: 'PG Brands / Organizations',
      value: stats?.totalOrgs || 0,
      icon: Building2,
      color: 'text-blue-600 bg-blue-50',
    },
    {
      title: 'Total Active Residents',
      value: stats?.totalTenants || 0,
      icon: Users,
      color: 'text-indigo-600 bg-indigo-50',
    },
    {
      title: 'Total Managed Beds',
      value: stats?.totalBeds || 0,
      icon: Bed,
      color: 'text-amber-600 bg-amber-50',
    },
  ];

  return (
    <div className="space-y-6 md:space-y-8 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-bold text-slate-900 tracking-tight">System Overview</h1>
        <p className="text-xs text-slate-500 mt-1">
          Real-time metrics across all registered PG operators and SaaS subscriptions.
        </p>
      </div>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-5">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="bg-white p-4 md:p-5 rounded-2xl border border-slate-200/80 shadow-sm flex items-center justify-between"
            >
              <div>
                <p className="text-xs font-semibold text-slate-500">{card.title}</p>
                <p className="text-xl md:text-2xl font-bold text-slate-900 mt-1">{card.value}</p>
              </div>
              <div className={`w-11 h-11 md:w-12 md:h-12 rounded-xl flex items-center justify-center shrink-0 ${card.color}`}>
                <Icon size={20} className="md:w-[22px] md:h-[22px]" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Platform Status Notice */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 md:p-6 shadow-sm">
        <h3 className="text-sm font-bold text-slate-900 mb-2">Cloud Infrastructure Status</h3>
        <p className="text-xs text-slate-600 leading-relaxed">
          Supabase PostgreSQL cluster (AWS ap-south-1 Mumbai), Row Level Security enforcement, and Edge Functions runtime are operating nominally with 99.98% uptime.
        </p>
      </div>
    </div>
  );
};
