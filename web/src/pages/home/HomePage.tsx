import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight, Users } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-[100dvh] w-full bg-white text-slate-900 font-sans flex flex-col justify-between selection:bg-blue-600 selection:text-white overflow-x-hidden">
      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* MOBILE VIEW (< lg): Seamless White Top -> Borderless Artwork -> Deep Blue Bottom */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="lg:hidden flex-1 flex flex-col justify-between">
        {/* Top Seamless White Branding Area */}
        <div className="w-full px-6 pt-8 pb-2 flex flex-col items-center text-center bg-white">
          {/* Crisp SVG Roof Icon */}
          <svg viewBox="0 0 220 70" className="w-36 h-auto -mb-2" fill="none">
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
            <span className="text-4xl sm:text-5xl font-black italic tracking-tight text-[#0F295C]">
              PG
            </span>
            <span className="text-4xl sm:text-5xl font-black italic tracking-tight text-[#F59E0B]">
              Mate
            </span>
          </div>

          {/* Tagline */}
          <p className="text-xs font-semibold text-slate-500 mt-1 tracking-wide">
            Smart PG &amp; Resident Management
          </p>

          {/* Manage • Track • Grow Pill */}
          <div className="mt-3 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-50 border border-blue-200/80 text-[#0F295C]">
            <Users className="w-3.5 h-3.5 text-blue-600 shrink-0" />
            <span className="text-[11px] font-bold tracking-wide">
              Manage <span className="text-amber-500 mx-1">•</span> Track{' '}
              <span className="text-amber-500 mx-1">•</span> Grow
            </span>
          </div>
        </div>

        {/* Seamless Borderless Full-Width HD Illustration (blends directly into white above & navy below) */}
        <div className="w-full bg-white mt-auto -mb-1">
          <img
            src={appLogo}
            alt="PG Mate"
            className="w-full h-auto block select-none"
          />
        </div>

        {/* Seamless Deep Navy Bottom Bar (matches the exact navy wave at the bottom of logo.png) */}
        <div className="w-full bg-[#09215E] px-5 pt-5 pb-8 space-y-3">
          <Link
            to="/login"
            className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-blue-50 active:scale-[0.98] text-[#09215E] font-extrabold text-sm shadow-lg shadow-blue-950/40 flex items-center justify-center gap-3 transition"
          >
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Phone className="w-3.5 h-3.5" />
            </div>
            <span>Continue with Mobile Number</span>
            <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
          </Link>

          <div className="text-center pt-0.5">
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
        </div>
      </div>

      {/* ═══════════════════════════════════════════════════════════════ */}
      {/* DESKTOP VIEW (>= lg): Seamless Pure White Canvas, Zero Borders */}
      {/* ═══════════════════════════════════════════════════════════════ */}
      <div className="hidden lg:flex flex-1 w-full bg-white items-center justify-center">
        <div className="w-full max-w-6xl mx-auto px-10 py-12 grid grid-cols-12 items-center gap-8">
          {/* Left Column: PG Mate Branding + Continue with Mobile Number */}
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
                <span className="text-6xl font-black italic tracking-tight text-[#F59E0B]">
                  Mate
                </span>
              </div>
            </div>

            <p className="text-base font-semibold text-slate-600">
              Smart PG &amp; Resident Management
            </p>

            <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-blue-50 border border-blue-200 text-[#0F295C]">
              <Users className="w-4 h-4 text-blue-600 shrink-0" />
              <span className="text-xs font-bold tracking-wide">
                Manage <span className="text-amber-500 mx-1">•</span> Track{' '}
                <span className="text-amber-500 mx-1">•</span> Grow
              </span>
            </div>

            <div className="w-full max-w-sm pt-4 space-y-3">
              <Link
                to="/login"
                className="w-full py-4 px-6 rounded-2xl bg-[#0F295C] hover:bg-blue-800 active:scale-[0.99] text-white font-extrabold text-sm shadow-xl shadow-blue-900/20 flex items-center justify-center gap-3 transition"
              >
                <div className="w-7 h-7 rounded-full bg-white/15 text-white flex items-center justify-center shrink-0">
                  <Phone className="w-3.5 h-3.5" />
                </div>
                <span>Continue with Mobile Number</span>
                <ArrowRight className="w-4 h-4 text-amber-400 shrink-0" />
              </Link>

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
            </div>
          </div>

          {/* Right Column: Seamless Borderless HD Illustration (no card, no border, blends into white) */}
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
