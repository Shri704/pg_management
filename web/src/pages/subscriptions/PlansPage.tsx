import React, { useEffect, useState } from 'react';
import { adminService } from '../../services/admin.service';
import { formatCurrency } from '../../lib/utils';
import { Check } from 'lucide-react';

export const PlansPage: React.FC = () => {
  const [plans, setPlans] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminService.getSubscriptionPlans().then((data) => {
      setPlans(data || []);
      setLoading(false);
    });
  }, []);

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div>
        <h1 className="text-xl md:text-2xl font-black text-slate-900 tracking-tight">SaaS Subscription Plans</h1>
        <p className="text-xs text-slate-500 mt-1">
          Configure tiers, bed/property limits, and monthly recurring pricing.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        {plans.map((p) => (
          <div
            key={p.id}
            className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between"
          >
            <div>
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-bold text-slate-900 text-base">{p.name}</h3>
                <span className="bg-blue-50 text-blue-700 text-[10px] font-bold px-2 py-0.5 rounded">
                  {(p.slug || p.name).toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-slate-500 mb-4">{p.description || 'Full platform capabilities for PG operations'}</p>
              <div className="text-2xl font-black text-slate-900 mb-4">
                {formatCurrency(Number(p.price_monthly))}
                <span className="text-xs font-normal text-slate-500"> / month</span>
              </div>

              <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                <div className="flex items-center space-x-2">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Up to {p.max_properties || p.property_limit || 1} Properties</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Up to {p.max_beds || p.bed_limit || 50} Managed Beds</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Wall QR Check-in System</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Check size={14} className="text-emerald-600 shrink-0" />
                  <span>Instant PWA Mobile App Support</span>
                </div>
              </div>
            </div>

            <button className="w-full mt-6 bg-slate-900 text-white rounded-xl py-2.5 text-xs font-semibold hover:bg-slate-800 transition shadow-xs">
              Configure Plan
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
