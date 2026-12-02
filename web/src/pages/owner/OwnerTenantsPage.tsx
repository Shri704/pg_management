import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { pgDataService, ResidentRecord } from '../../services/pgData.service';
import { formatCurrency } from '../../lib/utils';
import {
  Users,
  Search,
  Phone,
  IndianRupee,
  CheckCircle2,
  Clock,
  Send,
  Building,
  ShieldCheck,
  FileText,
  Printer,
  UserCheck,
  Trash2,
} from 'lucide-react';

export const OwnerTenantsPage: React.FC = () => {
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState('');

  useEffect(() => {
    setResidents(pgDataService.getResidents());
  }, []);

  const handleMarkPoliceStatus = (id: string, status: 'Verified' | 'Submitted to Station') => {
    pgDataService.updatePoliceVerificationStatus(id, status);
    setResidents(pgDataService.getResidents());
    setToast(`Updated police status for resident!`);
    setTimeout(() => setToast(''), 3000);
  };

  const handleDeleteResident = (id: string, name: string) => {
    if (!confirm(`Are you sure you want to vacate and remove resident "${name}"? This will free up their allotted bed.`)) return;
    pgDataService.deleteResident(id);
    setResidents(pgDataService.getResidents());
    setToast(`Resident "${name}" vacated & removed. Bed is now available!`);
    setTimeout(() => setToast(''), 3500);
  };

  const filtered = residents.filter(
    (t) =>
      t.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.phone.includes(searchTerm) ||
      t.room_number.includes(searchTerm) ||
      t.college_or_company.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>Residents, Beds & Police Status</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track admitted residents, allotted rooms, beds, rent, and legal police verification status.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            to="/owner/police-verification"
            className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-2 shadow-md shadow-blue-500/20"
          >
            <ShieldCheck size={16} />
            <span>Generate Police Enquiry Reports</span>
          </Link>
        </div>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold animate-in fade-in flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-600" />
          <span>{toast}</span>
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search resident by name, mobile, room number, or workplace..."
          className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Mobile Card View (< md) & Desktop Table View (>= md) */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No residents found</p>
            <p className="text-xs text-slate-400">
              Allot a bed from Rooms &amp; Beds or approve a QR check-in to add residents here.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((t) => (
                <div key={t.id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-xs shrink-0">
                        {t.full_name[0]}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-extrabold text-slate-900 truncate">{t.full_name}</p>
                        <p className="text-xs text-slate-500 font-mono">+91 {t.phone}</p>
                      </div>
                    </div>
                    <span
                      className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                        t.police_verification_status === 'Verified'
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                          : t.police_verification_status === 'Submitted to Station'
                          ? 'bg-blue-50 text-blue-800 border-blue-300'
                          : 'bg-amber-50 text-amber-800 border-amber-300'
                      }`}
                    >
                      {t.police_verification_status}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-2xl p-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Room &amp; Bed</span>
                      <span className="font-extrabold text-slate-900">Room {t.room_number}</span>{' '}
                      <span className="text-blue-600 font-bold">({t.bed_label})</span>
                    </div>
                    <div>
                      <span className="text-[10px] font-bold uppercase text-slate-400 block">Monthly Rent</span>
                      <span className="font-extrabold text-slate-900">{formatCurrency(t.monthly_rent)}</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      to="/owner/police-verification"
                      className="flex-1 py-2 px-3 rounded-xl border border-slate-200 text-blue-600 hover:bg-blue-50 font-bold text-xs transition flex items-center justify-center gap-1.5"
                    >
                      <FileText size={14} />
                      <span>Police Form C</span>
                    </Link>
                    <button
                      onClick={() => handleDeleteResident(t.id, t.full_name)}
                      className="py-2 px-3 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-bold text-xs flex items-center justify-center gap-1.5 transition"
                      title="Vacate / Delete Resident"
                    >
                      <Trash2 size={14} />
                      <span>Vacate</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">Resident Details</th>
                    <th className="p-4">Contact &amp; Emergency</th>
                    <th className="p-4">Allotted Room &amp; Bed</th>
                    <th className="p-4">Govt ID &amp; Organization</th>
                    <th className="p-4">Rent / Mo</th>
                    <th className="p-4">Police Status</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50/80 transition">
                      <td className="p-4 pl-6 font-bold text-slate-900 flex items-center gap-3">
                        <div className="w-9 h-9 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 text-white font-black flex items-center justify-center text-xs shadow-xs shrink-0">
                          {t.full_name[0]}
                        </div>
                        <div>
                          <span className="block font-extrabold text-slate-900">{t.full_name}</span>
                          <span className="text-[11px] text-slate-400 font-medium">{t.gender} • {t.dob_or_age}</span>
                        </div>
                      </td>
                      <td className="p-4 text-slate-600 font-medium">
                        <span className="flex items-center gap-1 font-mono text-slate-800 font-semibold">
                          <Phone size={12} className="text-slate-400" />
                          +91 {t.phone}
                        </span>
                        <span className="text-[10px] text-slate-400 block mt-0.5">
                          Guardian: {t.emergency_contact_name}
                        </span>
                      </td>
                      <td className="p-4 font-semibold text-slate-800">
                        <div className="font-extrabold text-slate-900">Room {t.room_number}</div>
                        <div className="text-[11px] text-blue-600 font-bold">{t.bed_label}</div>
                      </td>
                      <td className="p-4 text-slate-600">
                        <span className="font-mono font-semibold text-slate-900 block text-[11px]">
                          {t.id_proof_type}: {t.id_proof_number}
                        </span>
                        <span className="text-[11px] text-slate-500 truncate block max-w-xs">
                          {t.college_or_company}
                        </span>
                      </td>
                      <td className="p-4 font-bold text-slate-900">
                        {formatCurrency(t.monthly_rent)}
                      </td>
                      <td className="p-4">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase border ${
                            t.police_verification_status === 'Verified'
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-300'
                              : t.police_verification_status === 'Submitted to Station'
                              ? 'bg-blue-50 text-blue-800 border-blue-300'
                              : 'bg-amber-50 text-amber-800 border-amber-300'
                          }`}
                        >
                          {t.police_verification_status}
                        </span>
                      </td>
                      <td className="p-4 pr-6 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to="/owner/police-verification"
                            className="px-3 py-1.5 rounded-xl border border-slate-200 text-blue-600 hover:bg-blue-50 font-bold text-[11px] transition inline-flex items-center gap-1"
                          >
                            <FileText size={13} />
                            <span>Form C</span>
                          </Link>
                          <button
                            onClick={() => handleDeleteResident(t.id, t.full_name)}
                            className="p-1.5 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition border border-transparent hover:border-rose-200"
                            title="Vacate / Delete Resident"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
