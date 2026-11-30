import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { formatCurrency } from '../../lib/utils';
import {
  Building2,
  Users,
  Bed,
  IndianRupee,
  QrCode,
  FileCheck2,
  PlusCircle,
  ArrowRight,
  TrendingUp,
  AlertCircle,
  Sparkles,
  Phone,
  ShieldCheck,
} from 'lucide-react';

export const OwnerDashboardPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [metrics, setMetrics] = useState({
    totalBeds: 48,
    occupiedBeds: 42,
    availableBeds: 6,
    occupancyRate: 88,
    pendingCheckins: 3,
    activeTenants: 42,
    totalCollected: 245000,
    pendingDues: 18000,
  });

  const recentCheckins = [
    {
      id: 'chk-1',
      full_name: 'Rahul Varma',
      phone: '9845112345',
      college_or_company: 'Infosys Developer',
      stay_duration_months: 6,
      created_at: '10 mins ago',
      status: 'pending',
    },
    {
      id: 'chk-2',
      full_name: 'Sneha Patel',
      phone: '9731223456',
      college_or_company: 'PES University Student',
      stay_duration_months: 11,
      created_at: '2 hours ago',
      status: 'pending',
    },
    {
      id: 'chk-3',
      full_name: 'Vikram Sethi',
      phone: '9900334455',
      college_or_company: 'Wipro Consultant',
      stay_duration_months: 3,
      created_at: 'Yesterday',
      status: 'pending',
    },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-800 rounded-3xl p-6 md:p-8 text-white shadow-xl flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 bg-white/20 backdrop-blur-md px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart PG Management Suite</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-black tracking-tight">
            Welcome back, {currentUser?.full_name || 'Owner'}!
          </h1>
          <p className="text-xs md:text-sm text-blue-100 mt-1">
            Managing <span className="font-bold text-white">{currentUser?.orgName || 'Your PG'}</span> • {metrics.occupancyRate}% Beds Occupied
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/owner/qr-poster"
            className="px-4 py-2.5 rounded-xl bg-white text-blue-700 font-bold text-xs hover:bg-blue-50 transition shadow-md flex items-center gap-2"
          >
            <QrCode className="w-4 h-4" />
            <span>Generate Wall QR</span>
          </Link>
          <Link
            to="/owner/checkins"
            className="px-4 py-2.5 rounded-xl bg-blue-500/30 hover:bg-blue-500/40 border border-white/20 text-white font-bold text-xs transition flex items-center gap-2"
          >
            <FileCheck2 className="w-4 h-4" />
            <span>Check-in Requests ({metrics.pendingCheckins})</span>
          </Link>
        </div>
      </div>

      {/* Primary Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Occupancy Rate</span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <TrendingUp size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{metrics.occupancyRate}%</span>
            <span className="text-[11px] text-slate-500 ml-1.5 font-medium">({metrics.occupiedBeds}/{metrics.totalBeds} beds)</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${metrics.occupancyRate}%` }} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Rent Collected (Nov)</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{formatCurrency(metrics.totalCollected)}</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">● 94% on-time payments</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Pending Dues</span>
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <AlertCircle size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{formatCurrency(metrics.pendingDues)}</span>
          </div>
          <span className="text-[11px] text-rose-600 font-semibold mt-1 block">3 tenants overdue</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Available Beds</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bed size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{metrics.availableBeds}</span>
            <span className="text-[11px] text-slate-500 ml-1.5 font-medium">ready for move-in</span>
          </div>
          <Link to="/owner/properties" className="text-[11px] text-blue-600 font-bold hover:underline mt-1 block">
            View room allocations →
          </Link>
        </div>
      </div>

      {/* Action Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Pending Student Check-ins from Wall QR */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Wall QR Check-in Submissions
              </h2>
              <p className="text-xs text-slate-500">Students who scanned your PG wall poster</p>
            </div>
            <Link
              to="/owner/checkins"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="divide-y divide-slate-100">
            {recentCheckins.map((chk) => (
              <div key={chk.id} className="py-3.5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-slate-100 text-slate-700 font-extrabold text-xs flex items-center justify-center">
                    {chk.full_name[0]}
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-slate-900">{chk.full_name}</h3>
                    <p className="text-[11px] text-slate-500">
                      {chk.college_or_company} • +91 {chk.phone}
                    </p>
                    <span className="text-[10px] text-blue-600 font-semibold">{chk.created_at}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <Link
                    to="/owner/checkins"
                    className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
                  >
                    Review & Admit
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Quick Operations Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-slate-900">Quick Operations</h2>

          <div className="space-y-2.5">
            <Link
              to="/owner/qr-poster"
              className="w-full p-3.5 rounded-2xl bg-blue-50 border border-blue-100 flex items-center gap-3 hover:bg-blue-100/70 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center shrink-0">
                <QrCode size={20} />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-blue-950">Print Wall QR Poster</div>
                <div className="text-[11px] text-blue-700">Display at reception for fast student check-in</div>
              </div>
            </Link>

            <Link
              to="/owner/properties"
              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center gap-3 hover:bg-slate-100 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-slate-800 text-white flex items-center justify-center shrink-0">
                <Building2 size={20} />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-900">Manage Rooms & Beds</div>
                <div className="text-[11px] text-slate-500">Configure sharing, pricing & amenities</div>
              </div>
            </Link>

            <Link
              to="/owner/police-verification"
              className="w-full p-3.5 rounded-2xl bg-rose-50 border border-rose-100 flex items-center gap-3 hover:bg-rose-100/70 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-rose-600 text-white flex items-center justify-center shrink-0">
                <ShieldCheck size={20} />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-900">Police Enquiry Reports</div>
                <div className="text-[11px] text-slate-500">Print Form C & Station Resident Registers</div>
              </div>
            </Link>

            <Link
              to="/owner/tenants"
              className="w-full p-3.5 rounded-2xl bg-slate-50 border border-slate-200/60 flex items-center gap-3 hover:bg-slate-100 transition"
            >
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Users size={20} />
              </div>
              <div className="text-left">
                <div className="text-xs font-bold text-slate-900">Tenants & Monthly Rent</div>
                <div className="text-[11px] text-slate-500">Send WhatsApp reminders & record rent</div>
              </div>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
