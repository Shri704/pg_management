import React, { useState } from 'react';
import {
  Users,
  Search,
  Phone,
  IndianRupee,
  CheckCircle2,
  Clock,
  Send,
  Building,
} from 'lucide-react';
import { formatCurrency } from '../../lib/utils';

interface Tenant {
  id: string;
  full_name: string;
  phone: string;
  room_number: string;
  bed: string;
  monthly_rent: number;
  rent_status: 'paid' | 'due' | 'overdue';
  last_payment_date: string;
}

export const OwnerTenantsPage: React.FC = () => {
  const [tenants, setTenants] = useState<Tenant[]>([
    {
      id: 't-1',
      full_name: 'Aarav Sharma',
      phone: '9123456789',
      room_number: '101',
      bed: 'Bed A',
      monthly_rent: 9500,
      rent_status: 'paid',
      last_payment_date: '02 Nov 2026',
    },
    {
      id: 't-2',
      full_name: 'Rohan Mehra',
      phone: '9876501234',
      room_number: '101',
      bed: 'Bed B',
      monthly_rent: 9500,
      rent_status: 'paid',
      last_payment_date: '04 Nov 2026',
    },
    {
      id: 't-3',
      full_name: 'Ananya Deshmukh',
      phone: '9822019283',
      room_number: '102',
      bed: 'Bed A',
      monthly_rent: 9500,
      rent_status: 'due',
      last_payment_date: '05 Oct 2026',
    },
    {
      id: 't-4',
      full_name: 'Karthik Raja',
      phone: '9444109876',
      room_number: '201',
      bed: 'Bed A',
      monthly_rent: 7500,
      rent_status: 'overdue',
      last_payment_date: '28 Sep 2026',
    },
  ]);

  const [searchTerm, setSearchTerm] = useState('');
  const [toast, setToast] = useState('');

  const handleMarkPaid = (id: string) => {
    setTenants((prev) =>
      prev.map((t) => (t.id === id ? { ...t, rent_status: 'paid', last_payment_date: 'Today' } : t))
    );
    setToast('Rent recorded as Paid!');
    setTimeout(() => setToast(''), 2500);
  };

  const filtered = tenants.filter(
    (t) =>
      t.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      t.phone.includes(searchTerm) ||
      t.room_number.includes(searchTerm)
  );

  return (
    <div className="space-y-6 max-w-6xl mx-auto">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-blue-600" />
            <span>Residents & Rent Collection</span>
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Track rent payments, pending dues, room allocations, and tenant contact info.
          </p>
        </div>
      </div>

      {toast && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-bold animate-in fade-in">
          ✓ {toast}
        </div>
      )}

      {/* Search Bar */}
      <div className="bg-white rounded-2xl p-4 border border-slate-200/80 shadow-xs flex items-center gap-3">
        <Search className="w-4 h-4 text-slate-400" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          placeholder="Search resident by name, 10-digit mobile, or room number..."
          className="w-full text-xs text-slate-800 placeholder-slate-400 focus:outline-none"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                <th className="p-4 pl-6">Resident</th>
                <th className="p-4">Contact</th>
                <th className="p-4">Room & Bed</th>
                <th className="p-4">Monthly Rent</th>
                <th className="p-4">Status</th>
                <th className="p-4 pr-6 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {filtered.map((t) => (
                <tr key={t.id} className="hover:bg-slate-50/80 transition">
                  <td className="p-4 pl-6 font-bold text-slate-900 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-blue-50 text-blue-700 font-extrabold flex items-center justify-center text-xs">
                      {t.full_name[0]}
                    </div>
                    <span>{t.full_name}</span>
                  </td>
                  <td className="p-4 text-slate-600 font-medium">
                    <span className="flex items-center gap-1">
                      <Phone size={12} className="text-slate-400" />
                      +91 {t.phone}
                    </span>
                  </td>
                  <td className="p-4 font-semibold text-slate-800">
                    Room {t.room_number} • {t.bed}
                  </td>
                  <td className="p-4 font-bold text-slate-900">
                    {formatCurrency(t.monthly_rent)}
                  </td>
                  <td className="p-4">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        t.rent_status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : t.rent_status === 'due'
                          ? 'bg-amber-50 text-amber-700 border border-amber-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {t.rent_status}
                    </span>
                  </td>
                  <td className="p-4 pr-6 text-right">
                    {t.rent_status !== 'paid' ? (
                      <button
                        onClick={() => handleMarkPaid(t.id)}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-xs"
                      >
                        Record Paid
                      </button>
                    ) : (
                      <span className="text-[11px] text-slate-400 font-medium">Paid ({t.last_payment_date})</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
