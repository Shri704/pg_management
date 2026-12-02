import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, Users, ShieldCheck, Smartphone } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  const [mobile, setMobile] = useState('');
  const navigate = useNavigate();

  const handleContinue = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = mobile.replace(/\D/g, '').slice(0, 10);
    if (clean.length > 0) {
      navigate(`/login?phone=${clean}`);
    } else {
      navigate('/login');
    }
  };

  return (
    <div className="min-h-[100dvh] w-full bg-white text-slate-900 font-sans flex flex-col justify-between selection:bg-blue-600 selection:text-white overflow-x-hidden">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MOBILE VIEW (< lg)                                              */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="lg:hidden min-h-[100dvh] flex flex-col justify-between bg-gradient-to-b from-[#EBF3FF] via-white to-white">
        {/* Top + Center Grouping */}
        <div className="flex-1 flex flex-col items-center justify-center pt-5 pb-1">
          {/* Brand Header */}
          <div className="w-full px-6 flex flex-col items-center text-center">
            {/* Crisp SVG Roof Icon */}
            <svg viewBox="0 0 220 70" className="w-36 h-auto -mb-2 drop-shadow-xs" fill="none">
              <path
                d="M28 54 L110 8 L142 26 L142 15 L158 15 L158 35 L192 54 L176 54 L110 19 L44 54 Z"
                fill="#0F295C"
              />
              <path
                d="M142 13 L158 13 L158 35 L194 55 L177 55 L142 35 Z"
                fill="#F59E0B"
              />
              <rect x="102" y="28" width="7" height="7" rx="1" fill="#1D4ED8" />
              <rect x="111" y="28" width="7" height="7" rx="1" fill="#1D4ED8" />
              <rect x="102" y="37" width="7" height="7" rx="1" fill="#1D4ED8" />
              <rect x="111" y="37" width="7" height="7" rx="1" fill="#1D4ED8" />
              <path
                d="M38 61 Q110 43 182 61"
                stroke="#F59E0B"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>

            {/* PG Mate Wordmark */}
            <div className="inline-flex items-baseline gap-1.5">
              <span className="text-5xl font-black italic tracking-tight text-[#0F295C]">
                PG
              </span>
              <span className="text-5xl font-black italic tracking-tight bg-gradient-to-b from-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent">
                Mate
              </span>
            </div>

            {/* Tagline */}
            <p className="text-[13px] font-semibold text-slate-600 mt-1 tracking-wide">
              Smart PG &amp; Resident Management
            </p>

            {/* Manage • Track • Grow Pill */}
            <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white border border-blue-200 shadow-xs text-[#0F295C]">
              <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span className="text-[11px] font-bold tracking-wide">
                Manage <span className="text-amber-500 mx-1">•</span> Track{' '}
                <span className="text-amber-500 mx-1">•</span> Grow
              </span>
            </div>
          </div>

          {/* Seamless Illustration */}
          <div className="relative w-full mt-4">
            <div className="pointer-events-none absolute inset-x-0 top-0 h-8 bg-gradient-to-b from-white to-transparent z-10" />
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-full h-auto block select-none"
            />
          </div>
        </div>

        {/* Smooth Curved Navy Bottom Sheet */}
        <div className="relative w-full -mt-6 z-20">
          <svg
            viewBox="0 0 1440 120"
            preserveAspectRatio="none"
            className="w-full h-8 block"
          >
            <path
              d="M0,70 C360,130 1080,0 1440,55 L1440,120 L0,120 Z"
              fill="#F59E0B"
            />
            <path
              d="M0,82 C360,140 1080,14 1440,68 L1440,120 L0,120 Z"
              fill="#09215E"
            />
          </svg>

          <form
            onSubmit={handleContinue}
            className="w-full bg-gradient-to-b from-[#09215E] to-[#061542] px-5 pt-3 pb-8 space-y-3"
          >
            <p className="text-[11px] font-bold uppercase tracking-wider text-blue-200 flex items-center gap-1.5">
              <Smartphone className="w-3.5 h-3.5 text-amber-400" />
              <span>Login or Sign in with Mobile Number</span>
            </p>

            {/* Mobile Number Input */}
            <div className="flex items-center bg-white rounded-2xl px-3.5 py-1.5 shadow-lg shadow-blue-950/30 border-2 border-transparent focus-within:border-amber-400 transition">
              <span className="text-sm font-extrabold text-slate-700 pr-2.5 border-r border-slate-200 select-none">
                🇮🇳 +91
              </span>
              <input
                type="tel"
                inputMode="numeric"
                maxLength={10}
                value={mobile}
                onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder="Enter 10-digit mobile number"
                className="w-full py-2.5 pl-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:outline-none bg-transparent tracking-wider"
              />
            </div>

            {/* Primary Continue Button */}
            <button
              type="submit"
              className="w-full py-3.5 px-6 rounded-2xl bg-gradient-to-r from-[#FBBF24] to-[#F59E0B] hover:from-[#FCD34D] hover:to-[#FBBF24] active:scale-[0.98] text-[#09215E] font-black text-sm shadow-lg shadow-amber-500/25 flex items-center justify-center gap-2 transition"
            >
              <span>Continue with Mobile Number</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </button>

            <div className="text-center pt-1">
              <Link
                to="/owner/register"
                className="text-xs font-semibold text-blue-100 hover:text-amber-300 transition"
              >
                New PG Owner?{' '}
                <span className="text-amber-300 font-bold underline underline-offset-2">
                  Register your PG
                </span>
              </Link>
            </div>

            <div className="pt-0.5 flex items-center justify-center gap-1.5 text-[10px] text-blue-200/75 font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              <span>QR Check-in • Rooms &amp; Beds • Police Verification</span>
            </div>
          </form>
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* DESKTOP VIEW (>= lg)                                            */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex flex-1 w-full bg-gradient-to-br from-[#F4F8FF] via-white to-white items-center justify-center">
        <div className="w-full max-w-6xl mx-auto px-10 py-12 grid grid-cols-12 items-center gap-8">
          {/* Left Column: PG Mate Branding + Mobile Number Input & Continue */}
          <div className="col-span-5 flex flex-col items-start space-y-5">
            <div>
              <svg viewBox="0 0 220 70" className="w-40 h-auto -mb-2" fill="none">
                <path
                  d="M28 54 L110 8 L142 26 L142 15 L158 15 L158 35 L192 54 L176 54 L110 19 L44 54 Z"
                  fill="#0F295C"
                />
                <path
                  d="M142 13 L158 13 L158 35 L194 55 L177 55 L142 35 Z"
                  fill="#F59E0B"
                />
                <rect x="102" y="28" width="7" height="7" rx="1" fill="#1D4ED8" />
                <rect x="111" y="28" width="7" height="7" rx="1" fill="#1D4ED8" />
                <rect x="102" y="37" width="7" height="7" rx="1" fill="#1D4ED8" />
                <rect x="111" y="37" width="7" height="7" rx="1" fill="#1D4ED8" />
                <path
                  d="M38 61 Q110 43 182 61"
                  stroke="#F59E0B"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
              </svg>

              <div className="inline-flex items-baseline gap-2">
                <span className="text-6xl font-black italic tracking-tight text-[#0F295C]">
                  PG
                </span>
                <span className="text-6xl font-black italic tracking-tight bg-gradient-to-b from-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent">
                  Mate
                </span>
              </div>
            </div>

            <p className="text-base font-semibold text-slate-600">
              Smart PG &amp; Resident Management
            </p>

            <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-white border border-blue-200 shadow-xs text-[#0F295C]">
              <Users className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-xs font-bold tracking-wide">
                Manage <span className="text-amber-500 mx-1">•</span> Track{' '}
                <span className="text-amber-500 mx-1">•</span> Grow
              </span>
            </div>

            <form onSubmit={handleContinue} className="w-full max-w-sm pt-3 space-y-3">
              <div className="flex items-center bg-white rounded-2xl px-3.5 py-1.5 shadow-sm border border-slate-300 focus-within:border-blue-600 focus-within:ring-2 focus-within:ring-blue-100 transition">
                <span className="text-sm font-extrabold text-slate-700 pr-2.5 border-r border-slate-200 select-none">
                  🇮🇳 +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  maxLength={10}
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="Enter 10-digit mobile number"
                  className="w-full py-2.5 pl-3 text-sm font-bold text-slate-900 placeholder:text-slate-400 placeholder:font-medium focus:outline-none bg-transparent tracking-wider"
                />
              </div>

              <button
                type="submit"
                className="w-full py-4 px-6 rounded-2xl bg-[#0F295C] hover:bg-blue-800 active:scale-[0.99] text-white font-extrabold text-sm shadow-xl shadow-blue-900/20 flex items-center justify-center gap-2.5 transition"
              >
                <span>Continue with Mobile Number</span>
                <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
              </button>

              <div className="text-center">
                <Link
                  to="/owner/register"
                  className="text-xs font-semibold text-slate-500 hover:text-blue-700 transition"
                >
                  New PG Owner?{' '}
                  <span className="text-blue-600 font-bold underline underline-offset-2">
                    Register your PG
                  </span>
                </Link>
              </div>
            </form>
          </div>

          {/* Right Column: Seamless Borderless HD Illustration */}
          <div className="col-span-7 flex items-center justify-center">
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-full h-auto block select-none"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
