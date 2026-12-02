import React, { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { formatCurrency } from '../../lib/utils';
import {
  GraduationCap,
  Building,
  Bed,
  DoorOpen,
  Calendar,
  CheckCircle2,
  Clock,
  Phone,
  ShieldCheck,
  FileText,
  LogOut,
  AlertCircle,
  ExternalLink,
  MapPin,
  Sparkles,
  CreditCard,
  User,
  Wifi,
  Smartphone,
  HelpCircle,
} from 'lucide-react';

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();
  const [loading, setLoading] = useState(false);
  const [paySuccess, setPaySuccess] = useState(false);
  const [complaintSubmitted, setComplaintSubmitted] = useState(false);
  const [complaintText, setComplaintText] = useState('');
  const [showComplaintModal, setShowComplaintModal] = useState(false);

  useEffect(() => {
    if (!currentUser) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const handleSignOut = () => {
    authService.logout();
    navigate('/login');
  };

  const handlePayRent = () => {
    setPaySuccess(true);
    setTimeout(() => setPaySuccess(false), 3500);
  };

  const handleSendComplaint = (e: React.FormEvent) => {
    e.preventDefault();
    if (!complaintText) return;
    setComplaintSubmitted(true);
    setShowComplaintModal(false);
    setComplaintText('');
    setTimeout(() => setComplaintSubmitted(false), 3000);
  };

  return (
    <div className="min-h-[100dvh] pg-ambient-bg pb-16">
      {/* Top Header */}
      <header className="bg-white/80 backdrop-blur-xl border-b border-blue-200/70 px-4 md:px-6 py-3.5 sticky top-0 z-20 shadow-xs">
        <div className="max-w-4xl mx-auto flex items-center justify-between gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 bg-gradient-to-br from-amber-400 to-orange-600 rounded-2xl flex items-center justify-center text-[#4C1108] font-black text-sm shadow-md shrink-0">
              PM
            </div>
            <div className="min-w-0">
              <h1 className="text-sm sm:text-base font-extrabold text-slate-900 leading-tight truncate">
                {currentUser?.full_name || 'Resident Portal'}
              </h1>
              <p className="text-xs text-slate-500 font-mono">+91 {currentUser?.phone}</p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <Link
              to="/checkin"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold transition border border-blue-200"
            >
              <span>Scan QR Check-In</span>
            </Link>
            <button
              onClick={handleSignOut}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-600 text-slate-600 text-xs font-bold transition"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-4xl mx-auto px-4 pt-6 space-y-6">
        {paySuccess && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            <span>Rent payment of ₹9,500 successfully recorded via Instant UPI! Receipt generated.</span>
          </div>
        )}

        {complaintSubmitted && (
          <div className="p-4 bg-blue-50 border border-blue-200 text-blue-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-in fade-in">
            <CheckCircle2 className="w-5 h-5 text-blue-600 shrink-0" />
            <span>Maintenance request submitted to PG warden. Expected resolution: 24 hrs.</span>
          </div>
        )}

        {/* Resident Digital ID Card */}
        <div className="bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 rounded-3xl p-6 text-white shadow-xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
          
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center text-white text-xl font-black">
                {currentUser?.full_name ? currentUser.full_name[0] : 'R'}
              </div>
              <div>
                <div className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1">
                  ● Active Resident
                </div>
                <h2 className="text-xl font-black text-white">{currentUser?.full_name || 'Resident'}</h2>
                <p className="text-xs text-slate-300">Mobile: <span className="font-mono font-bold text-white">+91 {currentUser?.phone}</span></p>
              </div>
            </div>

            <div className="text-left sm:text-right">
              <span className="text-xs text-slate-400 block">Hostel & Campus:</span>
              <span className="text-sm font-bold text-white">{currentUser?.orgName || 'Hostel Accommodation'}</span>
            </div>
          </div>

          <div className="mt-6 pt-5 border-t border-white/10 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div>
              <span className="text-[11px] text-slate-400 block">Room Number</span>
              <span className="font-bold text-white text-sm">Room Allotted</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Bed Allocation</span>
              <span className="font-bold text-white text-sm">Active Resident</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">Admission Status</span>
              <span className="font-bold text-emerald-400 text-sm">Verified</span>
            </div>
            <div>
              <span className="text-[11px] text-slate-400 block">PG Support</span>
              <span className="font-bold text-white text-sm">Admission Desk</span>
            </div>
          </div>
        </div>

        {/* Rent & Dues Action Card */}
        <div className="bg-white rounded-3xl border border-slate-200/80 p-6 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-base font-extrabold text-slate-900">Current Month Rent (Nov 2026)</h3>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 uppercase">
                Due in 3 Days
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-1">
              Monthly rent includes High-Speed WiFi, 3-time meals, electricity & laundry.
            </p>
            <div className="text-2xl font-black text-slate-900 mt-2">₹9,500</div>
          </div>

          <div className="flex items-center gap-2.5 w-full sm:w-auto">
            <button
              onClick={handlePayRent}
              className="flex-1 sm:flex-none px-6 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-md shadow-blue-500/20 flex items-center justify-center gap-2"
            >
              <CreditCard className="w-4 h-4" />
              <span>Pay Online (UPI / Card)</span>
            </button>
          </div>
        </div>

        {/* Resident Utilities & Amenities */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <Wifi size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Hostel Wi-Fi Credentials</h4>
                <p className="text-[11px] text-slate-500">Unlimited 500 Mbps Fiber</p>
              </div>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 border border-slate-100 text-xs space-y-1 font-mono">
              <div className="text-slate-600">SSID: <strong className="text-slate-900">Royal_PG_5G</strong></div>
              <div className="text-slate-600">Pass: <strong className="text-slate-900">Welcome@2026</strong></div>
            </div>
          </div>

          <div className="bg-white rounded-3xl border border-slate-200/80 p-5 shadow-xs space-y-3">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                <HelpCircle size={20} />
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-900">Maintenance & Complaints</h4>
                <p className="text-[11px] text-slate-500">AC, Plumbing, Wi-Fi, Food</p>
              </div>
            </div>
            <button
              onClick={() => setShowComplaintModal(true)}
              className="w-full py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs transition text-center"
            >
              Raise Maintenance Ticket
            </button>
          </div>
        </div>
      </main>

      {/* Complaint Modal */}
      {showComplaintModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl p-6 max-w-md w-full shadow-2xl border border-slate-100 space-y-4">
            <h3 className="text-base font-extrabold text-slate-900">Submit Maintenance Request</h3>
            <p className="text-xs text-slate-500">
              Describe the issue in your room or common area for immediate warden attention.
            </p>

            <form onSubmit={handleSendComplaint} className="space-y-3">
              <textarea
                required
                rows={4}
                value={complaintText}
                onChange={(e) => setComplaintText(e.target.value)}
                placeholder="e.g. AC remote battery needs replacement in Room 101..."
                className="w-full p-3 rounded-xl border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />

              <div className="flex items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowComplaintModal(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-md shadow-blue-500/20"
                >
                  Submit Ticket
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
