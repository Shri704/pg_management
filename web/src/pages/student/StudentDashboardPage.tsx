import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import {
  pgDataService,
  ResidentRecord,
  PaymentRequestRecord,
  ComplaintRecord,
  ComplaintCategory,
  NotificationRecord,
  RoomChangeRequestRecord,
} from '../../services/pgData.service';
import {
  enablePushNotifications,
  getNotificationPermission,
  isFirebaseConfigured,
} from '../../lib/firebaseNotifications';
import { useAppDialog } from '../../components/AppDialog';
import {
  AadhaarUploadVerifier,
  AadhaarVerificationResult,
} from '../../components/AadhaarUploadVerifier';
import { uploadToCloudinary } from '../../lib/cloudinary';
import { ownerOpsService } from '../../services/ownerOps.service';
import { apiRequest } from '../../lib/api';
import { formatCurrency } from '../../lib/utils';
import appLogo from '../../assets/logo.png';
import bannerLounge from '../../assets/banner-lounge.jpg';
import {
  Building2,
  Bed,
  Calendar,
  CheckCircle2,
  Phone,
  ShieldCheck,
  LogOut,
  MapPin,
  CreditCard,
  Wifi,
  Bell,
  BellRing,
  IndianRupee,
  Briefcase,
  Home,
  X,
  Save,
  Wrench,
  Megaphone,
  Download,
  Star,
  Camera,
  FileUp,
  KeyRound,
  RotateCcw,
  Users,
  Sparkles,
  ArrowLeft,
  ArrowRight,
  Clock,
  AlertTriangle,
} from 'lucide-react';

type ActiveTab = 'overview' | 'room' | 'payments' | 'notices' | 'complaints' | 'profile';

