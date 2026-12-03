import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { pgDataService } from '../../services/pgData.service';
import { apiRequest } from '../../lib/api';
import { useAppDialog } from '../../components/AppDialog';
import bannerLounge from '../../assets/banner-lounge.jpg';
import {
  User,
  Building2,
  Phone,
  MapPin,
  Wifi,
  Clock,
  ShieldCheck,
  Save,
  LogOut,
  CheckCircle2,
  Bed,
  Users,
  IndianRupee,
} from 'lucide-react';

export const OwnerProfilePage: React.FC = () => {
  const navigate = useNavigate();
  const { showConfirm } = useAppDialog();
  const currentUser = authService.getCurrentUser();

  const ownerPropertyId =
    currentUser?.propertyId ||
    (currentUser?.phone ? `prop-${currentUser.phone}` : 'prop-default');

  const STORAGE_KEY = `pg_checkin_form_config_${ownerPropertyId}`;
  const PROFILE_KEY = `pg_owner_profile_${ownerPropertyId}`;

  const [pgName, setPgName] = useState(currentUser?.orgName || '');
  const [ownerName, setOwnerName] = useState(currentUser?.full_name || '');
  const [branch, setBranch] = useState('Main Branch - Reception & Entry Gate');
  const [wardenPhone, setWardenPhone] = useState(currentUser?.phone || '');
  const [wifiSsid, setWifiSsid] = useState(
    `${(currentUser?.orgName || 'PG').replace(/\s+/g, '_')}_5G`
  );
  const [wifiPassword, setWifiPassword] = useState('Welcome@2026');
  const [curfewTime, setCurfewTime] = useState('10:30 PM');
  const [securityDeposit, setSecurityDeposit] = useState('5000');
  const [policeStation, setPoliceStation] = useState('');
  const [houseRules, setHouseRules] = useState(
    '1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only.'
  );

  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');

  // Quick live PG stats
  const rooms = pgDataService.getRooms();
  const residents = pgDataService.getResidents();
  const totalBeds = rooms.reduce((acc, r) => acc + r.total_beds, 0);
  const occupiedBeds = rooms.reduce((acc, r) => acc + r.occupied_beds, 0);

  useEffect(() => {
    try {
      const savedProfile = localStorage.getItem(PROFILE_KEY);
      if (savedProfile) {
        const p = JSON.parse(savedProfile);
        if (p.pgName) setPgName(p.pgName);
        if (p.ownerName) setOwnerName(p.ownerName);
        if (p.branch) setBranch(p.branch);
        if (p.wardenPhone) setWardenPhone(p.wardenPhone);
        if (p.wifiSsid) setWifiSsid(p.wifiSsid);
        if (p.wifiPassword) setWifiPassword(p.wifiPassword);
        if (p.curfewTime) setCurfewTime(p.curfewTime);
        if (p.securityDeposit) setSecurityDeposit(p.securityDeposit);
        if (p.policeStation) setPoliceStation(p.policeStation);
        if (p.houseRules) setHouseRules(p.houseRules);
      } else {
        const savedQr = localStorage.getItem(STORAGE_KEY);
        if (savedQr) {
          const q = JSON.parse(savedQr);
          if (q.pgName) setPgName(q.pgName);
          if (q.branch) setBranch(q.branch);
          if (q.wardenPhone) setWardenPhone(q.wardenPhone);
          if (q.wifiSsid) setWifiSsid(q.wifiSsid);
          if (q.wifiPassword) setWifiPassword(q.wifiPassword);
          if (q.curfewTime) setCurfewTime(q.curfewTime);
          if (q.securityDeposit) setSecurityDeposit(q.securityDeposit);
          if (q.houseRules) setHouseRules(q.houseRules);
        }
      }
    } catch {}
  }, [PROFILE_KEY, STORAGE_KEY]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const profileData = {
      pgName,
      ownerName,
      branch,
      wardenPhone,
      wifiSsid,
      wifiPassword,
      curfewTime,
      securityDeposit,
      policeStation,
      houseRules,
    };

    try {
      localStorage.setItem(PROFILE_KEY, JSON.stringify(profileData));

      // Also sync into QR config storage so Wall QR poster picks up updated PG details
      const existingQr = localStorage.getItem(STORAGE_KEY);
      const parsedQr = existingQr ? JSON.parse(existingQr) : {};
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ ...parsedQr, ...profileData }));

      // Update auth_user local cache if PG name or owner name changed
      if (currentUser) {
        localStorage.setItem(
          'auth_user',
          JSON.stringify({
            ...currentUser,
            full_name: ownerName.trim() || currentUser.full_name,
            orgName: pgName.trim() || currentUser.orgName,
          })
        );
      }

      // Sync to backend property registry
      await apiRequest(`/checkin/form-config/${ownerPropertyId}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: pgName,
          address_line1: branch,
          contact_phone: wardenPhone,
          gate_closing_time: curfewTime,
          rules_and_regulations: houseRules,
          checkin_form_config: parsedQr.formConfig,
        }),
      }).catch(() => {});

      setToast('PG Profile saved successfully!');
      setTimeout(() => setToast(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  const handleLogout = async () => {
    const ok = await showConfirm({
      title: 'Logout from PG Mate?',
      message: 'You will need to sign in again with your mobile number and password.',
      confirmText: 'Logout',
      cancelText: 'Stay',
      variant: 'danger',
    });
    if (!ok) return;
    authService.logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="space-y-5 max-w-3xl mx-auto animate-fade-up">
      {/* Page Title */}
      <h1 className="text-xl md:text-2xl font-black text-white tracking-tight flex items-center gap-2">
        <User className="w-6 h-6 text-amber-400" />
        <span>PG Profile</span>
      </h1>

      {toast && (
        <div className="p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl text-xs font-bold flex items-center gap-2 animate-scale-in">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* 1. PG Identity Summary Card with Luxury Cover Image */}
      <div className="gform-card overflow-hidden">
        <div className="relative h-28 sm:h-36 w-full overflow-hidden">
          <img
            src={bannerLounge}
            alt="PG Cover"
            loading="lazy"
            className="w-full h-full object-cover object-center"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#2E1A05] via-[#2E1A05]/45 to-transparent" />
          <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase bg-[#2E1A05]/85 text-[#F2D7A4] border border-[#D1A450]/50">
            Verified PG
          </span>
        </div>

        <div className="p-5 sm:p-6 -mt-8 relative z-10 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-3.5 min-w-0">
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] text-[#2E1A05] font-black text-xl flex items-center justify-center shrink-0 shadow-lg border-2 border-[#2E1A05]">
                {(pgName || ownerName || 'P')[0].toUpperCase()}
              </div>
              <div className="min-w-0 pt-2">
                <h2 className="text-base sm:text-lg font-black text-[#FFF5E1] truncate">
                  {pgName || 'Your PG'}
                </h2>
                <p className="text-xs text-[#F2D7A4] truncate">
                  {ownerName} • <span className="font-mono">+91 {currentUser?.phone}</span>
                </p>
              </div>
            </div>
          </div>

        {/* Live PG Stats Strip */}
        <div className="grid grid-cols-3 gap-2.5 pt-2 border-t border-slate-100">
          <div className="bg-slate-50 rounded-2xl p-3 text-center">
            <Building2 className="w-4 h-4 text-blue-600 mx-auto mb-1" />
            <p className="text-base font-black text-slate-900">{rooms.length}</p>
            <p className="text-[10px] font-bold uppercase text-slate-400">Rooms</p>
          </div>
          <div className="bg-slate-50 rounded-2xl p-3 text-center">
            <Bed className="w-4 h-4 text-indigo-600 mx-auto mb-1" />
            <p className="text-base font-black text-slate-900">
              {occupiedBeds}/{totalBeds}
            </p>
            <p className="text-[10px] font-bold uppercase text-slate-400">Beds</p>
          </div>
          <div className="bg-slate-50 rounded-2xl p-3 text-center">
            <Users className="w-4 h-4 text-emerald-600 mx-auto mb-1" />
            <p className="text-base font-black text-slate-900">{residents.length}</p>
            <p className="text-[10px] font-bold uppercase text-slate-400">Residents</p>
          </div>
        </div>
        </div>
      </div>

      {/* 2. Editable PG Details Form (Google Forms Style) */}
      <form onSubmit={handleSaveProfile} className="space-y-4">
        <div className="gform-card p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 size={16} className="text-blue-600" />
            <span>PG Business Details</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">PG Brand Name</label>
              <input
                type="text"
                value={pgName}
                onChange={(e) => setPgName(e.target.value)}
                placeholder="e.g. Royal Living PG"
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Owner Name</label>
              <input
                type="text"
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                placeholder="Your full name"
                className="gform-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <MapPin size={12} className="text-slate-400" />
                <span>PG Address / Branch</span>
              </label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                placeholder="Full PG address"
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Phone size={12} className="text-slate-400" />
                <span>Warden Helpline</span>
              </label>
              <input
                type="tel"
                value={wardenPhone}
                onChange={(e) => setWardenPhone(e.target.value)}
                placeholder="10-digit mobile"
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <ShieldCheck size={12} className="text-slate-400" />
                <span>Police Station Jurisdiction</span>
              </label>
              <input
                type="text"
                value={policeStation}
                onChange={(e) => setPoliceStation(e.target.value)}
                placeholder="e.g. Koramangala Police Station"
                className="gform-input"
              />
            </div>
          </div>
        </div>

        {/* 3. Facilities, Wi-Fi & Rules */}
        <div className="gform-card p-5 sm:p-6 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
            <Wifi size={16} className="text-blue-600" />
            <span>Wi-Fi, Curfew &amp; Rules</span>
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Wi-Fi Name (SSID)</label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Wi-Fi Password</label>
              <input
                type="text"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock size={12} className="text-slate-400" />
                <span>Gate Closing Time</span>
              </label>
              <input
                type="text"
                value={curfewTime}
                onChange={(e) => setCurfewTime(e.target.value)}
                className="gform-input"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <IndianRupee size={12} className="text-slate-400" />
                <span>Security Deposit (₹)</span>
              </label>
              <input
                type="text"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                className="gform-input"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">PG House Rules</label>
              <textarea
                rows={2}
                value={houseRules}
                onChange={(e) => setHouseRules(e.target.value)}
                className="gform-input resize-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-3.5 px-6 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-xs shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 transition disabled:opacity-50"
          >
            <Save size={15} />
            <span>{saving ? 'Saving...' : 'Save PG Profile'}</span>
          </button>
        </div>
      </form>

      {/* 4. Account Logout Card (ONLY place with Logout button for PG Owner) */}
      <div className="gform-card p-5 flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-extrabold text-slate-900">Sign Out</p>
          <p className="text-[11px] text-slate-500">
            Property Code: <span className="font-mono font-semibold text-slate-700">{ownerPropertyId}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={handleLogout}
          className="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 active:scale-[0.98] text-white font-bold text-xs shadow-md shadow-rose-600/25 flex items-center gap-1.5 transition shrink-0"
        >
          <LogOut size={15} />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};
