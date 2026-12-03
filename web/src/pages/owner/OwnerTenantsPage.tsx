import React, { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import {
  pgDataService,
  ResidentRecord,
  PaymentRequestRecord,
} from '../../services/pgData.service';
import { useAppDialog } from '../../components/AppDialog';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import {
  Users,
  Search,
  Phone,
  IndianRupee,
  CheckCircle2,
  Clock,
  Send,
  ShieldCheck,
  FileText,
  Trash2,
  Calendar,
  DoorOpen,
  X,
  ArrowUpDown,
  BellRing,
} from 'lucide-react';

export const OwnerTenantsPage: React.FC = () => {
  const { showConfirm } = useAppDialog();
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [requests, setRequests] = useState<PaymentRequestRecord[]>([]);

  // Search & Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [roomSearch, setRoomSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unpaid' | 'paid'>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'room'>('newest');
  const [joinMonthFilter, setJoinMonthFilter] = useState(''); // YYYY-MM

  const [toast, setToast] = useState('');

  // Send Payment Request Modal
  const [payModalResident, setPayModalResident] = useState<ResidentRecord | null>(null);
  const [reqAmount, setReqAmount] = useState('');
  const [reqMonth, setReqMonth] = useState('');
  const [reqDueDate, setReqDueDate] = useState('');
  const [reqNote, setReqNote] = useState('');

  // Resident Uploaded Aadhaar / Document Viewer Modal
  const [aadhaarByPhone, setAadhaarByPhone] = useState<Record<string, any>>({});
  const [kycResident, setKycResident] = useState<ResidentRecord | null>(null);

  const loadData = () => {
    setResidents(pgDataService.getResidents());
    setRequests(pgDataService.getPaymentRequests());
  };

  useEffect(() => {
    loadData();
    apiRequest<{ records: any[] }>('/aadhaar/records')
      .then((resp) => {
        if (resp?.records) {
          const map: Record<string, any> = {};
          for (const rec of resp.records) {
            if (rec.phone) map[rec.phone] = rec;
          }
          setAadhaarByPhone(map);
        }
      })
      .catch(() => {});
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const openPayRequestModal = (res: ResidentRecord) => {
    const info = pgDataService.getNextRentInfo(res);
    setPayModalResident(res);
    setReqAmount(String(res.monthly_rent || 0));
    setReqMonth(info.currentMonthLabel);
    setReqDueDate(info.nextDueDate);
    setReqNote(`Monthly PG rent for Room ${res.room_number} (${res.bed_label})`);
  };

  const handleSendPayRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payModalResident) return;
    pgDataService.sendPaymentRequest({
      residentId: payModalResident.id,
      amount: Number(reqAmount || payModalResident.monthly_rent),
      billingMonth: reqMonth.trim() || pgDataService.getCurrentMonthLabel(),
      dueDate: reqDueDate.trim(),
      note: reqNote.trim(),
    });
    const name = payModalResident.full_name;
    const amt = Number(reqAmount || payModalResident.monthly_rent);
    setPayModalResident(null);
    loadData();
    showToast(`Payment request of ${formatCurrency(amt)} sent to ${name}!`);
  };

  const handleTogglePaid = (res: ResidentRecord) => {
    const currentlyPaid = pgDataService.isPaidForCurrentMonth(res);
    pgDataService.toggleCurrentMonthPaid(res.id, !currentlyPaid);
    loadData();
    showToast(
      !currentlyPaid
        ? `Marked ${res.full_name} as Paid for ${pgDataService.getCurrentMonthLabel()}!`
        : `Marked ${res.full_name} as Unpaid for ${pgDataService.getCurrentMonthLabel()}.`
    );
  };

  const handleDeleteResident = async (id: string, name: string) => {
    const ok = await showConfirm({
      title: `Vacate ${name}?`,
      message: `Remove "${name}" and free up their allotted bed?`,
      confirmText: 'Vacate & Remove',
      variant: 'danger',
    });
    if (!ok) return;
    pgDataService.deleteResident(id);
    loadData();
    showToast(`Resident "${name}" vacated & removed. Bed is now available!`);
  };

  // Room-specific quick lookup results
  const roomMatches = useMemo(() => {
    const q = roomSearch.trim().toLowerCase();
    if (!q) return [];
    return residents.filter((r) => r.room_number.toLowerCase().includes(q));
  }, [residents, roomSearch]);

  // Stats
  const paidCount = residents.filter((r) => pgDataService.isPaidForCurrentMonth(r)).length;
  const unpaidCount = residents.length - paidCount;
  const totalMonthlyRent = residents.reduce((sum, r) => sum + Number(r.monthly_rent || 0), 0);

  // Filtered & Date-Wise Sorted list
  const filtered = useMemo(() => {
    const list = residents.filter((t) => {
      const q = searchTerm.trim().toLowerCase();
      const matchesGeneral =
        !q ||
        t.full_name.toLowerCase().includes(q) ||
        t.phone.includes(q) ||
        t.room_number.toLowerCase().includes(q) ||
        t.college_or_company.toLowerCase().includes(q);

      const rq = roomSearch.trim().toLowerCase();
      const matchesRoom = !rq || t.room_number.toLowerCase().includes(rq);

      const isPaid = pgDataService.isPaidForCurrentMonth(t);
      const matchesStatus =
        statusFilter === 'all' ||
        (statusFilter === 'paid' && isPaid) ||
        (statusFilter === 'unpaid' && !isPaid);

      let matchesMonth = true;
      if (joinMonthFilter) {
        const d = pgDataService.getJoinDateObj(t);
        const ym = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
        matchesMonth = ym === joinMonthFilter;
      }

      return matchesGeneral && matchesRoom && matchesStatus && matchesMonth;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'room') {
        return a.room_number.localeCompare(b.room_number, undefined, { numeric: true });
      }
      const da = pgDataService.getJoinDateObj(a).getTime();
      const db = pgDataService.getJoinDateObj(b).getTime();
      return sortBy === 'newest' ? db - da : da - db;
    });
  }, [residents, searchTerm, roomSearch, statusFilter, sortBy, joinMonthFilter]);

  const hasPendingRequest = (residentId: string) =>
    requests.some((r) => r.resident_id === residentId && r.status === 'pending');

  return (
    <div className="space-y-5 max-w-7xl mx-auto animate-fade-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl md:text-2xl font-black text-[#FFF5E1] tracking-tight flex items-center gap-2">
            <Users className="w-6 h-6 text-[#D1A450]" />
            <span>Residents &amp; Rent Tracker</span>
          </h1>
          <p className="text-xs text-[#F2D7A4] mt-0.5">
            Date-wise joining ledger, room lookup, monthly rent status &amp; payment requests
          </p>
        </div>

        <Link
          to="/owner/police-verification"
          className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs transition flex items-center gap-1.5 shadow-md"
        >
          <ShieldCheck size={15} />
          <span>Police Reports</span>
        </Link>
      </div>

      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold animate-scale-in flex items-center gap-2">
          <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Rent & Joining Summary KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="gform-card p-4">
          <p className="text-[11px] font-bold uppercase text-[#D1A450]">Total Residents</p>
          <p className="text-2xl font-black text-[#FFF5E1] mt-1">{residents.length}</p>
        </div>
        <div className="gform-card p-4">
          <p className="text-[11px] font-bold uppercase text-emerald-300">
            Paid ({pgDataService.getCurrentMonthLabel()})
          </p>
          <p className="text-2xl font-black text-emerald-300 mt-1">{paidCount}</p>
        </div>
        <div className="gform-card p-4">
          <p className="text-[11px] font-bold uppercase text-amber-300">Unpaid This Month</p>
          <p className="text-2xl font-black text-amber-300 mt-1">{unpaidCount}</p>
        </div>
        <div className="gform-card p-4">
          <p className="text-[11px] font-bold uppercase text-[#D1A450]">Monthly Rent Pool</p>
          <p className="text-2xl font-black text-[#FFF5E1] mt-1">{formatCurrency(totalMonthlyRent)}</p>
        </div>
      </div>

      {/* Room Number Lookup + Search + Date-Wise Controls */}
      <div className="gform-card p-4 space-y-3">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          {/* Dedicated Room Number Finder */}
          <div className="md:col-span-4 flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#D1A450]/45 px-3">
            <DoorOpen className="w-4 h-4 text-[#D1A450] shrink-0 mr-2" />
            <input
              type="text"
              value={roomSearch}
              onChange={(e) => setRoomSearch(e.target.value)}
              placeholder="Find who is in Room No (e.g. 101)..."
              className="bg-transparent w-full py-2.5 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/50 focus:outline-none"
            />
            {roomSearch && (
              <button
                onClick={() => setRoomSearch('')}
                className="text-[#F2D7A4] hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* General Resident Search */}
          <div className="md:col-span-4 flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 px-3">
            <Search className="w-4 h-4 text-[#D1A450] shrink-0 mr-2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search name, phone, or workplace..."
              className="bg-transparent w-full py-2.5 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/50 focus:outline-none"
            />
          </div>

          {/* Joined Month Filter */}
          <div className="md:col-span-2 flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 px-2.5">
            <Calendar className="w-3.5 h-3.5 text-[#D1A450] shrink-0 mr-1.5" />
            <input
              type="month"
              value={joinMonthFilter}
              onChange={(e) => setJoinMonthFilter(e.target.value)}
              title="Filter by Joining Month"
              className="bg-transparent w-full py-2 text-[11px] text-[#FFF5E1] focus:outline-none"
            />
          </div>

          {/* Date-Wise Sort */}
          <div className="md:col-span-2 flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 px-2.5">
            <ArrowUpDown className="w-3.5 h-3.5 text-[#D1A450] shrink-0 mr-1.5" />
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent w-full py-2 text-[11px] font-bold text-[#FFF5E1] focus:outline-none"
            >
              <option value="newest">Newest Joined</option>
              <option value="oldest">Oldest Joined</option>
              <option value="room">Room Number</option>
            </select>
          </div>
        </div>

        {/* Paid / Unpaid Filter Pills */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: `All (${residents.length})` },
              { id: 'unpaid', label: `Unpaid (${unpaidCount})` },
              { id: 'paid', label: `Paid (${paidCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition border ${
                  statusFilter === tab.id
                    ? 'bg-gradient-to-r from-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent'
                    : 'bg-[#2E1A05]/70 text-[#F2D7A4] border-[#A66B2E]/40 hover:border-[#D1A450]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {joinMonthFilter && (
            <button
              onClick={() => setJoinMonthFilter('')}
              className="text-[11px] font-bold text-[#D1A450] hover:text-[#FFF5E1] underline"
            >
              Clear Month Filter
            </button>
          )}
        </div>

        {/* Instant Room Occupancy Spotlight when searching a Room Number */}
        {roomSearch.trim() !== '' && (
          <div className="mt-2 p-3.5 rounded-2xl bg-[#2E1A05]/85 border border-[#D1A450]/50 space-y-2 animate-scale-in">
            <div className="flex items-center justify-between">
              <p className="text-xs font-black text-[#FFF5E1] flex items-center gap-1.5">
                <DoorOpen className="w-4 h-4 text-[#D1A450]" />
                <span>
                  Room &ldquo;{roomSearch.trim()}&rdquo; Occupants ({roomMatches.length})
                </span>
              </p>
            </div>
            {roomMatches.length === 0 ? (
              <p className="text-xs text-[#F2D7A4]">
                No residents currently allotted to Room {roomSearch.trim()}.
              </p>
            ) : (
              <div className="flex flex-wrap gap-2">
                {roomMatches.map((r) => {
                  const paid = pgDataService.isPaidForCurrentMonth(r);
                  return (
                    <div
                      key={r.id}
                      className="px-3 py-2 rounded-xl bg-[#5C3311]/75 border border-[#A66B2E]/50 text-xs flex items-center gap-2"
                    >
                      <span className="font-black text-[#FFF5E1]">{r.full_name}</span>
                      <span className="text-[#D1A450] font-bold">
                        (Room {r.room_number} • {r.bed_label})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                          paid ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {paid ? 'Paid' : 'Unpaid'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Mobile Card View (< md) & Desktop Table View (>= md) */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-xs overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center space-y-2">
            <Users className="w-8 h-8 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No residents found</p>
            <p className="text-xs text-slate-400">
              Allot a bed from Rooms &amp; Beds or approve a QR check-in to see residents here.
            </p>
          </div>
        ) : (
          <>
            {/* Mobile Cards (< md) */}
            <div className="md:hidden divide-y divide-slate-100">
              {filtered.map((t) => {
                const rentInfo = pgDataService.getNextRentInfo(t);
                const pendingReq = hasPendingRequest(t.id);
                return (
                  <div key={t.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black flex items-center justify-center text-xs shrink-0">
                          {t.full_name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-extrabold text-slate-900 truncate">{t.full_name}</p>
                          <p className="text-xs text-slate-500 font-mono">+91 {t.phone}</p>
                        </div>
                      </div>
                      <button
                        onClick={() => handleTogglePaid(t)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border transition ${
                          rentInfo.isPaidThisMonth
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}
                      >
                        {rentInfo.isPaidThisMonth ? '● Paid This Month' : '● Unpaid'}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs bg-slate-50 rounded-2xl p-3">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Room &amp; Bed</span>
                        <span className="font-extrabold text-slate-900">Room {t.room_number}</span>{' '}
                        <span className="text-blue-600 font-bold">({t.bed_label})</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Joined Date</span>
                        <span className="font-extrabold text-slate-900">{t.checkin_date}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Next Pay Date</span>
                        <span className="font-extrabold text-slate-900">{rentInfo.nextDueDate}</span>
                      </div>
                      <div>
                        <span className="text-[10px] font-bold uppercase text-slate-400 block">Next Pay Amount</span>
                        <span className="font-extrabold text-slate-900">
                          {formatCurrency(rentInfo.nextDueAmount)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openPayRequestModal(t)}
                        className="flex-1 py-2 px-3 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs transition flex items-center justify-center gap-1.5 shadow-sm"
                      >
                        <Send size={13} />
                        <span>{pendingReq ? 'Remind Pay' : 'Send Pay Request'}</span>
                      </button>
                      <button
                        onClick={() => setKycResident(t)}
                        className="py-2 px-3 rounded-xl bg-[#2E1A05]/85 text-[#F2D7A4] border border-[#D1A450]/45 font-bold text-xs transition inline-flex items-center gap-1"
                        title="View Uploaded ID & Aadhaar"
                      >
                        <FileText size={13} className="text-[#D1A450]" />
                        <span>ID Doc</span>
                      </button>
                      <button
                        onClick={() => handleTogglePaid(t)}
                        className="py-2 px-3 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs transition"
                      >
                        {rentInfo.isPaidThisMonth ? 'Unmark' : 'Mark Paid'}
                      </button>
                      <button
                        onClick={() => handleDeleteResident(t.id, t.full_name)}
                        className="py-2 px-2.5 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-xs transition"
                        title="Vacate Resident"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Desktop Table (>= md) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/50 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                    <th className="p-4 pl-6">Resident</th>
                    <th className="p-4">Room &amp; Bed</th>
                    <th className="p-4">Joined Date</th>
                    <th className="p-4">This Month Status</th>
                    <th className="p-4">Next Month Pay</th>
                    <th className="p-4 pr-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {filtered.map((t) => {
                    const rentInfo = pgDataService.getNextRentInfo(t);
                    const pendingReq = hasPendingRequest(t.id);
                    return (
                      <tr key={t.id} className="hover:bg-slate-50/80 transition">
                        <td className="p-4 pl-6">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black flex items-center justify-center text-xs shrink-0">
                              {t.full_name[0]}
                            </div>
                            <div>
                              <span className="block font-extrabold text-slate-900">{t.full_name}</span>
                              <span className="flex items-center gap-1 font-mono text-[11px] text-slate-500">
                                <Phone size={11} /> +91 {t.phone}
                              </span>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="font-extrabold text-slate-900">Room {t.room_number}</div>
                          <div className="text-[11px] text-blue-600 font-bold">{t.bed_label}</div>
                        </td>
                        <td className="p-4">
                          <div className="font-bold text-slate-900">{t.checkin_date}</div>
                          <div className="text-[10px] text-slate-500">Cycle Day {rentInfo.billingCycleDay}</div>
                        </td>
                        <td className="p-4">
                          <button
                            onClick={() => handleTogglePaid(t)}
                            title="Click to toggle Paid / Unpaid"
                            className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase border transition ${
                              rentInfo.isPaidThisMonth
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-rose-50 text-rose-700 border-rose-200'
                            }`}
                          >
                            {rentInfo.isPaidThisMonth ? '● Paid' : '● Unpaid'}
                          </button>
                          {pendingReq && (
                            <span className="block text-[10px] text-[#D1A450] font-bold mt-1">
                              <BellRing className="w-3 h-3 inline mr-1" />
                              Request Sent
                            </span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="font-black text-slate-900">
                            {formatCurrency(rentInfo.nextDueAmount)}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1">
                            <Clock size={11} /> Due {rentInfo.nextDueDate}
                          </div>
                        </td>
                        <td className="p-4 pr-6 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => openPayRequestModal(t)}
                              className="px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-[11px] transition inline-flex items-center gap-1 shadow-xs"
                            >
                              <Send size={12} />
                              <span>Pay Request</span>
                            </button>
                            <button
                              onClick={() => setKycResident(t)}
                              className="px-2.5 py-1.5 rounded-xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-[11px] transition inline-flex items-center gap-1"
                            >
                              <FileText size={12} className="text-[#D1A450]" />
                              <span>View ID</span>
                            </button>
                            <button
                              onClick={() => handleDeleteResident(t.id, t.full_name)}
                              className="p-1.5 rounded-xl text-rose-600 hover:bg-rose-50 transition"
                              title="Vacate / Delete Resident"
                            >
                              <Trash2 size={15} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>

      {/* Send Payment Request Modal (Portaled to document.body) */}
      {payModalResident &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#FFF5E1] flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-[#D1A450]" />
                    <span>Send Payment Request</span>
                  </h3>
                  <p className="text-xs text-[#F2D7A4] mt-0.5">
                    To {payModalResident.full_name} (Room {payModalResident.room_number})
                  </p>
                </div>
                <button
                  onClick={() => setPayModalResident(null)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSendPayRequest} className="space-y-3.5">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Amount (₹)</label>
                    <input
                      type="number"
                      required
                      min={1}
                      value={reqAmount}
                      onChange={(e) => setReqAmount(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs font-bold text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Billing Month</label>
                    <input
                      type="text"
                      required
                      value={reqMonth}
                      onChange={(e) => setReqMonth(e.target.value)}
                      placeholder="e.g. Dec 2026"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Due Date</label>
                  <input
                    type="text"
                    required
                    value={reqDueDate}
                    onChange={(e) => setReqDueDate(e.target.value)}
                    placeholder="e.g. 05 Dec 2026"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Message / Note</label>
                  <textarea
                    rows={2}
                    value={reqNote}
                    onChange={(e) => setReqNote(e.target.value)}
                    placeholder="e.g. Please pay monthly PG rent via UPI before due date."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] focus:outline-none focus:border-[#D1A450]"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setPayModalResident(null)}
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg flex items-center justify-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Send Request</span>
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Resident Uploaded Document & Aadhaar KYC Viewer Modal */}
      {kycResident &&
        createPortal(
          (() => {
            const clean = (kycResident.phone || '').replace(/\D/g, '').slice(-10);
            const remoteRec = clean ? aadhaarByPhone[clean] : undefined;
            const firstDoc = kycResident.documents?.[0];
            const docUrl: string | undefined = remoteRec?.document_url || firstDoc?.data_url;
            const v = remoteRec?.verification;
            const isPdf =
              remoteRec?.file_type === 'PDF' ||
              Boolean(docUrl && (docUrl.startsWith('data:application/pdf') || /\.pdf(\?|$)/i.test(docUrl)));
            return (
              <div
                className="fixed inset-0 z-[9995] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm"
                onClick={() => setKycResident(null)}
              >
                <div
                  className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/55 rounded-3xl p-5 max-w-xl w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 text-[#FFF5E1]"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-base font-black">{kycResident.full_name} — Uploaded ID</h3>
                      <p className="text-[11px] text-[#F2D7A4]">
                        {kycResident.id_proof_type}: {v?.details?.maskedAadhaar || kycResident.id_proof_number || 'Provided'}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setKycResident(null)}
                      className="p-1.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/50 text-[#F2D7A4]"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  {v && (
                    <div className="p-3 rounded-2xl bg-[#2E1A05]/85 border border-[#D1A450]/40 text-xs space-y-1.5">
                      <span
                        className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase ${
                          v.verified ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-[#F2D7A4]'
                        }`}
                      >
                        {v.verified ? '✓ UIDAI Verified' : v.status}
                      </span>
                      <p className="text-[11px] text-[#F2D7A4]">{v.message}</p>
                    </div>
                  )}

                  {docUrl ? (
                    <div className="space-y-2">
                      <div className="rounded-2xl overflow-hidden bg-black/40 border border-[#A66B2E]/40 p-2 flex justify-center">
                        {isPdf ? (
                          <iframe src={docUrl} title="Uploaded Aadhaar PDF" className="w-full h-[55dvh] rounded-xl bg-white" />
                        ) : (
                          <img src={docUrl} alt="Uploaded ID" className="max-h-[55dvh] object-contain rounded-xl" />
                        )}
                      </div>
                      <a
                        href={docUrl}
                        download={remoteRec?.file_name || `${kycResident.full_name}-id`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center justify-center"
                      >
                        Download / Open Full Document
                      </a>
                    </div>
                  ) : (
                    <p className="text-xs text-[#F2D7A4]/85 bg-[#2E1A05]/70 p-4 rounded-2xl border border-[#A66B2E]/35">
                      No uploaded ID file image/PDF attached yet for this resident.
                    </p>
                  )}
                </div>
              </div>
            );
          })(),
          document.body
        )}
    </div>
  );
};
