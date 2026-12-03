import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import {
  pgDataService,
  ResidentRecord,
  PaymentRequestRecord,
} from '../../services/pgData.service';
import { useAppDialog } from '../../components/AppDialog';
import { formatCurrency } from '../../lib/utils';
import appLogo from '../../assets/logo.png';
import bannerLounge from '../../assets/banner-lounge.jpg';
import {
  Building2,
  Bed,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  ShieldCheck,
  LogOut,
  MapPin,
  CreditCard,
  User,
  Wifi,
  HelpCircle,
  BellRing,
  IndianRupee,
  Briefcase,
  FileText,
  Home,
  X,
  Save,
  QrCode,
} from 'lucide-react';

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { showConfirm } = useAppDialog();
  const currentUser = authService.getCurrentUser();

  const [activeTab, setActiveTab] = useState<'overview' | 'payments' | 'profile'>('overview');
  const [resident, setResident] = useState<ResidentRecord | undefined>(undefined);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequestRecord[]>([]);

  const [toast, setToast] = useState('');
  const [showComplaintModal, setShowComplaintModal] = useState(false);
  const [complaintText, setComplaintText] = useState('');

  // Pay confirmation modal
  const [payingRequest, setPayingRequest] = useState<PaymentRequestRecord | null>(null);
  const [paymentRef, setPaymentRef] = useState('');

  // Editable personal details on Profile tab
  const [editingProfile, setEditingProfile] = useState(false);
  const [editAddress, setEditAddress] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editEmergencyName, setEditEmergencyName] = useState('');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState('');

  const loadData = () => {
    if (!currentUser) return;
    const found = pgDataService.findResidentByPhone(currentUser.phone);
    setResident(found);
    setPaymentRequests(pgDataService.getPaymentRequestsForPhone(currentUser.phone));
    if (found) {
      setEditAddress(found.permanent_address || '');
      setEditCompany(found.college_or_company || '');
      setEditEmergencyName(found.emergency_contact_name || '');
      setEditEmergencyPhone(found.emergency_contact_phone || '');
    }
  };

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
      return;
    }
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const showNotice = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 4000);
  };

  const handleSignOut = async () => {
    const ok = await showConfirm({
      title: 'Sign Out of PG Mate?',
      message: 'You will be logged out of your Resident account.',
      confirmText: 'Sign Out',
      variant: 'warning',
    });
    if (!ok) return;
    authService.logout();
    navigate('/login');
  };

  const handleConfirmPayRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingRequest) return;
    pgDataService.markPaymentRequestPaid(
      payingRequest.id,
      paymentRef.trim() || `UPI-${Date.now().toString().slice(-6)}`
    );
    setPayingRequest(null);
    setPaymentRef('');
    loadData();
    showNotice(`Payment of ${formatCurrency(payingRequest.amount)} recorded! Status updated to Paid.`);
  };

  const handleQuickPayMonthlyRent = () => {
    if (!resident) return;
    const pendingReq = paymentRequests.find((r) => r.status === 'pending');
    if (pendingReq) {
      setPayingRequest(pendingReq);
      return;
    }
    pgDataService.toggleCurrentMonthPaid(resident.id, true);
    loadData();
    showNotice(`Monthly rent of ${formatCurrency(resident.monthly_rent)} marked as Paid!`);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resident) return;
    pgDataService.updateResidentProfile(resident.id, {
      permanent_address: editAddress.trim() || resident.permanent_address,
      college_or_company: editCompany.trim() || resident.college_or_company,
      emergency_contact_name: editEmergencyName.trim() || resident.emergency_contact_name,
      emergency_contact_phone: editEmergencyPhone.trim() || resident.emergency_contact_phone,
    });
    setEditingProfile(false);
    loadData();
    showNotice('Your resident profile details have been updated.');
  };

  const handleSendComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintText.trim()) return;
    setShowComplaintModal(false);
    setComplaintText('');
    showNotice('Maintenance request submitted to your PG warden. Expected resolution: 24 hrs.');
  };

  const rentInfo = resident ? pgDataService.getNextRentInfo(resident) : null;
  const pendingRequests = paymentRequests.filter((r) => r.status === 'pending');

  // Pull PG WiFi/details if stored in owner profile
  const pgBrand = currentUser?.orgName || 'PG Mate Residence';

  return (
    <div className="min-h-[100dvh] pg-ambient-bg pb-24 md:pb-12">
      {/* Top Header — Deep Espresso Champagne Gold */}
      <header className="bg-[#2E1A05]/95 border-b border-[#A66B2E]/35 px-4 md:px-6 py-3 sticky top-0 z-20 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-11 h-8 object-contain shrink-0 drop-shadow-sm"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-[#FFF5E1] leading-tight truncate">
                {resident?.full_name || currentUser?.full_name || 'Resident Portal'}
              </h1>
              <p className="text-[11px] text-[#D1A450] font-mono">
                +91 {resident?.phone || currentUser?.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Tabs */}
            <div className="hidden md:flex items-center bg-[#5C3311]/70 border border-[#A66B2E]/40 rounded-xl p-1 gap-1">
              {[
                { id: 'overview', label: 'Overview' },
                { id: 'payments', label: `Payments${pendingRequests.length ? ` (${pendingRequests.length})` : ''}` },
                { id: 'profile', label: 'My Profile' },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === t.id
                      ? 'bg-gradient-to-r from-[#F2D7A4] to-[#D1A450] text-[#2E1A05]'
                      : 'text-[#F2D7A4] hover:text-[#FFF5E1]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#5C3311]/80 hover:bg-rose-500/25 border border-[#A66B2E]/45 text-[#FFF5E1] text-xs font-bold transition"
            >
              <LogOut className="w-3.5 h-3.5 text-[#D1A450]" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-5 space-y-5 animate-fade-up">
        {toast && (
          <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-scale-in">
            <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{toast}</span>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* TAB 1: OVERVIEW                                             */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <>
            {/* Resident Digital ID Card with Luxury Lounge Cover */}
            <div className="relative overflow-hidden rounded-3xl border border-[#D1A450]/45 p-5 sm:p-6 text-[#FFF5E1] shadow-xl">
              <img
                src={bannerLounge}
                alt="PG Lounge"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-60 pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#2E1A05]/95 via-[#2E1A05]/85 to-[#5C3311]/70 pointer-events-none" />

              <div className="relative z-10">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3.5">
                    <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] flex items-center justify-center text-xl font-black shadow-lg shrink-0">
                      {(resident?.full_name || currentUser?.full_name || 'R')[0].toUpperCase()}
                    </div>
                    <div>
                      <div className="inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase tracking-wider mb-1">
                        ● Active Resident
                      </div>
                      <h2 className="text-lg sm:text-xl font-black text-[#FFF5E1]">
                        {resident?.full_name || currentUser?.full_name || 'Resident'}
                      </h2>
                      <p className="text-xs text-[#F2D7A4]">
                        +91 <span className="font-mono font-bold text-[#FFF5E1]">{resident?.phone || currentUser?.phone}</span>
                      </p>
                    </div>
                  </div>

                  <div className="text-left sm:text-right">
                    <span className="text-[10px] uppercase tracking-wider text-[#D1A450] font-bold block">
                      PG Residence
                    </span>
                    <span className="text-sm font-black text-[#FFF5E1]">{pgBrand}</span>
                  </div>
                </div>

                {/* Key Stay Info Grid */}
                <div className="mt-5 pt-4 border-t border-[#D1A450]/25 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                  <div className="bg-[#2E1A05]/70 rounded-2xl p-3 border border-[#A66B2E]/35">
                    <span className="text-[10px] uppercase font-bold text-[#D1A450] block">Room &amp; Bed</span>
                    <span className="font-black text-[#FFF5E1] text-sm mt-0.5 block">
                      {resident ? `Room ${resident.room_number}` : 'Allotted'}
                    </span>
                    <span className="text-[11px] text-[#F2D7A4]">{resident?.bed_label || 'Active Bed'}</span>
                  </div>

                  <div className="bg-[#2E1A05]/70 rounded-2xl p-3 border border-[#A66B2E]/35">
                    <span className="text-[10px] uppercase font-bold text-[#D1A450] block">Joined Date</span>
                    <span className="font-black text-[#FFF5E1] text-sm mt-0.5 block">
                      {resident?.checkin_date || 'Registered'}
                    </span>
                    <span className="text-[11px] text-[#F2D7A4]">
                      {resident?.police_verification_status || 'Verified'}
                    </span>
                  </div>

                  <div className="bg-[#2E1A05]/70 rounded-2xl p-3 border border-[#A66B2E]/35">
                    <span className="text-[10px] uppercase font-bold text-[#D1A450] block">Monthly Rent</span>
                    <span className="font-black text-[#FFF5E1] text-sm mt-0.5 block">
                      {resident ? formatCurrency(resident.monthly_rent) : 'As per PG'}
                    </span>
                    <span className="text-[11px] text-[#F2D7A4]">
                      {rentInfo ? `Next: ${rentInfo.nextDueDate}` : 'Monthly Cycle'}
                    </span>
                  </div>

                  <div className="bg-[#2E1A05]/70 rounded-2xl p-3 border border-[#A66B2E]/35">
                    <span className="text-[10px] uppercase font-bold text-[#D1A450] block">This Month</span>
                    <span
                      className={`font-black text-sm mt-0.5 block ${
                        rentInfo?.isPaidThisMonth ? 'text-emerald-300' : 'text-amber-300'
                      }`}
                    >
                      {rentInfo?.isPaidThisMonth ? '● Paid' : '● Payment Due'}
                    </span>
                    <span className="text-[11px] text-[#F2D7A4]">
                      {rentInfo?.currentMonthLabel || pgDataService.getCurrentMonthLabel()}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Payment Requests Alert Card from PG Owner */}
            {pendingRequests.length > 0 && (
              <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 space-y-3 animate-scale-in">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-[#D1A450] flex items-center justify-center">
                      <BellRing className="w-4 h-4" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-[#FFF5E1]">
                        Payment Request from PG Owner
                      </h3>
                      <p className="text-[11px] text-[#F2D7A4]">
                        {pendingRequests.length} pending payment request{pendingRequests.length > 1 ? 's' : ''}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase bg-rose-50 text-rose-700 border border-rose-200">
                    Action Needed
                  </span>
                </div>

                <div className="space-y-2.5">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-[#2E1A05]/75 border border-[#D1A450]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-black text-[#FFF5E1]">
                            {formatCurrency(req.amount)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-[#F2D7A4] border border-[#D1A450]/40">
                            {req.billing_month}
                          </span>
                        </div>
                        <p className="text-xs text-[#F2D7A4] mt-0.5">{req.note}</p>
                        <p className="text-[11px] text-[#D1A450] mt-1 font-semibold">
                          Due Date: {req.due_date} • Requested on {req.created_at}
                        </p>
                      </div>

                      <button
                        onClick={() => setPayingRequest(req)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs transition shadow-md flex items-center justify-center gap-2 shrink-0"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Pay Now</span>
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Current Month Rent Status Card */}
            <div className="gform-card p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <h3 className="text-base font-black text-[#FFF5E1]">
                    Rent Status ({pgDataService.getCurrentMonthLabel()})
                  </h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                      rentInfo?.isPaidThisMonth
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : 'bg-amber-50 text-amber-700 border-amber-200'
                    }`}
                  >
                    {rentInfo?.isPaidThisMonth ? 'Paid This Month' : 'Pending Payment'}
                  </span>
                </div>
                <p className="text-xs text-[#F2D7A4] mt-1">
                  {rentInfo
                    ? `Next billing date: ${rentInfo.nextDueDate} • Billing cycle: Day ${rentInfo.billingCycleDay} of every month`
                    : 'Your room & rent schedule will appear once allotted by your PG owner.'}
                </p>
                {resident && (
                  <div className="text-2xl font-black text-[#FFF5E1] mt-2">
                    {formatCurrency(resident.monthly_rent)}
                  </div>
                )}
              </div>

              {resident && !rentInfo?.isPaidThisMonth && (
                <button
                  onClick={handleQuickPayMonthlyRent}
                  className="w-full sm:w-auto px-6 py-3 rounded-2xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs transition shadow-lg flex items-center justify-center gap-2"
                >
                  <CreditCard className="w-4 h-4" />
                  <span>Pay Rent Now</span>
                </button>
              )}
            </div>

            {/* Quick Utilities */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="gform-card p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-blue-50 text-[#D1A450] flex items-center justify-center">
                    <Wifi size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-[#FFF5E1]">PG Quick Actions</h4>
                    <p className="text-[11px] text-[#F2D7A4]">Profile, KYC &amp; Check-in</p>
                  </div>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={() => setActiveTab('profile')}
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/45 text-[#FFF5E1] font-bold text-xs transition"
                  >
                    View Full Profile
                  </button>
                  <Link
                    to="/checkin"
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>QR Form</span>
                  </Link>
                </div>
              </div>

              <div className="gform-card p-5 space-y-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-amber-50 text-[#D1A450] flex items-center justify-center">
                    <HelpCircle size={20} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black text-[#FFF5E1]">Maintenance &amp; Support</h4>
                    <p className="text-[11px] text-[#F2D7A4]">AC, Plumbing, Wi-Fi, Housekeeping</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowComplaintModal(true)}
                  className="w-full py-2.5 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/45 text-[#FFF5E1] font-bold text-xs transition text-center"
                >
                  Raise Maintenance Ticket
                </button>
              </div>
            </div>
          </>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* TAB 2: PAYMENT REQUESTS & HISTORY                           */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-black text-[#FFF5E1] flex items-center gap-2">
                    <IndianRupee className="w-5 h-5 text-[#D1A450]" />
                    <span>Rent &amp; Payment Requests</span>
                  </h2>
                  <p className="text-xs text-[#F2D7A4] mt-0.5">
                    Requests sent by your PG Owner and your rent payment history.
                  </p>
                </div>
              </div>

              {paymentRequests.length === 0 ? (
                <div className="p-8 rounded-2xl bg-[#2E1A05]/65 border border-[#A66B2E]/35 text-center space-y-2">
                  <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto" />
                  <p className="text-sm font-bold text-[#FFF5E1]">No payment requests yet</p>
                  <p className="text-xs text-[#F2D7A4]">
                    Whenever your PG owner sends a rent or bill payment request, it will appear right here.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {paymentRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-base font-black text-[#FFF5E1]">
                            {formatCurrency(req.amount)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#F2D7A4] border border-[#A66B2E]/40">
                            {req.billing_month}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                              req.status === 'paid'
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border-amber-200'
                            }`}
                          >
                            {req.status === 'paid' ? 'Paid' : 'Pending'}
                          </span>
                        </div>
                        <p className="text-xs text-[#F2D7A4]">{req.note}</p>
                        <p className="text-[11px] text-[#D1A450]">
                          Due: {req.due_date}
                          {req.paid_at ? ` • Paid on ${req.paid_at}` : ''}
                          {req.payment_ref ? ` • Ref: ${req.payment_ref}` : ''}
                        </p>
                      </div>

                      {req.status === 'pending' ? (
                        <button
                          onClick={() => setPayingRequest(req)}
                          className="px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs transition shadow-md flex items-center justify-center gap-1.5 shrink-0"
                        >
                          <CreditCard className="w-3.5 h-3.5" />
                          <span>Pay Now</span>
                        </button>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-300 shrink-0">
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Settled</span>
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* TAB 3: FULL RESIDENT PROFILE                                */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xl flex items-center justify-center shrink-0 shadow-lg">
                    {(resident?.full_name || currentUser?.full_name || 'R')[0].toUpperCase()}
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-lg font-black text-[#FFF5E1] truncate">
                      {resident?.full_name || currentUser?.full_name || 'Resident'}
                    </h2>
                    <p className="text-xs text-[#F2D7A4] font-mono">
                      +91 {resident?.phone || currentUser?.phone}
                    </p>
                  </div>
                </div>

                {resident && (
                  <button
                    onClick={() => setEditingProfile(!editingProfile)}
                    className="px-3.5 py-2 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-xs transition shrink-0"
                  >
                    {editingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                )}
              </div>

              {editingProfile && resident ? (
                <form onSubmit={handleSaveProfile} className="space-y-4 pt-2 border-t border-[#A66B2E]/35">
                  <div>
                    <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Permanent Address</label>
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#F2D7A4] mb-1">College / Company</label>
                    <input
                      type="text"
                      value={editCompany}
                      onChange={(e) => setEditCompany(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                    />
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Emergency Contact Name</label>
                      <input
                        type="text"
                        value={editEmergencyName}
                        onChange={(e) => setEditEmergencyName(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Emergency Phone</label>
                      <input
                        type="tel"
                        value={editEmergencyPhone}
                        onChange={(e) => setEditEmergencyPhone(e.target.value)}
                        className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                      />
                    </div>
                  </div>
                  <button
                    type="submit"
                    className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center justify-center gap-2 shadow-md"
                  >
                    <Save className="w-4 h-4" />
                    <span>Save Profile Changes</span>
                  </button>
                </form>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#A66B2E]/35 text-xs">
                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <Building2 className="w-3.5 h-3.5" /> Accommodation
                    </span>
                    <p className="font-black text-[#FFF5E1] text-sm">
                      {resident ? `Room ${resident.room_number} • ${resident.bed_label}` : pgBrand}
                    </p>
                    <p className="text-[#F2D7A4]">Joined: {resident?.checkin_date || 'Verified Resident'}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <IndianRupee className="w-3.5 h-3.5" /> Rent &amp; Billing
                    </span>
                    <p className="font-black text-[#FFF5E1] text-sm">
                      {resident ? `${formatCurrency(resident.monthly_rent)} / month` : 'As per PG plan'}
                    </p>
                    <p className="text-[#F2D7A4]">
                      Deposit: {resident ? formatCurrency(resident.deposit_amount) : '—'} • Next Due:{' '}
                      {rentInfo?.nextDueDate || '—'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5" /> College / Workplace
                    </span>
                    <p className="font-bold text-[#FFF5E1]">{resident?.college_or_company || 'Not specified'}</p>
                    <p className="text-[#F2D7A4]">
                      {resident?.gender || 'Resident'} • {resident?.dob_or_age || 'Active'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" /> Government ID &amp; Police KYC
                    </span>
                    <p className="font-bold text-[#FFF5E1]">
                      {resident ? `${resident.id_proof_type}: ${resident.id_proof_number}` : 'Verified'}
                    </p>
                    <p className="text-emerald-300 font-semibold">
                      Status: {resident?.police_verification_status || 'Verified'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Permanent Address
                    </span>
                    <p className="font-bold text-[#FFF5E1]">{resident?.permanent_address || 'Provided at check-in'}</p>
                    <p className="text-[#F2D7A4]">{resident?.city_state || ''}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> Emergency Guardian
                    </span>
                    <p className="font-bold text-[#FFF5E1]">
                      {resident?.emergency_contact_name || 'Guardian'} ({resident?.emergency_relation || 'Family'})
                    </p>
                    <p className="text-[#F2D7A4] font-mono">
                      +91 {resident?.emergency_contact_phone || currentUser?.phone}
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Sign Out Card on Profile */}
            <div className="gform-card p-5 flex items-center justify-between gap-3">
              <div>
                <h3 className="text-sm font-black text-[#FFF5E1]">Account Session</h3>
                <p className="text-xs text-[#F2D7A4]">Sign out of your resident account on this device.</p>
              </div>
              <button
                onClick={handleSignOut}
                className="px-4 py-2.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 font-black text-xs flex items-center gap-1.5 transition shrink-0"
              >
                <LogOut className="w-4 h-4" />
                <span>Logout</span>
              </button>
            </div>
          </div>
        )}
      </main>

      {/* Floating Pill Mobile Bottom Navigation Bar (Warm Ivory Champagne Glass) */}
      <div
        className="md:hidden fixed bottom-3 left-4 right-4 z-30 flex justify-center pointer-events-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <nav className="pointer-events-auto w-full max-w-xs rounded-full bg-[#FFF5E1]/95 backdrop-blur-xl border border-[#D1A450]/55 px-2.5 py-1.5 flex items-center justify-around shadow-[0_12px_34px_rgba(20,10,2,0.55),0_2px_10px_rgba(209,164,80,0.25)]">
          <button
            onClick={() => setActiveTab('overview')}
            aria-label="Home"
            className={`relative flex items-center justify-center h-11 px-5 rounded-full transition-all duration-200 ${
              activeTab === 'overview'
                ? 'bg-[#F2D7A4]/70 text-[#2E1A05] shadow-inner'
                : 'text-[#2E1A05]/80 hover:text-[#2E1A05]'
            }`}
          >
            <Home size={22} strokeWidth={activeTab === 'overview' ? 2.5 : 2.1} />
          </button>

          <button
            onClick={() => setActiveTab('payments')}
            aria-label="Payments"
            className={`relative flex items-center justify-center h-11 px-5 rounded-full transition-all duration-200 ${
              activeTab === 'payments'
                ? 'bg-[#F2D7A4]/70 text-[#2E1A05] shadow-inner'
                : 'text-[#2E1A05]/80 hover:text-[#2E1A05]'
            }`}
          >
            <div className="relative">
              <CreditCard size={22} strokeWidth={activeTab === 'payments' ? 2.5 : 2.1} />
              {pendingRequests.length > 0 && (
                <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B4E] text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                  {pendingRequests.length}
                </span>
              )}
            </div>
          </button>

          <button
            onClick={() => setActiveTab('profile')}
            aria-label="My Profile"
            className={`flex items-center justify-center h-11 px-3.5 rounded-full transition-all duration-200 ${
              activeTab === 'profile' ? 'bg-[#F2D7A4]/70' : 'hover:bg-[#F2D7A4]/30'
            }`}
          >
            <div
              className={`w-8 h-8 rounded-full bg-gradient-to-br from-[#5C3311] via-[#A66B2E] to-[#D1A450] text-[#FFF5E1] font-black text-xs flex items-center justify-center shadow-sm transition ${
                activeTab === 'profile'
                  ? 'ring-2 ring-[#2E1A05] ring-offset-1 ring-offset-[#FFF5E1]'
                  : 'ring-1 ring-[#A66B2E]/50'
              }`}
            >
              {(resident?.full_name || currentUser?.full_name || 'R')[0].toUpperCase()}
            </div>
          </button>
        </nav>
      </div>

      {/* Pay Request Confirmation Modal (Portaled to document.body) */}
      {payingRequest &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#FFF5E1] flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-[#D1A450]" />
                  <span>Confirm Rent Payment</span>
                </h3>
                <button
                  onClick={() => setPayingRequest(null)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4] hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-4 rounded-2xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 space-y-1">
                <p className="text-xs text-[#D1A450] font-bold uppercase">{payingRequest.billing_month}</p>
                <p className="text-2xl font-black text-[#FFF5E1]">{formatCurrency(payingRequest.amount)}</p>
                <p className="text-xs text-[#F2D7A4]">{payingRequest.note}</p>
              </div>

              <form onSubmit={handleConfirmPayRequest} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    UPI Transaction ID / Reference (Optional)
                  </label>
                  <input
                    type="text"
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="e.g. UPI-4328910293 or Cash"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                  />
                </div>

                <div className="flex items-center gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => setPayingRequest(null)}
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg"
                  >
                    Confirm &amp; Pay
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Maintenance Complaint Modal (Portaled to document.body) */}
      {showComplaintModal &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#FFF5E1]">Submit Maintenance Request</h3>
                <button
                  onClick={() => setShowComplaintModal(false)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <p className="text-xs text-[#F2D7A4]">
                Describe the issue in your room or common area for immediate warden attention.
              </p>

              <form onSubmit={handleSendComplaint} className="space-y-3">
                <textarea
                  required
                  rows={4}
                  value={complaintText}
                  onChange={(e) => setComplaintText(e.target.value)}
                  placeholder={`e.g. AC or Wi-Fi issue in Room ${resident?.room_number || '101'}...`}
                  className="w-full p-3 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                />

                <div className="flex items-center gap-3 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowComplaintModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg"
                  >
                    Submit Ticket
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
