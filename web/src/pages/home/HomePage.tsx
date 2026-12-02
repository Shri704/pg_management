import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight, Users, ShieldCheck } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  return (
    <div className="relative min-h-[100dvh] w-full pg-ambient-bg text-white font-sans flex flex-col justify-center selection:bg-amber-400 selection:text-slate-900 overflow-x-hidden">
      {/* Main Centered Container — Clean 12-Col Grid on Desktop, Balanced Stack on Mobile */}
      <div className="relative z-10 w-full max-w-6xl mx-auto px-5 sm:px-8 lg:px-12 py-8 lg:py-12 grid grid-cols-1 lg:grid-cols-12 items-center gap-8 lg:gap-12 animate-fade-up">
        {/* ─── LEFT COLUMN: BRANDING + DESKTOP CTA ─── */}
        <div className="lg:col-span-5 flex flex-col items-center lg:items-start text-center lg:text-left space-y-5">
          {/* Crisp White & Mango Roof + PG Mate Wordmark */}
          <div className="flex flex-col items-center lg:items-start">
            <svg
              viewBox="0 0 220 70"
              className="w-36 sm:w-44 h-auto -mb-2.5 drop-shadow-md"
              fill="none"
            >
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
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-black/25 border border-amber-300/45 backdrop-blur-md text-white shadow-md">
            <Users className="w-4 h-4 text-amber-300 shrink-0" />
            <span className="text-xs font-bold tracking-wide text-amber-50">
              Manage <span className="text-amber-300 mx-1">•</span> Track{' '}
              <span className="text-amber-300 mx-1">•</span> Grow
            </span>
          </div>

          {/* Desktop CTA (Left-aligned cleanly under branding) */}
          <div className="hidden lg:flex flex-col w-full max-w-sm pt-2 space-y-3">
            <Link
              to="/login"
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#4C1124] font-black text-sm shadow-xl shadow-black/25 flex items-center justify-center gap-2.5 transition"
            >
              <Phone className="w-4 h-4 shrink-0" />
              <span>Continue with Mobile Number</span>
              <ArrowRight className="w-4 h-4 shrink-0" />
            </Link>

            <div className="flex items-center justify-between text-xs pt-1 px-1">
              <span className="text-amber-100/90 font-medium">New PG Owner?</span>
              <Link
                to="/owner/register"
                className="text-amber-300 hover:text-white font-extrabold underline underline-offset-2 transition"
              >
                Register your PG →
              </Link>
            </div>
          </div>
        </div>

        {/* ─── RIGHT COLUMN: SEAMLESS FEATHERED HD ILLUSTRATION (NO STICKER BOX) ─── */}
        <div className="lg:col-span-7 flex items-center justify-center">
          <div className="w-full max-w-md lg:max-w-none flex items-center justify-center">
            <img
              src={appLogo}
              alt="PG Mate"
              className="w-full h-auto max-h-[68vh] object-contain block select-none logo-blend-mask drop-shadow-[0_20px_40px_rgba(60,12,6,0.45)]"
            />
          </div>
        </div>

        {/* ─── MOBILE BOTTOM CTA ─── */}
        <div className="lg:hidden w-full max-w-md mx-auto space-y-3 pb-2">
          <Link
            to="/login"
            className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#4C1124] font-black text-[15px] shadow-xl shadow-black/30 flex items-center justify-center gap-2.5 transition"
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