const COMPLAINT_CATEGORIES: ComplaintCategory[] = [
  'Water',
  'Electricity',
  'Wi-Fi',
  'Cleaning',
  'Furniture',
  'Bathroom',
];

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const { showConfirm, showAlert } = useAppDialog();
  const currentUser = authService.getCurrentUser();

  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');
  const [resident, setResident] = useState<ResidentRecord | undefined>(undefined);
  const [paymentRequests, setPaymentRequests] = useState<PaymentRequestRecord[]>([]);
  const [myUpiHistory, setMyUpiHistory] = useState<any[]>([]);
  const [complaints, setComplaints] = useState<ComplaintRecord[]>([]);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const [roomChangeReqs, setRoomChangeReqs] = useState<RoomChangeRequestRecord[]>([]);
  const [pushPerm, setPushPerm] = useState<string>(getNotificationPermission());

  const [toast, setToast] = useState('');

  // Pay QR modal (shows PG Owner's Payment QR Code & UPI ID)
  const [payingRequest, setPayingRequest] = useState<PaymentRequestRecord | null>(null);
  const [paymentRef, setPaymentRef] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [ownerQr, setOwnerQr] = useState<{ pg_name?: string; upi_id?: string; qr_image_url?: string } | null>(null);
  const [copiedUpi, setCopiedUpi] = useState(false);

  // Module 2: Room Change Request modal
  const [showRoomChangeModal, setShowRoomChangeModal] = useState(false);
  const [preferredRoomType, setPreferredRoomType] = useState('Single Sharing AC');
  const [roomChangeReason, setRoomChangeReason] = useState('');

  // Module 4: Complaint Form
  const [cmpCategory, setCmpCategory] = useState<ComplaintCategory>('Wi-Fi');
  const [cmpTitle, setCmpTitle] = useState('');
  const [cmpDesc, setCmpDesc] = useState('');
  const [cmpImage, setCmpImage] = useState<string>('');

  // Module 5: Notices filter
  const [noticeFilter, setNoticeFilter] = useState<string>('all');

  // Module 1: Profile edit & password modal
  const [editingProfile, setEditingProfile] = useState(false);
  const [editEmail, setEditEmail] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [editCompany, setEditCompany] = useState('');
  const [editEmergencyName, setEditEmergencyName] = useState('');
  const [editEmergencyPhone, setEditEmergencyPhone] = useState('');
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [oldPass, setOldPass] = useState('');
  const [newPass, setNewPass] = useState('');
  const [confirmPass, setConfirmPass] = useState('');

  // Local profile fallback photo/docs when demo user isn't yet allotted in pgDataService
  const [localPhoto, setLocalPhoto] = useState<string>(
    () => localStorage.getItem(`pg_res_photo_${currentUser?.phone || ''}`) || ''
  );

  const loadData = () => {
    if (!currentUser) return;
    const found = pgDataService.findResidentByPhone(currentUser.phone);
    setResident(found);
    setPaymentRequests(pgDataService.getPaymentRequestsForPhone(currentUser.phone));
    setComplaints(pgDataService.getComplaintsForPhone(currentUser.phone));
    setNotifications(pgDataService.getNotificationsForPhone(currentUser.phone));
    setRoomChangeReqs(
      pgDataService
        .getRoomChangeRequests()
        .filter((r) => r.resident_phone === (currentUser.phone || '').replace(/\D/g, '').slice(-10))
    );
    if (found) {
      setEditEmail(found.email || '');
      setEditAddress(found.permanent_address || '');
      setEditCompany(found.college_or_company || '');
      setEditEmergencyName(found.emergency_contact_name || '');
      setEditEmergencyPhone(found.emergency_contact_phone || '');
    }
  };

  useEffect(() => {
    if (!currentUser) {
      navigate('/login', { replace: true });
      return;
    }
    loadData();
    // Sync PG Owner's Payment QR Code & UPI ID (from backend + local fallback)
    const fetchOwnerQr = async () => {
      try {
        const qs = currentUser.propertyId ? `?propertyId=${encodeURIComponent(currentUser.propertyId)}` : '';
        const remoteQr = await apiRequest<{ pg_name?: string; upi_id?: string; qr_image_url?: string } | null>(
          `/uploads/owner-payment-qr${qs}`
        );
        if (remoteQr && (remoteQr.qr_image_url || remoteQr.upi_id)) {
          setOwnerQr(remoteQr);
          return;
        }
      } catch {}
      const localProps = ownerOpsService.getProperties();
      const activeProp = localProps.find((p) => p.upi_qr_image || p.upi_id) || localProps[0];
      if (activeProp) {
        setOwnerQr({
          pg_name: activeProp.name,
          upi_id: activeProp.upi_id,
          qr_image_url: activeProp.upi_qr_image,
        });
      }
    };
    fetchOwnerQr();
    // Sync cross-device notifications & resident's live UPI payment history every 15s
    const pullNotifications = async () => {
      const updated = await pgDataService.syncNotificationsFromServer(currentUser.phone, 'tenant');
      setNotifications(updated);
      try {
        const payResp = await apiRequest<{ payments: any[] }>(
          `/uploads/upi-payments?phone=${encodeURIComponent(currentUser.phone || '')}`
        );
        if (payResp && Array.isArray(payResp.payments)) {
          setMyUpiHistory(payResp.payments);
        }
      } catch {}
    };
    pullNotifications();
    const timer = setInterval(pullNotifications, 15_000);
    return () => clearInterval(timer);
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
    navigate('/login', { replace: true });
  };

  // ─── MODULE 1: PROFILE PHOTO, DOCS, EDIT & PASSWORD (Cloudinary) ───
  const handleProfilePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showNotice('Uploading profile photo to Cloudinary...');
    const url = await uploadToCloudinary(file, 'pg-mate/profile-photos');
    setLocalPhoto(url);
    localStorage.setItem(`pg_res_photo_${currentUser?.phone || ''}`, url);
    if (resident) {
      pgDataService.updateResidentProfile(resident.id, { photo_url: url });
      loadData();
    }
    showNotice('Profile photo saved!');
  };

  const handleDocumentUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !resident) return;
    showNotice('Uploading document to Cloudinary...');
    const url = await uploadToCloudinary(file, 'pg-mate/documents');
    const existing = resident.documents || [];
    pgDataService.updateResidentProfile(resident.id, {
      documents: [
        {
          id: `doc-${Date.now()}`,
          name: file.name,
          type: file.type || 'Document',
          uploaded_at: new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
          data_url: url,
        },
        ...existing,
      ],
    });
    loadData();
    showNotice(`Uploaded "${file.name}" to your profile documents.`);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!resident) {
      setEditingProfile(false);
      showNotice('Profile details saved.');
      return;
    }
    pgDataService.updateResidentProfile(resident.id, {
      email: editEmail.trim(),
      permanent_address: editAddress.trim() || resident.permanent_address,
      college_or_company: editCompany.trim() || resident.college_or_company,
      emergency_contact_name: editEmergencyName.trim() || resident.emergency_contact_name,
      emergency_contact_phone: editEmergencyPhone.trim() || resident.emergency_contact_phone,
    });
    setEditingProfile(false);
    loadData();
    showNotice('Your resident profile has been updated.');
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!oldPass) {
      await showAlert({
        title: 'Current Password Required',
        message: 'Please enter your current password.',
        variant: 'warning',
      });
      return;
    }
    if (newPass.trim().length < 6) {
      await showAlert({
        title: 'Weak Password',
        message: 'New password must be at least 6 characters.',
        variant: 'warning',
      });
      return;
    }
    if (newPass !== confirmPass) {
      await showAlert({
        title: 'Mismatch',
        message: 'New password and confirm password do not match.',
        variant: 'warning',
      });
      return;
    }
    try {
      await apiRequest('/auth/change-password', {
        method: 'POST',
        body: JSON.stringify({
          current_password: oldPass,
          new_password: newPass.trim(),
        }),
      });
      setShowPasswordModal(false);
      setOldPass('');
      setNewPass('');
      setConfirmPass('');
      showNotice('Password updated! Use your new password next time you sign in.');
    } catch (err: any) {
      await showAlert({
        title: 'Password Change Failed',
        message: err?.message || 'Could not update password. Please check your current password.',
        variant: 'warning',
      });
    }
  };

  // ─── MODULE 2: ROOM CHANGE REQUEST ───
  const handleRoomChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!roomChangeReason.trim()) return;
    pgDataService.submitRoomChangeRequest({
      residentId: resident?.id || currentUser?.id || 'res',
      residentPhone: resident?.phone || currentUser?.phone || '',
      residentName: resident?.full_name || currentUser?.full_name || 'Resident',
      currentRoom: resident?.room_number || 'Allotted',
      preferredType: preferredRoomType,
      reason: roomChangeReason,
    });
    setShowRoomChangeModal(false);
    setRoomChangeReason('');
    loadData();
    showNotice('Room change request sent to PG Management!');
  };

  // ─── MODULE 3: PAYMENTS & OWNER QR CODE ───
  const handlePaymentScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showNotice('Uploading payment screenshot...');
    const url = await uploadToCloudinary(file, 'pg-mate/payment-proofs');
    setPaymentScreenshot(url);
    showNotice('Payment screenshot attached!');
  };

  const handleConfirmPayRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payingRequest) return;
    const utr = paymentRef.trim();
    if (utr.length < 4) {
      await showAlert({
        title: 'Enter Valid UTR',
        message: 'Please enter the UPI UTR / Transaction Reference number from your payment app.',
        variant: 'warning',
      });
      return;
    }

    try {
      // 1. Submit to live Render backend (validates duplicate UTR & pushes instant alert to PG Owner's phone!)
      const createdPay = await apiRequest<any>('/uploads/upi-payments', {
        method: 'POST',
        body: JSON.stringify({
          property_id: currentUser?.propertyId || 'default',
          resident_name: displayName,
          resident_phone: resident?.phone || currentUser?.phone || '',
          room_number: resident?.room_number || 'Allotted',
          amount: payingRequest.amount,
          billing_month: payingRequest.billing_month,
          utr_number: utr,
          screenshot_data: paymentScreenshot || undefined,
        }),
      });
      if (createdPay) {
        setMyUpiHistory((prev) => [createdPay, ...prev]);
      }
    } catch (err: any) {
      if (err?.message?.toLowerCase().includes('already been submitted')) {
        await showAlert({
          title: 'Duplicate UTR',
          message: err.message,
          variant: 'warning',
        });
        return;
      }
    }

    try {
      ownerOpsService.addUpiSubmission({
        property_id: currentUser?.propertyId || 'default',
        resident_name: displayName,
        resident_phone: resident?.phone || currentUser?.phone || '',
        room_number: resident?.room_number || 'Allotted',
        amount: payingRequest.amount,
        billing_month: payingRequest.billing_month,
        utr_number: utr,
        screenshot_data: paymentScreenshot || undefined,
      });
    } catch {}

    setPayingRequest(null);
    setPaymentRef('');
    setPaymentScreenshot('');
    loadData();
    showNotice(`Payment proof (UTR: ${utr}) sent! PG Owner has been notified to verify.`);
  };

  const handleQuickPayMonthlyRent = () => {
    const pendingReq = paymentRequests.find((r) => r.status === 'pending');
    if (pendingReq) {
      setPayingRequest(pendingReq);
      return;
    }
    // Always open PG Owner Payment QR Code screen for the current month's rent
    setPayingRequest({
      id: `rent-${Date.now()}`,
      resident_id: resident?.id || currentUser?.id || 'res',
      resident_phone: resident?.phone || currentUser?.phone || '',
      resident_name: displayName,
      room_number: resident?.room_number || 'Allotted',
      amount: monthlyRentDisplay,
      billing_month: pgDataService.getCurrentMonthLabel(),
      billing_month_key: pgDataService.getCurrentMonthKey(),
      due_date: rentInfo?.nextDueDate || pgDataService.getCurrentMonthLabel(),
      note: `Monthly PG Rent for ${pgBrand}`,
      status: 'pending',
      created_at: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    });
  };

  const handleDownloadReceipt = (req: PaymentRequestRecord) => {
    const html = `<!doctype html>
<html><head><meta charset="utf-8"><title>PG Mate Rent Receipt - ${req.billing_month}</title>
<style>body{font-family:system-ui,sans-serif;max-width:520px;margin:40px auto;padding:24px;border:2px solid #D1A450;border-radius:16px;color:#2E1A05}
h1{margin:0 0 4px;font-size:20px}small{color:#666}.row{display:flex;justify-content:space-between;padding:8px 0;border-bottom:1px solid #eee;font-size:14px}
.total{font-size:18px;font-weight:800;margin-top:12px}</style></head>
<body><h1>PG Mate — Official Rent Receipt</h1><small>${pgBrand}</small><hr/>
<div class="row"><span>Resident</span><strong>${req.resident_name}</strong></div>
<div class="row"><span>Mobile</span><strong>+91 ${req.resident_phone}</strong></div>
<div class="row"><span>Room</span><strong>Room ${req.room_number}</strong></div>
<div class="row"><span>Billing Month</span><strong>${req.billing_month}</strong></div>
<div class="row"><span>Payment Reference</span><strong>${req.payment_ref || 'UPI / Online'}</strong></div>
<div class="row"><span>Paid Date</span><strong>${req.paid_at || req.created_at}</strong></div>
<div class="row"><span>Status</span><strong style="color:#059669">PAID</strong></div>
<div class="row total"><span>Amount Paid</span><span>₹${req.amount.toLocaleString('en-IN')}</span></div>
<p style="font-size:11px;color:#777;margin-top:20px">Generated digitally by PG Mate Smart PG Management.</p>
</body></html>`;
    const blob = new Blob([html], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `PG_Mate_Receipt_${req.billing_month.replace(/\s+/g, '_')}.html`;
    a.click();
    URL.revokeObjectURL(url);
    showNotice('Rent receipt downloaded!');
  };

  // ─── MODULE 4: COMPLAINTS & MAINTENANCE (Cloudinary Image Upload) ───
  const handleComplaintImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    showNotice('Uploading issue photo...');
    const url = await uploadToCloudinary(file, 'pg-mate/complaints');
    setCmpImage(url);
    showNotice('Issue photo attached!');
  };

  const handleSubmitComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!cmpDesc.trim()) return;
    pgDataService.submitComplaint({
      residentId: resident?.id || currentUser?.id || 'res',
      residentPhone: resident?.phone || currentUser?.phone || '',
      residentName: resident?.full_name || currentUser?.full_name || 'Resident',
      roomNumber: resident?.room_number || '101',
      category: cmpCategory,
      title: cmpTitle.trim() || `${cmpCategory} Maintenance Issue`,
      description: cmpDesc.trim(),
      imageData: cmpImage || undefined,
    });
    setCmpTitle('');
    setCmpDesc('');
    setCmpImage('');
    loadData();
    showNotice('Complaint submitted! Management has been notified.');
  };

  const handleReopenComplaint = (id: string) => {
    pgDataService.updateComplaint(id, { status: 'Reopened' });
    loadData();
    showNotice('Complaint reopened for management review.');
  };

  const handleRateComplaint = (id: string, stars: number) => {
    pgDataService.updateComplaint(id, { rating: stars });
    loadData();
    showNotice(`Rated resolution ${stars}/5 stars. Thank you!`);
  };

  // ─── MODULE 5: FIREBASE / PUSH NOTIFICATIONS ───
  const handleEnablePush = async () => {
    const res = await enablePushNotifications(currentUser?.phone, 'tenant');
    setPushPerm(getNotificationPermission());
    if (res.granted) {
      showNotice(
        res.mode === 'fcm'
          ? 'Firebase Push Notifications enabled!'
          : 'Push Notifications enabled on this device!'
      );
    } else {
      await showAlert({
        title: 'Notifications Blocked',
        message: 'Please allow notifications in your browser settings to receive live rent & PG alerts.',
        variant: 'info',
      });
    }
  };

  const handleMarkAllRead = () => {
    pgDataService.markAllNotificationsRead(currentUser?.phone);
    loadData();
  };

  const rentInfo = resident ? pgDataService.getNextRentInfo(resident) : null;
  const roomDetails = pgDataService.getRoomForResident(resident);
  const roommates = pgDataService.getRoommates(resident);
  const stayDuration = pgDataService.getStayDurationLabel(resident);
  const pendingRequests = paymentRequests.filter((r) => r.status === 'pending');
  const paidRequests = paymentRequests.filter((r) => r.status === 'paid');
  const unreadNotifs = notifications.filter((n) => !n.read).length;

  const pgBrand = currentUser?.orgName || 'PG Mate';
  const displayName = resident?.full_name || currentUser?.full_name || 'Resident';
  const avatarPhoto = resident?.photo_url || localPhoto;
  const monthlyRentDisplay = resident?.monthly_rent || 0;
  const securityDepositDisplay = resident?.deposit_amount || 0;
  const extraCharges = resident?.extra_charges || { electricity: 0, laundry: 0 };

  const filteredNotices =
    noticeFilter === 'all'
      ? notifications
      : notifications.filter((n) => n.type === noticeFilter);

  return (
    <div className="min-h-[100dvh] pg-ambient-bg pb-28 md:pb-12">
      {/* Desktop-only Top Tab Bar (Mobile uses clean full-screen + floating pill bottom tabs) */}
      <header className="hidden md:block bg-[#2E1A05]/95 border-b border-[#A66B2E]/35 px-6 py-3 sticky top-0 z-20 shadow-md">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-11 h-8 object-contain shrink-0 drop-shadow-sm"
            />
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-black text-[#FFF5E1] leading-tight truncate">
                {pgBrand}
              </h1>
              <p className="text-[11px] text-[#D1A450] font-mono">
                +91 {resident?.phone || currentUser?.phone}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Desktop Tabs */}
            <div className="hidden md:flex items-center bg-[#5C3311]/70 border border-[#A66B2E]/40 rounded-xl p-1 gap-1">
              {(
                [
                  { id: 'overview', label: 'Home' },
                  { id: 'room', label: 'My Room' },
                  { id: 'payments', label: 'Payments' },
                  { id: 'notices', label: `Notices${unreadNotifs ? ` (${unreadNotifs})` : ''}` },
                  { id: 'complaints', label: 'Complaints' },
                  { id: 'profile', label: 'Profile' },
                ] as { id: ActiveTab; label: string }[]
              ).map((t) => (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition ${
                    activeTab === t.id
                      ? 'bg-gradient-to-r from-[#F2D7A4] to-[#D1A450] text-[#2E1A05]'
                      : 'text-[#F2D7A4] hover:text-[#FFF5E1]'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Bell Shortcut on Mobile */}
            <button
              onClick={() => setActiveTab('notices')}
              className="md:hidden relative p-2 rounded-xl bg-[#5C3311]/80 border border-[#A66B2E]/45 text-[#FFF5E1]"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4 text-[#D1A450]" />
              {unreadNotifs > 0 && (
                <span className="absolute -top-1 -right-1 min-w-[16px] h-[16px] px-1 rounded-full bg-[#FF3B4E] text-white text-[9px] font-black flex items-center justify-center">
                  {unreadNotifs}
                </span>
              )}
            </button>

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
        {/* TAB 1: HOME OVERVIEW (All Modules Connected)                */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'overview' && (
          <>
            {/* Welcome Greeting Card with Luxury Lounge Cover */}
            <div className="relative overflow-hidden rounded-3xl border border-[#D1A450]/45 p-5 sm:p-6 text-[#FFF5E1] shadow-xl">
              <img
                src={bannerLounge}
                alt="PG Lounge"
                className="absolute inset-0 w-full h-full object-cover object-center opacity-55 pointer-events-none select-none"
              />
              <div className="absolute inset-0 bg-gradient-to-br from-[#2E1A05]/95 via-[#2E1A05]/85 to-[#5C3311]/70 pointer-events-none" />

              <div className="relative z-10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  {avatarPhoto ? (
                    <img
                      src={avatarPhoto}
                      alt={displayName}
                      style={{ width: 56, height: 56, minWidth: 56, minHeight: 56 }}
                      className="w-14 h-14 rounded-full object-cover object-top border-2 border-[#D1A450] shadow-md shrink-0"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-full bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] flex items-center justify-center text-lg font-black shrink-0 shadow-lg">
                      {displayName[0].toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <h2 className="text-lg sm:text-xl font-black text-[#FFF5E1] truncate">
                      Hello, {displayName.split(' ')[0]}!
                    </h2>
                    <p className="text-xs text-[#F2D7A4] truncate">
                      {resident
                        ? `Room ${resident.room_number} • ${resident.bed_label}`
                        : 'Welcome to your PG Dashboard'}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 inline-flex items-center gap-1.5 bg-emerald-500/20 text-emerald-300 border border-emerald-400/40 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase">
                  ● Active
                </span>
              </div>
            </div>

            {/* Monthly Rent Card */}
            <div className="gform-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-2xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-[#D1A450] flex items-center justify-center shrink-0">
                  <IndianRupee className="w-6 h-6" />
                </div>
                <div>
                  <span className="text-[11px] font-bold text-[#F2D7A4] block">Monthly Rent</span>
                  <div className="flex items-center gap-2 mt-0.5">
                    <span className="text-2xl font-black text-[#FFF5E1]">
                      {formatCurrency(monthlyRentDisplay)}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                        rentInfo?.isPaidThisMonth
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border-rose-200'
                      }`}
                    >
                      {rentInfo?.isPaidThisMonth ? 'Paid' : 'Pending'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#D1A450] mt-0.5">
                    Due Date: {rentInfo?.nextDueDate || `5 ${pgDataService.getCurrentMonthLabel()}`}
                  </p>
                </div>
              </div>

              <button
                onClick={() =>
                  rentInfo?.isPaidThisMonth ? setActiveTab('payments') : handleQuickPayMonthlyRent()
                }
                className="w-full sm:w-auto px-5 py-3 rounded-2xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 text-[#2E1A05] font-black text-xs transition shadow-lg flex items-center justify-center gap-2"
              >
                <CreditCard className="w-4 h-4" />
                <span>{rentInfo?.isPaidThisMonth ? 'View Receipts' : 'Pay Rent'}</span>
              </button>
            </div>

            {/* 4 Quick Module Tiles (My Room / Payments / Notices / Complaints) */}
            <div className="grid grid-cols-4 gap-2.5 sm:gap-4">
              {[
                { id: 'room', label: 'My Room', icon: Bed, badge: 0 },
                { id: 'payments', label: 'Payments', icon: CreditCard, badge: pendingRequests.length },
                { id: 'notices', label: 'Notices', icon: Megaphone, badge: unreadNotifs },
                {
                  id: 'complaints',
                  label: 'Complaints',
                  icon: Wrench,
                  badge: complaints.filter((c) => c.status !== 'Resolved').length,
                },
              ].map((tile) => {
                const Icon = tile.icon;
                return (
                  <button
                    key={tile.id}
                    onClick={() => setActiveTab(tile.id as ActiveTab)}
                    className="relative gform-card p-3 sm:p-4 flex flex-col items-center justify-center gap-2 hover:border-[#D1A450] active:scale-[0.97] transition text-center"
                  >
                    <div className="w-10 h-10 rounded-xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-[#D1A450] flex items-center justify-center">
                      <Icon className="w-5 h-5" />
                    </div>
                    <span className="text-[11px] sm:text-xs font-extrabold text-[#FFF5E1] leading-tight">
                      {tile.label}
                    </span>
                    {tile.badge > 0 && (
                      <span className="absolute top-2 right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B4E] text-white text-[10px] font-black flex items-center justify-center">
                        {tile.badge}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Upcoming Events Card */}
            <div className="gform-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-[#D1A450]" />
                  <span>Upcoming Events</span>
                </h3>
                <button
                  onClick={() => setActiveTab('payments')}
                  className="text-xs font-bold text-[#D1A450] hover:text-[#FFF5E1] flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                onClick={() => setActiveTab('payments')}
                className="w-full text-left p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 hover:border-[#D1A450] flex items-center justify-between gap-3 transition"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 flex flex-col items-center justify-center shrink-0">
                    <span className="text-[9px] font-extrabold uppercase text-[#D1A450]">DUE</span>
                    <span className="text-sm font-black text-[#FFF5E1] leading-none">
                      {rentInfo?.billingCycleDay || 5}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs font-black text-[#FFF5E1]">Rent Due Date</p>
                    <p className="text-[11px] text-[#F2D7A4]">
                      {rentInfo?.isPaidThisMonth
                        ? `Paid for this month • Next due ${rentInfo.nextDueDate}`
                        : `Please pay ${formatCurrency(monthlyRentDisplay)} before ${rentInfo?.nextDueDate || 'due date'}.`}
                    </p>
                  </div>
                </div>
                <ArrowRight className="w-4 h-4 text-[#D1A450] shrink-0" />
              </button>
            </div>

            {/* Recent Activity Feed */}
            <div className="gform-card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-black text-[#FFF5E1] flex items-center gap-2">
                  <Clock className="w-4 h-4 text-[#D1A450]" />
                  <span>Recent Activity</span>
                </h3>
                <button
                  onClick={() => setActiveTab('notices')}
                  className="text-xs font-bold text-[#D1A450] hover:text-[#FFF5E1] flex items-center gap-1"
                >
                  <span>View All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

              <div className="space-y-2.5">
                {notifications.slice(0, 3).map((n) => (
                  <div
                    key={n.id}
                    onClick={() => setActiveTab('notices')}
                    className="cursor-pointer p-3 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 hover:border-[#D1A450] flex items-center justify-between gap-3 transition"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-[#5C3311] text-[#D1A450] flex items-center justify-center shrink-0">
                        {n.type === 'payment_confirmation' ? (
                          <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                        ) : n.type === 'emergency' ? (
                          <AlertTriangle className="w-4 h-4 text-rose-300" />
                        ) : (
                          <Bell className="w-4 h-4" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#FFF5E1] truncate">{n.title}</p>
                        <p className="text-[11px] text-[#F2D7A4] truncate">{n.created_at}</p>
                      </div>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-[#5C3311] text-[#F2D7A4] border border-[#A66B2E]/40 shrink-0">
                      {n.type === 'payment_confirmation' ? 'Success' : 'Update'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* MODULE 2: MY ROOM                                           */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'room' && (
          <div className="space-y-4">
            <button
              onClick={() => setActiveTab('overview')}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#D1A450] hover:text-[#FFF5E1]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Home</span>
            </button>

            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-black text-[#FFF5E1] flex items-center gap-2">
                    <Bed className="w-5 h-5 text-[#D1A450]" />
                    <span>My Room &amp; Stay Details</span>
                  </h2>
                  <p className="text-xs text-[#F2D7A4] mt-0.5">{pgBrand}</p>
                </div>
                <button
                  onClick={() => setShowRoomChangeModal(true)}
                  className="px-3.5 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md shrink-0"
                >
                  Request Room Change
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Room &amp; Floor</span>
                  <span className="text-base font-black text-[#FFF5E1] mt-0.5 block">
                    Room {resident?.room_number || 'Allotted'}
                  </span>
                  <span className="text-[11px] text-[#F2D7A4]">
                    Floor {roomDetails ? roomDetails.floor : 1}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40">
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Bed Number</span>
                  <span className="text-base font-black text-[#FFF5E1] mt-0.5 block">
                    {resident?.bed_label || 'Bed A'}
                  </span>
                  <span className="text-[11px] text-[#F2D7A4]">
                    {roomDetails?.sharing_type || '2-Sharing AC'}
                  </span>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 col-span-2 sm:col-span-1">
                  <span className="text-[10px] font-bold uppercase text-[#D1A450] block">
                    Joining &amp; Stay Duration
                  </span>
                  <span className="text-base font-black text-[#FFF5E1] mt-0.5 block">
                    {stayDuration}
                  </span>
                  <span className="text-[11px] text-[#F2D7A4]">
                    Joined: {resident?.checkin_date || 'Verified Resident'}
                  </span>
                </div>
              </div>

              {/* Room Facilities */}
              <div className="space-y-2">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#D1A450]">
                  Room Facilities
                </h3>
                <div className="flex flex-wrap gap-2">
                  {[
                    roomDetails?.category || 'AC Room',
                    'High-Speed Wi-Fi',
                    'Study Desk & Chair',
                    'Personal Wardrobe',
                    'Attached Bathroom',
                    'Daily Housekeeping',
                    '24×7 Power Backup',
                  ].map((fac) => (
                    <span
                      key={fac}
                      className="px-3 py-1.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-xs font-bold text-[#F2D7A4] flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3 h-3 text-[#D1A450]" />
                      {fac}
                    </span>
                  ))}
                </div>
              </div>

              {/* Roommates Basic Information */}
              <div className="space-y-2.5 pt-2 border-t border-[#A66B2E]/35">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#D1A450] flex items-center gap-1.5">
                  <Users className="w-4 h-4" />
                  <span>Roommates ({roommates.length})</span>
                </h3>
                {roommates.length === 0 ? (
                  <p className="text-xs text-[#F2D7A4]/85 bg-[#2E1A05]/65 p-3.5 rounded-2xl border border-[#A66B2E]/35">
                    No other roommates currently listed in your room.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {roommates.map((rm) => (
                      <div
                        key={rm.id}
                        className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex items-center gap-3"
                      >
                        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black flex items-center justify-center text-sm shrink-0">
                          {rm.full_name[0]}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-black text-[#FFF5E1] truncate">{rm.full_name}</p>
                          <p className="text-[11px] text-[#D1A450] font-bold">{rm.bed_label}</p>
                          <p className="text-[11px] text-[#F2D7A4] truncate">{rm.college_or_company}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Room Change Request History */}
              {roomChangeReqs.length > 0 && (
                <div className="space-y-2 pt-2 border-t border-[#A66B2E]/35">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#D1A450]">
                    My Room Change Requests
                  </h3>
                  {roomChangeReqs.map((req) => (
                    <div
                      key={req.id}
                      className="p-3 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex items-center justify-between gap-2 text-xs"
                    >
                      <div>
                        <p className="font-bold text-[#FFF5E1]">
                          Room {req.current_room} → {req.preferred_type}
                        </p>
                        <p className="text-[11px] text-[#F2D7A4]">{req.reason}</p>
                      </div>
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-[#F2D7A4] border border-[#D1A450]/45">
                        {req.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* MODULE 3: PAYMENTS & RENT                                   */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'payments' && (
          <div className="space-y-4">
            {/* Rent Breakdown: Monthly Rent, Security Deposit, Extra Charges */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="gform-card p-4">
                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Monthly Rent</span>
                <span className="text-lg font-black text-[#FFF5E1] mt-1 block">
                  {formatCurrency(monthlyRentDisplay)}
                </span>
              </div>
              <div className="gform-card p-4">
                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Security Deposit</span>
                <span className="text-lg font-black text-[#FFF5E1] mt-1 block">
                  {formatCurrency(securityDepositDisplay)}
                </span>
              </div>
              <div className="gform-card p-4">
                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Electricity / Laundry</span>
                <span className="text-lg font-black text-[#FFF5E1] mt-1 block">
                  {formatCurrency((extraCharges.electricity || 0) + (extraCharges.laundry || 0))}
                </span>
              </div>
              <div className="gform-card p-4">
                <span className="text-[10px] font-bold uppercase text-[#D1A450] block">Next Due Date</span>
                <span className="text-sm font-black text-[#FFF5E1] mt-1.5 block">
                  {rentInfo?.nextDueDate || `5 ${pgDataService.getCurrentMonthLabel()}`}
                </span>
              </div>
            </div>

            {/* Pending Dues & Owner Payment Requests */}
            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-base font-black text-[#FFF5E1] flex items-center gap-2">
                  <IndianRupee className="w-5 h-5 text-[#D1A450]" />
                  <span>Pending Dues &amp; Requests</span>
                </h2>
                {!rentInfo?.isPaidThisMonth && pendingRequests.length === 0 && (
                  <button
                    onClick={handleQuickPayMonthlyRent}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
                  >
                    Pay {formatCurrency(monthlyRentDisplay)}
                  </button>
                )}
              </div>

              {pendingRequests.length === 0 ? (
                <div className="p-5 rounded-2xl bg-[#2E1A05]/65 border border-[#A66B2E]/35 text-xs text-[#F2D7A4] flex items-center gap-2.5">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <span>
                    {rentInfo?.isPaidThisMonth
                      ? `All dues cleared for ${pgDataService.getCurrentMonthLabel()}!`
                      : 'No pending payment requests from PG Owner yet.'}
                  </span>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 rounded-2xl bg-[#2E1A05]/80 border border-[#D1A450]/45 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-lg font-black text-[#FFF5E1]">
                            {formatCurrency(req.amount)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#5C3311] text-[#F2D7A4]">
                            {req.billing_month}
                          </span>
                        </div>
                        <p className="text-xs text-[#F2D7A4] mt-0.5">{req.note}</p>
                        <p className="text-[11px] text-[#D1A450] mt-0.5">Due: {req.due_date}</p>
                      </div>
                      <button
                        onClick={() => setPayingRequest(req)}
                        className="px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md flex items-center justify-center gap-1.5"
                      >
                        <CreditCard className="w-4 h-4" />
                        <span>Pay Online</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Payment History & Download Receipts */}
            <div className="gform-card p-5 sm:p-6 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-black text-[#FFF5E1]">Payment History &amp; Receipts</h3>
                <span className="text-[11px] font-bold text-emerald-300">
                  Total Paid:{' '}
                  {formatCurrency(
                    myUpiHistory
                      .filter((p) => p.status === 'Verified')
                      .reduce((s, p) => s + Number(p.amount || 0), 0) +
                      paidRequests.reduce((s, r) => s + Number(r.amount || 0), 0)
                  )}
                </span>
              </div>

              {myUpiHistory.length === 0 && paidRequests.length === 0 ? (
                <p className="text-xs text-[#F2D7A4]/80">
                  Your submitted rent payments, verification status &amp; downloadable receipts will appear here.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {myUpiHistory.map((p) => (
                    <div
                      key={p.id}
                      className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="flex items-start gap-3">
                        {p.screenshot_data && (
                          <a href={p.screenshot_data} target="_blank" rel="noreferrer" className="shrink-0">
                            <img
                              src={p.screenshot_data}
                              alt="Payment Receipt"
                              className="w-11 h-11 rounded-xl object-cover border border-[#D1A450]/50"
                            />
                          </a>
                        )}
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-sm font-black text-[#FFF5E1]">
                              {formatCurrency(p.amount)}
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
                              {p.status === 'Verified' ? 'Verified & Paid' : p.status}
                            </span>
                            <span className="text-[11px] text-[#D1A450] font-semibold">
                              {p.billing_month}
                            </span>
                          </div>
                          <p className="text-[11px] text-[#F2D7A4] mt-0.5 font-mono">
                            UTR: {p.utr_number} • {p.verified_at ? `Verified ${p.verified_at}` : `Submitted ${p.submitted_at}`}
                          </p>
                        </div>
                      </div>

                      {p.status === 'Verified' && (
                        <button
                          onClick={() =>
                            handleDownloadReceipt({
                              id: p.id,
                              resident_id: resident?.id || '',
                              resident_phone: p.resident_phone,
                              resident_name: p.resident_name,
                              room_number: p.room_number,
                              amount: p.amount,
                              billing_month: p.billing_month,
                              billing_month_key: '',
                              due_date: '',
                              note: 'Verified UPI Payment',
                              status: 'paid',
                              created_at: p.submitted_at,
                              paid_at: p.verified_at || p.submitted_at,
                              payment_ref: p.utr_number,
                            })
                          }
                          className="px-3.5 py-2 rounded-xl bg-[#5C3311] hover:bg-[#A66B2E]/60 border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-xs flex items-center justify-center gap-1.5 transition shrink-0"
                        >
                          <Download className="w-3.5 h-3.5 text-[#D1A450]" />
                          <span>Download Receipt</span>
                        </button>
                      )}
                    </div>
                  ))}

                  {paidRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-3.5 rounded-2xl bg-[#2E1A05]/75 border border-[#A66B2E]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-black text-[#FFF5E1]">
                            {formatCurrency(req.amount)}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Paid
                          </span>
                          <span className="text-[11px] text-[#D1A450] font-semibold">
                            {req.billing_month}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#F2D7A4] mt-0.5">
                          Paid on {req.paid_at || req.created_at} • Ref: {req.payment_ref || 'Online'}
                        </p>
                      </div>
                      <button
                        onClick={() => handleDownloadReceipt(req)}
                        className="px-3.5 py-2 rounded-xl bg-[#5C3311] hover:bg-[#A66B2E]/60 border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-xs flex items-center justify-center gap-1.5 transition shrink-0"
                      >
                        <Download className="w-3.5 h-3.5 text-[#D1A450]" />
                        <span>Download Receipt</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* MODULE 5: NOTIFICATIONS & ANNOUNCEMENTS (FIREBASE / PUSH)   */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'notices' && (
          <div className="space-y-4">
            {/* Firebase / Push Notification Activation Banner */}
            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-[#D1A450] flex items-center justify-center shrink-0">
                  <BellRing className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-sm font-black text-[#FFF5E1]">
                    {pushPerm === 'granted'
                      ? 'Live Push Notifications Active'
                      : 'Enable Push Notifications'}
                  </h2>
                  <p className="text-[11px] text-[#F2D7A4]">
                    {isFirebaseConfigured() ? 'Firebase Cloud Messaging' : 'Instant Push Alerts'} •
                    Rent reminders, payment confirmations, maintenance &amp; emergency alerts
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {pushPerm !== 'granted' && (
                  <button
                    onClick={handleEnablePush}
                    className="px-4 py-2 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-md"
                  >
                    Enable Alerts
                  </button>
                )}
                {unreadNotifs > 0 && (
                  <button
                    onClick={handleMarkAllRead}
                    className="px-3.5 py-2 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs"
                  >
                    Mark All Read
                  </button>
                )}
              </div>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'all', label: 'All' },
                { id: 'rent_reminder', label: 'Rent Reminders' },
                { id: 'payment_confirmation', label: 'Payments' },
                { id: 'notice', label: 'Notices' },
                { id: 'maintenance', label: 'Maintenance' },
                { id: 'complaint_update', label: 'Complaints' },
                { id: 'emergency', label: 'Emergency' },
              ].map((f) => (
                <button
                  key={f.id}
                  onClick={() => setNoticeFilter(f.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    noticeFilter === f.id
                      ? 'bg-gradient-to-r from-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent'
                      : 'bg-[#2E1A05]/75 text-[#F2D7A4] border-[#A66B2E]/40'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {/* Notification History List */}
            <div className="space-y-2.5">
              {filteredNotices.length === 0 ? (
                <div className="gform-card p-8 text-center text-xs text-[#F2D7A4]">
                  No notifications in this category yet.
                </div>
              ) : (
                filteredNotices.map((n) => (
                  <div
                    key={n.id}
                    className={`gform-card p-4 flex items-start gap-3 ${
                      !n.read ? 'border-[#D1A450]/70' : ''
                    }`}
                  >
                    <div className="w-9 h-9 rounded-xl bg-[#2E1A05]/85 border border-[#A66B2E]/45 text-[#D1A450] flex items-center justify-center shrink-0 mt-0.5">
                      {n.type === 'emergency' ? (
                        <AlertTriangle className="w-4 h-4 text-rose-300" />
                      ) : n.type === 'payment_confirmation' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                      ) : (
                        <Megaphone className="w-4 h-4" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-black text-[#FFF5E1]">{n.title}</p>
                        <span className="text-[10px] text-[#D1A450] shrink-0">{n.created_at}</span>
                      </div>
                      <p className="text-xs text-[#F2D7A4] mt-1 leading-relaxed">{n.message}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* MODULE 4: COMPLAINTS & MAINTENANCE                          */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'complaints' && (
          <div className="space-y-4">
            {/* Submit New Complaint Form */}
            <form
              onSubmit={handleSubmitComplaint}
              className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-4"
            >
              <h2 className="text-base font-black text-[#FFF5E1] flex items-center gap-2">
                <Wrench className="w-5 h-5 text-[#D1A450]" />
                <span>Submit Maintenance Complaint</span>
              </h2>

              {/* Category Chips */}
              <div>
                <label className="block text-xs font-bold text-[#F2D7A4] mb-1.5">
                  Select Category
                </label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                  {COMPLAINT_CATEGORIES.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setCmpCategory(cat)}
                      className={`py-2 px-2 rounded-xl text-[11px] font-bold border transition ${
                        cmpCategory === cat
                          ? 'bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] border-transparent'
                          : 'bg-[#2E1A05]/80 text-[#F2D7A4] border-[#A66B2E]/45'
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Issue Title</label>
                  <input
                    type="text"
                    value={cmpTitle}
                    onChange={(e) => setCmpTitle(e.target.value)}
                    placeholder={`e.g. ${cmpCategory} not working properly`}
                    className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Attach Photo (Optional)
                  </label>
                  <label className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-dashed border-[#D1A450]/50 text-xs font-bold text-[#F2D7A4] cursor-pointer hover:border-[#D1A450]">
                    <Camera className="w-4 h-4 text-[#D1A450]" />
                    <span>{cmpImage ? 'Photo Attached ✓' : 'Upload Issue Photo'}</span>
                    <input type="file" accept="image/*" onChange={handleComplaintImage} className="hidden" />
                  </label>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                  Describe the Issue <span className="text-[#D1A450]">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={cmpDesc}
                  onChange={(e) => setCmpDesc(e.target.value)}
                  placeholder="Provide room details and what needs fixing..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-xs"
                />
              </div>

              {cmpImage && (
                <div className="relative inline-block">
                  <img
                    src={cmpImage}
                    alt="Complaint Preview"
                    className="h-24 rounded-xl border border-[#D1A450]/50 object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setCmpImage('')}
                    className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg"
              >
                Submit Complaint
              </button>
            </form>

            {/* Complaint Tracker List */}
            <div className="space-y-3">
              <h3 className="text-sm font-black text-[#FFF5E1]">
                My Complaints ({complaints.length})
              </h3>

              {complaints.length === 0 ? (
                <div className="gform-card p-6 text-center text-xs text-[#F2D7A4]">
                  No complaints submitted yet.
                </div>
              ) : (
                complaints.map((c) => (
                  <div key={c.id} className="gform-card p-4 sm:p-5 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#2E1A05] text-[#D1A450] border border-[#A66B2E]/50">
                            {c.category}
                          </span>
                          <h4 className="text-sm font-black text-[#FFF5E1]">{c.title}</h4>
                        </div>
                        <p className="text-xs text-[#F2D7A4] mt-1">{c.description}</p>
                        <p className="text-[10px] text-[#D1A450] mt-1">
                          Room {c.room_number} • Logged {c.created_at}
                        </p>
                      </div>
                      <span
                        className={`shrink-0 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold uppercase border ${
                          c.status === 'Resolved'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : c.status === 'In Progress'
                            ? 'bg-blue-50 text-blue-700 border-blue-200'
                            : 'bg-amber-50 text-amber-700 border-amber-200'
                        }`}
                      >
                        {c.status}
                      </span>
                    </div>

                    {c.image_data && (
                      <img
                        src={c.image_data}
                        alt="Issue"
                        className="h-28 rounded-xl border border-[#A66B2E]/45 object-cover"
                      />
                    )}

                    {c.admin_response && (
                      <div className="p-3 rounded-xl bg-[#2E1A05]/80 border border-[#D1A450]/40 text-xs">
                        <span className="text-[10px] font-extrabold uppercase text-[#D1A450] block">
                          Management Response
                        </span>
                        <p className="text-[#FFF5E1] mt-0.5">{c.admin_response}</p>
                      </div>
                    )}

                    {/* Reopen & Rate Resolution */}
                    {c.status === 'Resolved' && (
                      <div className="pt-2 border-t border-[#A66B2E]/35 flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-1.5">
                          <span className="text-[11px] font-bold text-[#F2D7A4]">Rate Resolution:</span>
                          {[1, 2, 3, 4, 5].map((star) => (
                            <button
                              key={star}
                              type="button"
                              onClick={() => handleRateComplaint(c.id, star)}
                              className="p-0.5"
                            >
                              <Star
                                className={`w-4 h-4 ${
                                  (c.rating || 0) >= star
                                    ? 'fill-[#D1A450] text-[#D1A450]'
                                    : 'text-[#F2D7A4]/40'
                                }`}
                              />
                            </button>
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleReopenComplaint(c.id)}
                          className="px-3 py-1.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/50 text-[#F2D7A4] hover:text-white text-[11px] font-bold flex items-center gap-1"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Reopen</span>
                        </button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* ═══════════════════════════════════════════════════════════ */}
        {/* MODULE 1: MY PROFILE                                        */}
        {/* ═══════════════════════════════════════════════════════════ */}
        {activeTab === 'profile' && (
          <div className="space-y-4">
            <div className="gform-card border-t-[6px] border-t-[#D1A450] p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <label className="relative cursor-pointer group shrink-0">
                    {avatarPhoto ? (
                      <img
                        src={avatarPhoto}
                        alt={displayName}
                        style={{ width: 64, height: 64, minWidth: 64, minHeight: 64 }}
                        className="w-16 h-16 rounded-2xl object-cover object-top border-2 border-[#D1A450]"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-2xl flex items-center justify-center shadow-lg">
                        {displayName[0].toUpperCase()}
                      </div>
                    )}
                    <span className="absolute -bottom-1 -right-1 w-6 h-6 rounded-full bg-[#2E1A05] border border-[#D1A450] text-[#D1A450] flex items-center justify-center">
                      <Camera className="w-3 h-3" />
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleProfilePhotoUpload}
                      className="hidden"
                    />
                  </label>
                  <div className="min-w-0">
                    <h2 className="text-lg font-black text-[#FFF5E1] truncate">{displayName}</h2>
                    <p className="text-xs text-[#F2D7A4] font-mono">
                      +91 {resident?.phone || currentUser?.phone}
                    </p>
                    {resident?.email && (
                      <p className="text-[11px] text-[#D1A450] truncate">{resident.email}</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => setEditingProfile(!editingProfile)}
                    className="px-3.5 py-2 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#D1A450]/45 text-[#F2D7A4] font-bold text-xs transition"
                  >
                    {editingProfile ? 'Cancel' : 'Edit Profile'}
                  </button>
                  <button
                    onClick={() => setShowPasswordModal(true)}
                    className="px-3.5 py-2 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/45 text-[#FFF5E1] font-bold text-xs flex items-center gap-1.5 transition"
                  >
                    <KeyRound className="w-3.5 h-3.5 text-[#D1A450]" />
                    <span>Password</span>
                  </button>
                </div>
              </div>

              {editingProfile ? (
                <form onSubmit={handleSaveProfile} className="space-y-3.5 pt-2 border-t border-[#A66B2E]/35">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Email Address</label>
                      <input
                        type="email"
                        value={editEmail}
                        onChange={(e) => setEditEmail(e.target.value)}
                        placeholder="you@example.com"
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
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Permanent Address</label>
                    <input
                      type="text"
                      value={editAddress}
                      onChange={(e) => setEditAddress(e.target.value)}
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
                      <Briefcase className="w-3.5 h-3.5" /> College / Workplace
                    </span>
                    <p className="font-bold text-[#FFF5E1]">{resident?.college_or_company || 'Resident'}</p>
                    <p className="text-[#F2D7A4]">
                      {resident?.gender || 'Active'} • {resident?.dob_or_age || 'Verified'}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> Permanent Address
                    </span>
                    <p className="font-bold text-[#FFF5E1]">
                      {resident?.permanent_address || 'Provided at check-in'}
                    </p>
                    <p className="text-[#F2D7A4]">{resident?.city_state || ''}</p>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-1">
                    <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5" /> Emergency Contact
                    </span>
                    <p className="font-bold text-[#FFF5E1]">
                      {resident?.emergency_contact_name || 'Guardian'} ({resident?.emergency_relation || 'Family'})
                    </p>
                    <p className="text-[#F2D7A4] font-mono">
                      +91 {resident?.emergency_contact_phone || currentUser?.phone}
                    </p>
                  </div>

                  <div className="sm:col-span-2 p-3.5 rounded-2xl bg-[#2E1A05]/70 border border-[#A66B2E]/35 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <span className="text-[10px] font-bold uppercase text-[#D1A450] flex items-center gap-1">
                          <ShieldCheck className="w-3.5 h-3.5" /> ID Proof &amp; Uploaded Documents
                        </span>
                        <p className="font-bold text-[#FFF5E1] mt-0.5">
                          {resident ? `${resident.id_proof_type}: ${resident.id_proof_number}` : 'Verified KYC'}
                        </p>
                      </div>
                      {resident && (
                        <label className="px-3 py-1.5 rounded-xl bg-[#5C3311] border border-[#D1A450]/45 text-[#FFF5E1] font-bold text-[11px] flex items-center gap-1.5 cursor-pointer shrink-0">
                          <FileUp className="w-3.5 h-3.5 text-[#D1A450]" />
                          <span>Upload Doc</span>
                          <input type="file" onChange={handleDocumentUpload} className="hidden" />
                        </label>
                      )}
                    </div>

                    {resident?.documents && resident.documents.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {resident.documents.map((d) => (
                          <span
                            key={d.id}
                            className="px-2.5 py-1 rounded-lg bg-[#5C3311]/80 border border-[#A66B2E]/45 text-[11px] text-[#F2D7A4]"
                          >
                            {d.name} ({d.uploaded_at})
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2">
                      <AadhaarUploadVerifier
                        compact
                        expectedName={displayName}
                        phone={resident?.phone || currentUser?.phone}
                        initialResult={(() => {
                          try {
                            const p = (resident?.phone || currentUser?.phone || '').replace(/\D/g, '').slice(-10);
                            if (!p) return null;
                            const raw = localStorage.getItem(`pg_mate_aadhaar_kyc_${p}`);
                            return raw ? (JSON.parse(raw) as AadhaarVerificationResult) : null;
                          } catch {
                            return null;
                          }
                        })()}
                        onResult={async ({ file, result }) => {
                          const p = (resident?.phone || currentUser?.phone || '').replace(/\D/g, '').slice(-10);
                          if (p) {
                            try {
                              localStorage.setItem(`pg_mate_aadhaar_kyc_${p}`, JSON.stringify(result));
                            } catch {
                              // ignore storage quota errors
                            }
                          }
                          let uploadedUrl = '';
                          try {
                            uploadedUrl = await uploadToCloudinary(file, 'pg-mate/documents');
                            if (resident) {
                              const existing = resident.documents || [];
                              pgDataService.updateResidentProfile(resident.id, {
                                documents: [
                                  {
                                    id: `doc-${Date.now()}`,
                                    name: result.verified ? `Aadhaar (UIDAI Verified) - ${file.name}` : file.name,
                                    type: 'Aadhaar',
                                    data_url: uploadedUrl,
                                    uploaded_at: new Date().toLocaleDateString('en-GB', {
                                      day: '2-digit',
                                      month: 'short',
                                      year: 'numeric',
                                    }),
                                  },
                                  ...existing,
                                ],
                              });
                              loadData();
                            }
                          } catch {
                            // non-blocking
                          }
                          if (p) {
                            apiRequest('/aadhaar/records', {
                              method: 'POST',
                              body: JSON.stringify({
                                phone: p,
                                resident_name: displayName,
                                file_name: file.name,
                                file_type: result.fileType,
                                document_url: uploadedUrl || undefined,
                                verification: result,
                              }),
                            }).catch(() => {});
                          }
                          showNotice(
                            result.verified
                              ? 'Aadhaar verified against UIDAI digital signature!'
                              : result.message
                          );
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Sign Out Card */}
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

      {/* Floating Pill Mobile Bottom Navigation Bar (5 Tabs: Home, Payments, Notices, Complaints, Profile Avatar) */}
      <div
        className="md:hidden fixed bottom-3 left-3 right-3 z-30 flex justify-center pointer-events-none"
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <nav className="pointer-events-auto w-full max-w-md rounded-full bg-[#FFF5E1]/95 backdrop-blur-xl border border-[#D1A450]/55 px-2 py-1.5 flex items-center justify-between shadow-[0_12px_34px_rgba(20,10,2,0.55),0_2px_10px_rgba(209,164,80,0.25)]">
          {[
            { id: 'overview', label: 'Home', icon: Home, badge: 0 },
            { id: 'payments', label: 'Payments', icon: CreditCard, badge: pendingRequests.length },
            { id: 'notices', label: 'Notices', icon: Bell, badge: unreadNotifs },
            { id: 'complaints', label: 'Complaints', icon: Wrench, badge: 0 },
          ].map((item) => {
            const Icon = item.icon;
            const active =
              activeTab === item.id || (item.id === 'overview' && activeTab === 'room');
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id as ActiveTab)}
                aria-label={item.label}
                className={`relative flex items-center justify-center h-11 px-3.5 rounded-full transition-all duration-200 ${
                  active
                    ? 'bg-[#F2D7A4]/70 text-[#2E1A05] shadow-inner'
                    : 'text-[#2E1A05]/80 hover:text-[#2E1A05]'
                }`}
              >
                <div className="relative">
                  <Icon size={22} strokeWidth={active ? 2.5 : 2.1} />
                  {item.badge > 0 && (
                    <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B4E] text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                      {item.badge}
                    </span>
                  )}
                </div>
              </button>
            );
          })}

          {/* Circular Profile Avatar */}
          <button
            onClick={() => setActiveTab('profile')}
            aria-label="My Profile"
            className={`flex items-center justify-center h-11 px-2.5 rounded-full transition-all duration-200 ${
              activeTab === 'profile' ? 'bg-[#F2D7A4]/70' : 'hover:bg-[#F2D7A4]/30'
            }`}
          >
            {avatarPhoto ? (
              <img
                src={avatarPhoto}
                alt={displayName}
                style={{ width: 32, height: 32, minWidth: 32, minHeight: 32 }}
                className={`w-8 h-8 rounded-full object-cover object-top ${
                  activeTab === 'profile'
                    ? 'ring-2 ring-[#2E1A05] ring-offset-1 ring-offset-[#FFF5E1]'
                    : 'ring-1 ring-[#A66B2E]/50'
                }`}
              />
            ) : (
              <div
                className={`w-8 h-8 rounded-full bg-gradient-to-br from-[#5C3311] via-[#A66B2E] to-[#D1A450] text-[#FFF5E1] font-black text-xs flex items-center justify-center shadow-sm transition ${
                  activeTab === 'profile'
                    ? 'ring-2 ring-[#2E1A05] ring-offset-1 ring-offset-[#FFF5E1]'
                    : 'ring-1 ring-[#A66B2E]/50'
                }`}
              >
                {displayName[0].toUpperCase()}
              </div>
            )}
          </button>
        </nav>
      </div>

      {/* PG Owner Payment QR Code Modal */}
      {payingRequest &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-5 sm:p-6 max-w-md w-full max-h-[90dvh] overflow-y-auto shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-base font-black text-[#FFF5E1] flex items-center gap-2">
                    <CreditCard className="w-5 h-5 text-[#D1A450]" />
                    <span>Scan PG Owner Payment QR</span>
                  </h3>
                  <p className="text-[11px] text-[#F2D7A4]">
                    {ownerQr?.pg_name || pgBrand} • {payingRequest.billing_month}
                  </p>
                </div>
                <button
                  onClick={() => setPayingRequest(null)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Amount & PG Owner QR Display */}
              <div className="p-4 rounded-2xl bg-[#2E1A05]/85 border border-[#D1A450]/45 text-center space-y-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-wider text-[#D1A450] block">
                    Payable Amount
                  </span>
                  <p className="text-2xl font-black text-[#FFF5E1]">
                    {formatCurrency(payingRequest.amount)}
                  </p>
                </div>

                {ownerQr?.qr_image_url ? (
                  <div className="space-y-2">
                    <div className="bg-white p-2.5 rounded-2xl inline-block shadow-md">
                      <img
                        src={ownerQr.qr_image_url}
                        alt="PG Owner Payment QR Code"
                        className="w-48 h-48 object-contain mx-auto"
                      />
                    </div>
                    <div>
                      <a
                        href={ownerQr.qr_image_url}
                        download="pg-owner-payment-qr.png"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C3311] border border-[#D1A450]/45 text-[11px] font-bold text-[#F2D7A4] hover:text-[#FFF5E1]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#D1A450]" />
                        <span>Save QR (Scan from Gallery in PhonePe / GPay)</span>
                      </a>
                    </div>
                  </div>
                ) : ownerQr?.upi_id ? (
                  <div className="space-y-2">
                    <div className="bg-white p-2.5 rounded-2xl inline-block shadow-md">
                      <img
                        src={`https://api.qrserver.com/v1/create-qr-code/?size=240x240&data=${encodeURIComponent(
                          `upi://pay?pa=${ownerQr.upi_id.trim()}&pn=${(ownerQr.pg_name || pgBrand).replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'PGMate'}${payingRequest.amount > 0 ? `&am=${Number(payingRequest.amount).toFixed(2)}` : ''}&cu=INR`
                        )}`}
                        alt="PG Owner UPI QR"
                        className="w-48 h-48 object-contain mx-auto"
                      />
                    </div>
                    <div>
                      <a
                        href={`https://api.qrserver.com/v1/create-qr-code/?size=480x480&data=${encodeURIComponent(
                          `upi://pay?pa=${ownerQr.upi_id.trim()}&pn=${(ownerQr.pg_name || pgBrand).replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'PGMate'}${payingRequest.amount > 0 ? `&am=${Number(payingRequest.amount).toFixed(2)}` : ''}&cu=INR`
                        )}`}
                        download="pg-owner-payment-qr.png"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#5C3311] border border-[#D1A450]/45 text-[11px] font-bold text-[#F2D7A4] hover:text-[#FFF5E1]"
                      >
                        <Download className="w-3.5 h-3.5 text-[#D1A450]" />
                        <span>Save QR (Scan from Gallery in PhonePe / GPay)</span>
                      </a>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 rounded-xl bg-[#5C3311]/50 border border-[#A66B2E]/45 text-xs text-[#F2D7A4]">
                    PG Owner has not uploaded a Payment QR code yet. Ask your PG Owner to add their UPI ID / QR in <strong>PG Operations → PGs &amp; UPI QR</strong>.
                  </div>
                )}

                {ownerQr?.upi_id && (
                  <div className="flex items-center justify-center gap-2 pt-1">
                    <span className="px-3 py-1 rounded-lg bg-[#5C3311] border border-[#A66B2E]/50 text-xs font-mono text-[#FFF5E1]">
                      {ownerQr.upi_id}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(ownerQr.upi_id || '');
                        setCopiedUpi(true);
                        setTimeout(() => setCopiedUpi(false), 2000);
                      }}
                      className="px-2.5 py-1 rounded-lg bg-[#D1A450] text-[#2E1A05] font-black text-[11px]"
                    >
                      {copiedUpi ? 'Copied ✓' : 'Copy UPI'}
                    </button>
                  </div>
                )}

                {ownerQr?.upi_id && (
                  <div className="space-y-1.5">
                    <a
                      href={`upi://pay?pa=${ownerQr.upi_id.trim()}&pn=${encodeURIComponent(
                        (ownerQr.pg_name || pgBrand).replace(/[^a-zA-Z0-9 ]/g, '').trim() || 'PGMate'
                      )}&cu=INR`}
                      className="w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs flex items-center justify-center gap-2 shadow-md"
                    >
                      <CreditCard className="w-4 h-4" />
                      <span>Open UPI App (GPay / PhonePe / Paytm)</span>
                    </a>
                    <p className="text-[10px] text-[#F2D7A4]/75">
                      Tip: If PhonePe blocks direct browser links for a personal UPI ID, tap <strong>Copy UPI</strong> or <strong>Save QR → Scan from Gallery</strong>.
                    </p>
                  </div>
                )}
              </div>

              {/* Submit UTR & Screenshot Proof for Owner Verification */}
              <form onSubmit={handleConfirmPayRequest} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    UPI UTR / Transaction Reference <span className="text-[#D1A450]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentRef}
                    onChange={(e) => setPaymentRef(e.target.value)}
                    placeholder="Enter 12-digit UTR number after paying"
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                  />
                </div>

                <div>
                  <label className="flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl bg-[#2E1A05]/80 border border-dashed border-[#D1A450]/50 text-xs font-bold text-[#F2D7A4] cursor-pointer">
                    <Camera className="w-4 h-4 text-[#D1A450]" />
                    <span>{paymentScreenshot ? 'Screenshot Attached ✓' : 'Upload Payment Screenshot (Optional)'}</span>
                    <input type="file" accept="image/*" onChange={handlePaymentScreenshot} className="hidden" />
                  </label>
                </div>

                <div className="flex items-center gap-2.5 pt-1">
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
                    Submit Payment Proof
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Room Change Request Modal */}
      {showRoomChangeModal &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-6 max-w-md w-full shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#FFF5E1]">Request Room Change</h3>
                <button
                  onClick={() => setShowRoomChangeModal(false)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleRoomChangeSubmit} className="space-y-3">
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">
                    Preferred Room Type
                  </label>
                  <select
                    value={preferredRoomType}
                    onChange={(e) => setPreferredRoomType(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1]"
                  >
                    <option value="Single Sharing AC">Single Sharing (AC)</option>
                    <option value="2-Sharing AC">2-Sharing (Double AC)</option>
                    <option value="3-Sharing Non-AC">3-Sharing (Triple)</option>
                    <option value="Deluxe Suite">Deluxe Room</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-[#F2D7A4] mb-1">Reason *</label>
                  <textarea
                    required
                    rows={3}
                    value={roomChangeReason}
                    onChange={(e) => setRoomChangeReason(e.target.value)}
                    placeholder="e.g. Prefer a quieter floor or single sharing room..."
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1] placeholder:text-[#F2D7A4]/45 focus:outline-none focus:border-[#D1A450]"
                  />
                </div>
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => setShowRoomChangeModal(false)}
                    className="flex-1 py-2.5 rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/45 text-[#F2D7A4] font-bold text-xs"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg"
                  >
                    Submit Request
                  </button>
                </div>
              </form>
            </div>
          </div>,
          document.body
        )}

      {/* Change Password Modal */}
      {showPasswordModal &&
        createPortal(
          <div className="fixed inset-0 z-[9990] flex items-center justify-center p-4 bg-black/70 backdrop-blur-xs">
            <div className="bg-gradient-to-b from-[#5C3311] to-[#2E1A05] border border-[#D1A450]/50 rounded-3xl p-6 max-w-sm w-full shadow-2xl space-y-4 text-[#FFF5E1] animate-scale-in">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-black text-[#FFF5E1]">Change Password</h3>
                <button
                  onClick={() => setShowPasswordModal(false)}
                  className="p-1.5 rounded-xl bg-[#2E1A05]/80 text-[#F2D7A4]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleChangePassword} className="space-y-3">
                <input
                  type="password"
                  required
                  value={oldPass}
                  onChange={(e) => setOldPass(e.target.value)}
                  placeholder="Current password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1]"
                />
                <input
                  type="password"
                  required
                  value={newPass}
                  onChange={(e) => setNewPass(e.target.value)}
                  placeholder="New password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1]"
                />
                <input
                  type="password"
                  required
                  value={confirmPass}
                  onChange={(e) => setConfirmPass(e.target.value)}
                  placeholder="Confirm new password"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#2E1A05] border border-[#A66B2E]/55 text-xs text-[#FFF5E1]"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 rounded-xl bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xs shadow-lg"
                >
                  Update Password
                </button>
              </form>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
