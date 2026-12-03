import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import {
  pgDataService,
  RoomRecord,
  ResidentRecord,
  ComplaintRecord,
  NotificationType,
} from '../../services/pgData.service';
import { ownerOpsService } from '../../services/ownerOps.service';
import { apiRequest } from '../../lib/api';
import {
  enablePushNotifications,
  getNotificationPermission,
  sendLocalPushNotification,
} from '../../lib/firebaseNotifications';
import { formatCurrency } from '../../lib/utils';
import bannerLounge from '../../assets/banner-lounge.jpg';
import {
  Building2,
  Users,
  Bed,
  IndianRupee,
  QrCode,
  FileCheck2,
  ArrowRight,
  TrendingUp,
  ShieldCheck,
  Megaphone,
  Wrench,
  Send,
  CheckCircle2,
  BellRing,
} from 'lucide-react';

export const OwnerDashboardPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [rooms, setRooms] = useState<RoomRecord[]>([]);
  const [residents, setResidents] = useState<ResidentRecord[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [pendingCheckins, setPendingCheckins] = useState<any[]>([]);
  const [livePayments, setLivePayments] = useState<any[]>([]);
  const [verifiedPaymentsTotal, setVerifiedPaymentsTotal] = useState<number>(0);
  const [pushPerm, setPushPerm] = useState<string>(getNotificationPermission());

  // Post Announcement form
  const [noticeType, setNoticeType] = useState<NotificationType>('notice');
  const [noticeTitle, setNoticeTitle] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  const loadData = () => {
    setRooms(pgDataService.getRooms());
    setResidents(pgDataService.getResidents());
    setComplaints(pgDataService.getComplaints());
  };

  useEffect(() => {
    loadData();

    // Poll live check-ins and notify PG owner immediately when any new check-in arrives
    const SEEN_KEY = 'pg_owner_seen_checkin_ids_v1';
    const checkForNewCheckins = async () => {
      try {
        const list = await apiRequest<any[]>('/checkin');
        if (!Array.isArray(list)) return;
        const pending = list.filter((c) => c.status === 'pending' || c.status === 'submitted');
        setPendingCheckins(pending);
        localStorage.setItem('pg_owner_pending_checkins_count', String(pending.length));

        const seenRaw = localStorage.getItem(SEEN_KEY);
        const seenIds: string[] = seenRaw ? JSON.parse(seenRaw) : [];
        const newlyArrived = pending.filter((c) => !seenIds.includes(c.id));

        if (newlyArrived.length > 0) {
          const latest = newlyArrived[0];
          const updatedSeen = Array.from(new Set([...seenIds, ...newlyArrived.map((c) => c.id)]));
          localStorage.setItem(SEEN_KEY, JSON.stringify(updatedSeen));

          // Fire real browser/Firebase push notification for the PG owner
          sendLocalPushNotification(
            `New Resident Check-in: ${latest.full_name}`,
            `${latest.full_name} (+91 ${latest.phone}) submitted a check-in request. Tap to allot a bed.`
          ).catch(() => {});
        }
      } catch {}

      // Also poll live UPI payments submitted by residents across devices
      try {
        const payResp = await apiRequest<{
          payments: any[];
          total_verified_collected: number;
          total_pending_verification: number;
        }>('/uploads/upi-payments');
        if (payResp && Array.isArray(payResp.payments)) {
          setLivePayments(payResp.payments);
          setVerifiedPaymentsTotal(Number(payResp.total_verified_collected || 0));

          const SEEN_PAY_KEY = 'pg_owner_seen_pay_ids_v1';
          const seenPay: string[] = JSON.parse(localStorage.getItem(SEEN_PAY_KEY) || '[]');
          const pendingPays = payResp.payments.filter((p) => p.status === 'Pending Verification');
          const newPays = pendingPays.filter((p) => !seenPay.includes(p.id));
          if (newPays.length > 0) {
            localStorage.setItem(
              SEEN_PAY_KEY,
              JSON.stringify(Array.from(new Set([...seenPay, ...newPays.map((p) => p.id)])))
            );
            const lp = newPays[0];
            sendLocalPushNotification(
              `Rent Payment Received: ₹${Number(lp.amount || 0).toLocaleString('en-IN')}`,
              `${lp.resident_name} (Room ${lp.room_number}) submitted UTR ${lp.utr_number}. Tap to verify.`
            ).catch(() => {});
          }
        }
      } catch {}
    };

    checkForNewCheckins();
    const timer = setInterval(checkForNewCheckins, 20_000);
    return () => clearInterval(timer);
  }, []);

  const handleVerifyLivePayment = async (payment: any, decision: 'Verified' | 'Rejected') => {
    try {
      await apiRequest(`/uploads/upi-payments/${payment.id}/verify`, {
        method: 'POST',
        body: JSON.stringify({ decision }),
      });
      if (decision === 'Verified') {
        const matchedRes = pgDataService.findResidentByPhone(payment.resident_phone);
        if (matchedRes) {
          pgDataService.toggleCurrentMonthPaid(matchedRes.id, true);
        }
      }
      setLivePayments((prev) => {
        const updated = prev.map((p) => (p.id === payment.id ? { ...p, status: decision } : p));
        setVerifiedPaymentsTotal(
          updated
            .filter((p) => p.status === 'Verified')
            .reduce((sum, p) => sum + Number(p.amount || 0), 0)
        );
        return updated;
      });
      loadData();
      showToast(
        decision === 'Verified'
          ? `Verified ₹${Number(payment.amount).toLocaleString('en-IN')} from ${payment.resident_name}! Added to Collected Rent.`
          : `Rejected payment (UTR ${payment.utr_number}). Resident notified.`
      );
    } catch (err: any) {
      showToast(err?.message || 'Could not update payment status.');
    }
  };

  const handleEnableOwnerPush = async () => {
    const res = await enablePushNotifications(currentUser?.phone, 'owner');
    setPushPerm(getNotificationPermission());
    if (res.granted) {
      showToast('Check-in push alerts enabled! You will be notified whenever a resident checks in.');
    }
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3500);
  };

  const handlePostAnnouncement = (e: React.FormEvent) => {
    e.preventDefault();
    if (!noticeTitle.trim() || !noticeMsg.trim()) return;
    pgDataService.addNotification({
      type: noticeType,
      title: noticeTitle.trim(),
      message: noticeMsg.trim(),
      target_phone: 'all',
    });
    setNoticeTitle('');
    setNoticeMsg('');
    showToast('Announcement sent to all residents!');
  };

  const handleUpdateComplaint = (id: string, status: 'In Progress' | 'Resolved') => {
    pgDataService.updateComplaint(id, {
      status,
      admin_response: replyText[id]?.trim() || (status === 'Resolved' ? 'Issue has been resolved by PG staff.' : 'Maintenance staff assigned.'),
    });
    loadData();
    showToast(`Complaint marked as ${status} & resident notified.`);
  };

  const totalBeds = rooms.reduce((acc, r) => acc + r.total_beds, 0);
  const occupiedBeds = rooms.reduce((acc, r) => acc + r.occupied_beds, 0);
  const availableBeds = totalBeds - occupiedBeds;
  const occupancyRate = totalBeds > 0 ? Math.round((occupiedBeds / totalBeds) * 100) : 0;
  const activeTenants = residents.length;
  const paidResidents = residents.filter((r) => pgDataService.isPaidForCurrentMonth(r));
  const localCollected = paidResidents.reduce((acc, res) => acc + res.monthly_rent, 0);
  const totalCollected = Math.max(localCollected, verifiedPaymentsTotal);
  const pendingUpiPayments = livePayments.filter((p) => p.status === 'Pending Verification');
  const verifiedUpiPayments = livePayments.filter((p) => p.status === 'Verified');
  const pendingRent = residents
    .filter((r) => !pgDataService.isPaidForCurrentMonth(r))
    .reduce((acc, res) => acc + res.monthly_rent, 0);
  const pgProperties = ownerOpsService.getProperties(currentUser?.orgName, currentUser?.phone);
  const allExpenses = ownerOpsService.getExpenses();
  const totalExpenses = allExpenses.reduce((acc, e) => acc + Number(e.amount || 0), 0);
  const estProfit = totalCollected - totalExpenses;
  const openComplaints = complaints.filter((c) => c.status !== 'Resolved').length;
  const paidPercent =
    totalCollected + pendingRent > 0
      ? Math.round((totalCollected / (totalCollected + pendingRent)) * 100)
      : 0;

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
            <Link
              to="/owner/operations"
              className="px-4 py-2.5 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-xs transition flex items-center gap-2"
            >
              <Building2 className="w-4 h-4 text-[#D1A450]" />
              <span>PG Operations</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Live Check-in Notification Banner for PG Owner */}
      {(pendingCheckins.length > 0 || pushPerm !== 'granted') && (
        <div className="gform-card border-l-4 border-l-[#D1A450] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#2E1A05]/85 border border-[#D1A450]/50 text-[#D1A450] flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5" />
            </div>
            <div>
              <p className="text-xs font-black text-[#FFF5E1]">
                {pendingCheckins.length > 0
                  ? `${pendingCheckins.length} New Resident Check-in Request${pendingCheckins.length > 1 ? 's' : ''} Waiting!`
                  : 'Get Instant Check-in Notifications'}
              </p>
              <p className="text-[11px] text-[#F2D7A4]">
                {pendingCheckins.length > 0
                  ? `Latest: ${pendingCheckins[0].full_name} (+91 ${pendingCheckins[0].phone}) — review & allot bed`
                  : 'Enable alerts to be notified the moment a resident scans your Wall QR & checks in.'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {pushPerm !== 'granted' && (
              <button
                onClick={handleEnableOwnerPush}
                className="px-3.5 py-2 rounded-xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-xs"
              >
                Enable Alerts
              </button>
            )}
            {pendingCheckins.length > 0 && (
              <Link
                to="/owner/checkins"
                className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
              >
                Review &amp; Allot Bed →
              </Link>
            )}
          </div>
        </div>
      )}

      {/* Live Payment Verifications & Recent Money Received */}
      {livePayments.length > 0 && (
        <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
                <IndianRupee className="w-4 h-4 text-[#D1A450]" />
                <span>
                  Resident Rent Payments ({pendingUpiPayments.length} Pending • {verifiedUpiPayments.length} Verified)
                </span>
              </h2>
              <p className="text-[11px] text-[#F2D7A4]">
                Total Verified Received: <strong className="text-emerald-300">{formatCurrency(verifiedPaymentsTotal)}</strong>
              </p>
            </div>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {livePayments.slice(0, 8).map((p) => (
              <div
                key={p.id}
                className="p-3.5 rounded-2xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-start gap-3">
                  {p.screenshot_data && (
                    <a href={p.screenshot_data} target="_blank" rel="noreferrer" className="shrink-0">
                      <img
                        src={p.screenshot_data}
                        alt="Payment Proof"
                        className="w-12 h-12 rounded-xl object-cover border border-[#D1A450]/50"
                      />
                    </a>
                  )}
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-black text-[#FFF5E1] text-sm">
                        {formatCurrency(p.amount)}
                      </span>
                      <span className="font-bold text-[#F2D7A4]">
                        from {p.resident_name} (Room {p.room_number})
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          p.status === 'Verified'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : p.status === 'Rejected'
                            ? 'bg-rose-50 text-rose-700 border-rose-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {p.status}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#D1A450] font-mono mt-0.5">
                      UTR: {p.utr_number} • {p.billing_month} • {p.submitted_at}
                    </p>
                  </div>
                </div>

                {p.status === 'Pending Verification' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => handleVerifyLivePayment(p, 'Verified')}
                      className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-[11px] shadow-sm"
                    >
                      Verify &amp; Credit
                    </button>
                    <button
                      onClick={() => handleVerifyLivePayment(p, 'Rejected')}
                      className="px-3 py-2 rounded-xl bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]"
                    >
                      Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Business Financial Summary & Analytics Bar */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Link to="/owner/operations?tab=properties" className="gform-card p-4 hover:border-[#D1A450] transition">
          <span className="text-[10px] font-bold uppercase text-[#D1A450]">PG Properties</span>
          <p className="text-xl font-black text-[#FFF5E1] mt-1">{pgProperties.length}</p>
          <span className="text-[11px] text-[#F2D7A4]">{rooms.length} rooms • UPI QR ready</span>
        </Link>
        <Link to="/owner/tenants" className="gform-card p-4 hover:border-[#D1A450] transition">
          <span className="text-[10px] font-bold uppercase text-amber-300">Pending Rent</span>
          <p className="text-xl font-black text-amber-300 mt-1">{formatCurrency(pendingRent)}</p>
          <span className="text-[11px] text-[#F2D7A4]">{paidPercent}% rent collected</span>
        </Link>
        <Link to="/owner/operations?tab=expenses" className="gform-card p-4 hover:border-[#D1A450] transition">
          <span className="text-[10px] font-bold uppercase text-rose-300">Monthly Expenses</span>
          <p className="text-xl font-black text-rose-300 mt-1">{formatCurrency(totalExpenses)}</p>
          <span className="text-[11px] text-[#F2D7A4]">{allExpenses.length} recorded bills</span>
        </Link>
        <Link to="/owner/operations?tab=reports" className="gform-card p-4 hover:border-[#D1A450] transition">
          <span className="text-[10px] font-bold uppercase text-emerald-300">Est. Monthly Profit</span>
          <p className="text-xl font-black text-emerald-300 mt-1">{formatCurrency(estProfit)}</p>
          <span className="text-[11px] text-[#F2D7A4]">{openComplaints} open complaints</span>
        </Link>
      </div>

      {/* Visual Revenue vs Expense & Occupancy Analytics Charts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="gform-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-black uppercase tracking-wider text-[#D1A450]">
              Paid vs Pending &amp; Expenses
            </h3>
            <Link to="/owner/operations?tab=reports" className="text-[11px] font-bold text-[#F2D7A4] hover:text-white">
              Full Report →
            </Link>
          </div>
          {[
            { label: 'Rent Collected', val: totalCollected, max: Math.max(totalCollected + pendingRent, totalExpenses, 1), color: 'bg-emerald-400' },
            { label: 'Pending Rent', val: pendingRent, max: Math.max(totalCollected + pendingRent, totalExpenses, 1), color: 'bg-amber-400' },
            { label: 'Total Expenses', val: totalExpenses, max: Math.max(totalCollected + pendingRent, totalExpenses, 1), color: 'bg-rose-400' },
          ].map((bar) => (
            <div key={bar.label} className="space-y-1">
              <div className="flex justify-between text-[11px]">
                <span className="text-[#F2D7A4] font-semibold">{bar.label}</span>
                <span className="text-[#FFF5E1] font-black">{formatCurrency(bar.val)}</span>
              </div>
              <div className="w-full h-2 rounded-full bg-[#2E1A05] overflow-hidden">
                <div
                  className={`h-full rounded-full ${bar.color} transition-all duration-500`}
                  style={{ width: `${Math.min(100, Math.round((bar.val / bar.max) * 100))}%` }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="gform-card p-5 space-y-3">
          <h3 className="text-xs font-black uppercase tracking-wider text-[#D1A450]">
            Operations Quick Modules
          </h3>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              { label: 'PGs & UPI', to: '/owner/operations?tab=properties' },
              { label: 'Expenses', to: '/owner/operations?tab=expenses' },
              { label: 'Staff & RBAC', to: '/owner/operations?tab=staff' },
              { label: 'Mess Menu', to: '/owner/operations?tab=mess' },
              { label: 'Visitors/Leave', to: '/owner/operations?tab=visitors' },
              { label: 'Excel/PDF', to: '/owner/operations?tab=reports' },
            ].map((m) => (
              <Link
                key={m.label}
                to={m.to}
                className="py-2.5 px-2 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/45 hover:border-[#D1A450] text-[11px] font-bold text-[#FFF5E1] transition"
              >
                {m.label}
              </Link>
            ))}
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
                <div className="text-xs font-bold text-slate-900">Residents &amp; Monthly Rent</div>
                <div className="text-[11px] text-slate-500">Send pay requests &amp; track rent</div>
              </div>
            </Link>
          </div>
        </div>
      </div>

      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Announcements Broadcast + Resident Complaints Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Post Announcement / Notice to Residents */}
        <form onSubmit={handlePostAnnouncement} className="gform-card p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#D1A450]" />
            <div>
              <h2 className="text-sm font-black text-[#FFF5E1]">Post PG Announcement</h2>
              <p className="text-[11px] text-[#F2D7A4]">
                Sends instant notification to all residents&apos; Notices tab
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: 'notice', label: 'Notice' },
                { id: 'maintenance', label: 'Maintenance' },
                { id: 'emergency', label: 'Emergency' },
              ] as { id: NotificationType; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setNoticeType(t.id)}
                className={`py-2 rounded-xl text-xs font-bold border transition ${
                  noticeType === t.id
                    ? 'bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent'
                    : 'bg-[#2E1A05]/80 text-[#F2D7A4] border-[#A66B2E]/45'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <input
            type="text"
            required
            value={noticeTitle}
            onChange={(e) => setNoticeTitle(e.target.value)}
            placeholder="Announcement title (e.g. Power Backup Maintenance)"
            className="w-full px-3.5 py-2.5 rounded-xl text-xs"
          />
          <textarea
            required
            rows={2}
            value={noticeMsg}
            onChange={(e) => setNoticeMsg(e.target.value)}
            placeholder="Write details for all PG residents..."
            className="w-full px-3.5 py-2.5 rounded-xl text-xs"
          />
          <button
            type="submit"
            className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center justify-center gap-1.5 shadow-md"
          >
            <Send className="w-3.5 h-3.5" />
            <span>Broadcast Announcement</span>
          </button>
        </form>

        {/* Resident Complaints & Maintenance Queue */}
        <div className="gform-card p-5 sm:p-6 space-y-3.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wrench className="w-5 h-5 text-[#D1A450]" />
              <div>
                <h2 className="text-sm font-black text-[#FFF5E1]">
                  Resident Complaints ({complaints.length})
                </h2>
                <p className="text-[11px] text-[#F2D7A4]">Respond &amp; resolve maintenance tickets</p>
              </div>
            </div>
          </div>

          {complaints.length === 0 ? (
            <div className="p-6 rounded-2xl bg-[#2E1A05]/65 border border-[#A66B2E]/35 text-center text-xs text-[#F2D7A4]">
              No active resident complaints right now.
            </div>
          ) : (
            <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
              {complaints.slice(0, 5).map((c) => (
                <div
                  key={c.id}
                  className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 space-y-2 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-black text-[#FFF5E1]">
                      {c.category}: {c.title}
                    </span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#D1A450]">
                      {c.status}
                    </span>
                  </div>
                  <p className="text-[#F2D7A4] text-[11px]">
                    {c.resident_name} (Room {c.room_number}) — {c.description}
                  </p>
                  {c.status !== 'Resolved' && (
                    <div className="flex items-center gap-2 pt-1">
                      <input
                        type="text"
                        value={replyText[c.id] || ''}
                        onChange={(e) =>
                          setReplyText((prev) => ({ ...prev, [c.id]: e.target.value }))
                        }
                        placeholder="Add response..."
                        className="flex-1 px-2.5 py-1.5 rounded-lg text-[11px]"
                      />
                      <button
                        type="button"
                        onClick={() => handleUpdateComplaint(c.id, 'In Progress')}
                        className="px-2.5 py-1.5 rounded-lg bg-[#5C3311] border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-[10px]"
                      >
                        In Progress
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateComplaint(c.id, 'Resolved')}
                        className="px-2.5 py-1.5 rounded-lg bg-gradient-to-r from-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-[10px]"
                      >
                        Resolve
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
