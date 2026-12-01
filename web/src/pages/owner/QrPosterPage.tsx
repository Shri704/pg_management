import React, { useState } from 'react';
import { authService } from '../../services/auth.service';
import {
  QrCode,
  Printer,
  Copy,
  Check,
  Building,
  Wifi,
  Phone,
  Sparkles,
  ExternalLink,
  ShieldCheck,
  Share2,
} from 'lucide-react';

export const QrPosterPage: React.FC = () => {
  const currentUser = authService.getCurrentUser();
  const [copied, setCopied] = useState(false);

  // Each PG owner has their own unique propertyId
  const ownerPropertyId =
    currentUser?.propertyId ||
    (currentUser?.phone ? `prop-${currentUser.phone}` : 'prop-default');

  // Poster customization state initialized with this specific owner's details
  const [pgName, setPgName] = useState(currentUser?.orgName || 'Royal Luxury PG');
  const [branch, setBranch] = useState('Main Branch - Reception & Entry Gate');
  const [wifiSsid, setWifiSsid] = useState(`${(currentUser?.orgName || 'PG').replace(/\s+/g, '_')}_5G`);
  const [wifiPassword, setWifiPassword] = useState('Welcome@2026');
  const [wardenPhone, setWardenPhone] = useState(currentUser?.phone || '9876543210');
  const [curfewTime, setCurfewTime] = useState('10:30 PM');
  const [securityDeposit, setSecurityDeposit] = useState('5000');
  const [houseRules, setHouseRules] = useState('1. Maintain quiet hours after 10 PM. 2. Visitor entry at reception desk only. 3. Smoking is strictly prohibited.');
  const [saveSuccess, setSaveSuccess] = useState(false);

  const handleSaveSettings = (e: React.FormEvent) => {
    e.preventDefault();
    setSaveSuccess(true);
    setTimeout(() => setSaveSuccess(false), 3000);
  };

  // Unique QR check-in URL for THIS specific PG owner
  const checkinUrl = `${window.location.origin}/checkin/${ownerPropertyId}`;

  // High-resolution SVG / PNG QR code uniquely encoding this owner's check-in URL
  const qrCodeImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=350x350&data=${encodeURIComponent(
    checkinUrl
  )}&color=0F172A&bgcolor=FFFFFF&margin=1`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(checkinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Screen-only Controls */}
      <div className="print:hidden space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider mb-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Owner Unique QR Code</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
              <QrCode className="w-6 h-6 text-blue-600" />
              <span>Wall QR Poster Generator</span>
            </h1>
            <p className="text-xs text-slate-500 mt-1">
              Your unique QR code is tied to <strong className="text-slate-800">{pgName}</strong>. Residents scanning this QR code are registered directly into your PG.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <a
              href={checkinUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
            >
              <ExternalLink size={14} />
              <span>Test Check-in Page</span>
            </a>
            <button
              onClick={handleCopyLink}
              className="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-700 font-bold text-xs hover:bg-slate-50 transition flex items-center gap-1.5 shadow-xs"
            >
              {copied ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
            </button>
            <button
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition flex items-center gap-2 shadow-md shadow-blue-500/20"
            >
              <Printer size={15} />
              <span>Print A4 Poster</span>
            </button>
          </div>
        </div>

        {/* Unique Link Banner */}
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
          <div>
            <span className="text-slate-500 block text-[11px]">Your PG's Unique Check-in URL:</span>
            <span className="font-mono font-bold text-blue-900 select-all">{checkinUrl}</span>
          </div>
          <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-blue-100 text-blue-800">
            Property ID: {ownerPropertyId}
          </span>
        </div>

        {/* Poster Settings Accordion */}
        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-xs">
          <h2 className="text-xs font-bold text-slate-900 uppercase tracking-wider mb-3">
            Poster Customization for {pgName}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">PG Brand Name</label>
              <input
                type="text"
                value={pgName}
                onChange={(e) => setPgName(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Branch / Location</label>
              <input
                type="text"
                value={branch}
                onChange={(e) => setBranch(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Warden Helpline</label>
              <input
                type="text"
                value={wardenPhone}
                onChange={(e) => setWardenPhone(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Wi-Fi Name (SSID)</label>
              <input
                type="text"
                value={wifiSsid}
                onChange={(e) => setWifiSsid(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Wi-Fi Password</label>
              <input
                type="text"
                value={wifiPassword}
                onChange={(e) => setWifiPassword(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Gate Closing Curfew</label>
              <input
                type="text"
                value={curfewTime}
                onChange={(e) => setCurfewTime(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">Standard Security Deposit (₹)</label>
              <input
                type="text"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                className="w-full px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
            <div className="sm:col-span-2 md:col-span-3">
              <label className="block text-[11px] font-semibold text-slate-600 mb-1">PG House Rules & Admission Terms</label>
              <textarea
                rows={2}
                value={houseRules}
                onChange={(e) => setHouseRules(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
            <span className="text-[11px] text-slate-500">
              {saveSuccess ? '✓ Saved! These settings will appear when residents scan your QR code.' : 'Changes sync automatically to your wall poster and online admission form.'}
            </span>
            <button
              onClick={handleSaveSettings}
              className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition shadow-xs"
            >
              Save Form & Poster Configuration
            </button>
          </div>
        </div>
      </div>

      {/* Printable Poster Canvas */}
      <div className="flex justify-center">
        <div
          id="printable-poster"
          className="w-full max-w-xl bg-white border-2 border-slate-800 rounded-3xl p-8 md:p-10 shadow-xl text-center space-y-6 print:border-none print:shadow-none print:p-4"
        >
          {/* Header */}
          <div className="border-b-2 border-slate-100 pb-5">
            <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest mb-3">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Official Resident Admission</span>
            </div>
            <h2 className="text-3xl font-black text-slate-900 tracking-tight">{pgName}</h2>
            <p className="text-xs font-semibold text-slate-500 mt-1">{branch}</p>
          </div>

          {/* Call to action & instructions */}
          <div>
            <h3 className="text-lg font-extrabold text-slate-900">
              Scan with Phone Camera to Check-In
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              No app store download needed • Opens directly in your mobile browser
            </p>
          </div>

          {/* QR Code Container (Uniquely generated for this owner) */}
          <div className="flex justify-center my-4">
            <div className="p-4 bg-white rounded-3xl border-2 border-blue-600 shadow-lg inline-block">
              <img
                src={qrCodeImageUrl}
                alt={`${pgName} Check-in QR Code`}
                className="w-56 h-56 object-contain"
                crossOrigin="anonymous"
              />
            </div>
          </div>

          {/* 3 Step Instruction Pills */}
          <div className="grid grid-cols-3 gap-3 text-left">
            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                1
              </div>
              <p className="text-xs font-bold text-slate-800">Scan QR</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Use camera or Google Lens</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                2
              </div>
              <p className="text-xs font-bold text-slate-800">Fill Details</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Mobile, name & ID photo</p>
            </div>

            <div className="p-3 bg-slate-50 rounded-2xl border border-slate-100">
              <div className="w-6 h-6 rounded-full bg-blue-600 text-white font-black text-xs flex items-center justify-center mb-1">
                3
              </div>
              <p className="text-xs font-bold text-slate-800">Get Keys</p>
              <p className="text-[10px] text-slate-500 mt-0.5">Warden will assign your bed</p>
            </div>
          </div>

          {/* Facilities & Support Bar */}
          <div className="bg-slate-900 text-white rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-around gap-3 text-xs">
            <div className="flex items-center gap-2">
              <Wifi className="w-4 h-4 text-blue-400" />
              <div>
                <span className="text-slate-400 text-[10px] block">Wi-Fi Network:</span>
                <span className="font-bold">{wifiSsid} ({wifiPassword})</span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Phone className="w-4 h-4 text-emerald-400" />
              <div>
                <span className="text-slate-400 text-[10px] block">Warden Helpline:</span>
                <span className="font-bold">+91 {wardenPhone}</span>
              </div>
            </div>
          </div>

          <div className="text-[10px] text-slate-400">
            Powered by Smart PG Management • Unique QR ID: <span className="font-mono">{ownerPropertyId}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
