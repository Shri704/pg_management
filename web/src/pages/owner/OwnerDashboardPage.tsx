import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { pgDataService, RoomRecord, ResidentRecord } from '../../services/pgData.service';
import { formatCurrency } from '../../lib/utils';
import bannerLounge from '../../assets/banner-lounge.jpg';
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
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);

  useEffect(() => {
    setRooms(pgDataService.getRooms());
    setResidents(pgDataService.getResidents());
  }, []);

  const totalBeds = rooms.reduce((acc, r) => acc + r.total_beds, 0);
  const occupiedBeds = rooms.reduce((acc, r) => acc + r.occupied_beds, 0);
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const activeTenants = residents.length;
  const totalCollected = residents.reduce((acc, res) => acc + res.monthly_rent, 0);

  return (
    <div className="space-y-5 max-w-7xl mx-auto animate-fade-up">
      {/* Top Banner — Luxury Boutique Lounge Visual + Champagne Gold Overlay */}
      <div className="relative overflow-hidden border border-[#D1A450]/45 rounded-3xl p-5 md:p-7 text-[#FFF5E1] shadow-xl">
        <img
          src={bannerLounge}
          alt="Boutique PG Lounge"
          loading="eager"
          className="absolute inset-0 w-full h-full object-cover object-center scale-105 opacity-75 pointer-events-none select-none"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#2E1A05]/95 via-[#2E1A05]/80 to-[#5C3311]/55 pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div>
            <span className="inline-block text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#D1A450] mb-1">
              PG Command Center
            </span>
            <h1 className="text-xl md:text-2xl font-black tracking-tight text-[#FFF5E1]">
              {currentUser?.orgName || 'PG Mate Owner'}
            </h1>
            <p className="text-xs text-[#F2D7A4] mt-0.5">
              {currentUser?.full_name || 'Owner'} • {occupancyRate}% Occupied
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <Link
              to="/owner/qr-poster"
              className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs hover:brightness-105 transition shadow-md flex items-center gap-2"
            >
              <QrCode className="w-4 h-4" />
              <span>Generate Wall QR</span>
            </Link>
            <Link
              to="/owner/checkins"
              className="px-4 py-2.5 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-xs transition flex items-center gap-2"
            >
              <FileCheck2 className="w-4 h-4 text-[#D1A450]" />
              <span>Check-in Requests</span>
            </Link>
          </div>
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
            <span className="text-2xl font-black text-slate-900">{occupancyRate}%</span>
            <span className="text-[11px] text-slate-500 ml-1.5 font-medium">({occupiedBeds}/{totalBeds} beds)</span>
          </div>
          <div className="w-full bg-slate-100 rounded-full h-1.5 mt-3 overflow-hidden">
            <div className="bg-blue-600 h-1.5 rounded-full" style={{ width: `${occupancyRate}%` }} />
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Active Residents</span>
            <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
              <Users size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{activeTenants}</span>
            <span className="text-[11px] text-slate-500 ml-1.5 font-medium">registered</span>
          </div>
          <span className="text-[11px] text-indigo-600 font-semibold mt-1 block">● Enrolled in PG Registry</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Monthly Rent Value</span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <IndianRupee size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{formatCurrency(totalCollected)}</span>
          </div>
          <span className="text-[11px] text-emerald-600 font-semibold mt-1 block">● Active recurring rent</span>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-500">Available Beds</span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Bed size={18} />
            </div>
          </div>
          <div className="mt-2">
            <span className="text-2xl font-black text-slate-900">{availableBeds}</span>
            <span className="text-[11px] text-slate-500 ml-1.5 font-medium">ready for move-in</span>
          </div>
          <Link to="/owner/properties" className="text-[11px] text-blue-600 font-bold hover:underline mt-1 block">
            Manage rooms & beds →
          </Link>
        </div>
      </div>

      {/* Action Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Real Dynamic Check-ins from Wall QR */}
        <div className="lg:col-span-2 bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                Wall QR Check-in Submissions
              </h2>
              <p className="text-xs text-slate-500">Residents who scanned your PG wall poster</p>
            </div>
            <Link
              to="/owner/checkins"
              className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1"
            >
              <span>View All</span>
              <ArrowRight size={14} />
            </Link>
          </div>

          <div className="p-10 text-center text-xs text-slate-400 space-y-2 border border-dashed border-slate-200 rounded-2xl">
            <QrCode size={32} className="mx-auto text-blue-600/70" />
            <p className="font-bold text-slate-700">Ready for Live Resident QR Check-ins</p>
            <p className="text-[11px] text-slate-400 max-w-sm mx-auto">
              Print your Wall QR Poster and place it at your PG entrance. Scanned admissions will appear here in real-time.
            </p>
            <Link
              to="/owner/qr-poster"
              className="inline-block mt-2 px-3.5 py-1.5 rounded-xl bg-blue-50 text-blue-700 font-bold text-xs hover:bg-blue-100 transition"
            >
              Print Wall QR Poster →
            </Link>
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
                <div className="text-[11px] text-blue-700">Display at reception for fast resident check-in</div>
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
