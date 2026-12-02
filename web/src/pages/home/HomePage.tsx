import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight, Users, ShieldCheck } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  return (
    <div className="relative min-h-[100dvh] w-full pg-ambient-bg text-white font-sans flex flex-col justify-between selection:bg-amber-400 selection:text-slate-900 overflow-x-hidden">
      {/* Ambient Warm Mango / Sunset Glow Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-400/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute bottom-10 -right-20 w-80 h-80 rounded-full bg-orange-400/25 blur-3xl animate-float-slow" />

      {/* Main Responsive Layout (Stacked on Mobile, Balanced 2-Column on Desktop) */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col lg:flex-row items-center justify-between lg:justify-center gap-6 lg:gap-12 animate-fade-up">
        {/* ─── BRANDING + DESKTOP CTA COLUMN ─── */}
        <div className="w-full max-w-md lg:max-w-lg flex flex-col items-center lg:items-start text-center lg:text-left space-y-4">
          {/* Crisp White & Mango Roof + PG Mate Wordmark */}
          <div className="flex flex-col items-center lg:items-start">
            <svg viewBox="0 0 220 70" className="w-36 sm:w-44 h-auto -mb-2.5 drop-shadow-md" fill="none">
              <path
                d="M28 54 L110 8 L142 26 L142 15 L158 15 L158 35 L192 54 L176 54 L110 19 L44 54 Z"
                fill="#FFFFFF"
              />
              <path
                d="M142 13 L158 13 L158 35 L194 55 L177 55 L142 35 Z"
                fill="#FCD34D"
              />
              <rect x="102" y="28" width="7" height="7" rx="1" fill="#FDE68A" />
              <rect x="111" y="28" width="7" height="7" rx="1" fill="#FDE68A" />
              <rect x="102" y="37" width="7" height="7" rx="1" fill="#FDE68A" />
              <rect x="111" y="37" width="7" height="7" rx="1" fill="#FDE68A" />
              <path
                d="M38 61 Q110 43 182 61"
                stroke="#FCD34D"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>

            <div className="inline-flex items-baseline gap-2">
              <span className="text-5xl sm:text-6xl font-black italic tracking-tight text-white drop-shadow-md">
                PG
              </span>
              <span className="text-5xl sm:text-6xl font-black italic tracking-tight bg-gradient-to-b from-[#FEF08A] via-[#FBBF24] to-[#F59E0B] bg-clip-text text-transparent drop-shadow-md">
                Mate
              </span>
            </div>
          </div>

          {/* Tagline */}
          <p className="text-sm sm:text-base font-semibold text-amber-50/95 tracking-wide">
            Smart PG &amp; Resident Management
          </p>

          {/* Glowing Manage • Track • Grow Pill */}
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-black/20 border border-amber-300/50 backdrop-blur-md text-white shadow-md">
            <Users className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-bold tracking-wide text-amber-50">
              Manage <span className="text-amber-300 mx-1">•</span> Track{' '}
              <span className="text-amber-300 mx-1">•</span> Grow
            </span>
          </div>

          {/* Desktop CTA */}
          <div className="hidden lg:block w-full max-w-sm pt-4 space-y-3">
            <Link
              to="/login"
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#5C140C] font-black text-sm shadow-xl shadow-orange-950/40 flex items-center justify-center gap-2.5 transition"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>Continue with Mobile Number</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>

            <div className="text-center">
              <Link
                to="/owner/register"
                className="text-xs font-semibold text-amber-100 hover:text-white transition"
              >
                New PG Owner?{' '}
                <span className="text-amber-300 font-extrabold underline underline-offset-2">
                  Register your PG
                </span>
              </Link>
            </div>
          </div>
        </div>

        {/* ─── HD LOGO ILLUSTRATION ─── */}
        <div className="w-full max-w-md lg:max-w-xl flex items-center justify-center">
          <div className="w-full rounded-3xl overflow-hidden shadow-2xl shadow-red-950/50 border border-amber-200/35">
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-full h-auto block select-none"
            />
          </div>
        </div>

        {/* ─── MOBILE BOTTOM CTA ─── */}
        <div className="lg:hidden w-full max-w-md space-y-3 pb-3">
          <Link
            to="/login"
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#5C140C] font-black text-[15px] shadow-xl shadow-red-950/45 flex items-center justify-center gap-2.5 transition"
          >
            <Phone className="w-4 h-4 shrink-0" />
            <span>Continue with Mobile Number</span>
            <ArrowRight className="w-4 h-4 shrink-0" />
          </Link>

          <div className="text-center">
            <Link
              to="/owner/register"
              className="text-xs font-semibold text-amber-100 hover:text-white transition"
            >
              New PG Owner?{' '}
              <span className="text-amber-300 font-extrabold underline underline-offset-2">
                Register your PG
              </span>
            </Link>
          </div>

          <div className="pt-0.5 flex items-center justify-center gap-1.5 text-[10px] text-amber-100/80 font-medium">
            <ShieldCheck className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span>QR Check-in • Rooms &amp; Beds • Police Verification</span>
          </div>
        </div>
      </div>
    </div>
  );
};
