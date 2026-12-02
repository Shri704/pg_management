import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight, Users } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  return (
    <div className="relative min-h-[100dvh] w-full overflow-hidden bg-gradient-to-b from-[#0726B5] via-[#1246E6] to-[#0A2599] text-white font-sans flex flex-col justify-between selection:bg-amber-400 selection:text-slate-900">
      {/* Decorative Crisp Vector Background Waves & Glows */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {/* Top-left deep royal orb */}
        <div className="absolute -top-24 -left-24 w-72 h-72 rounded-full bg-[#2E1094]/60 blur-3xl" />
        {/* Top-right bright azure glow */}
        <div className="absolute -top-16 -right-16 w-80 h-80 rounded-full bg-[#38BDF8]/25 blur-3xl" />
        {/* Center warm sunset horizon glow behind illustration */}
        <div className="absolute bottom-24 left-1/2 -translate-x-1/2 w-[520px] h-64 rounded-full bg-amber-300/20 blur-3xl" />

        {/* Bottom Gold & Deep Blue Wave (Crisp SVG) */}
        <svg
          viewBox="0 0 1440 220"
          preserveAspectRatio="none"
          className="absolute bottom-0 left-0 w-full h-24 sm:h-32"
        >
          <path
            d="M0,160 C380,220 960,80 1440,120 L1440,220 L0,220 Z"
            fill="#FBBF24"
            opacity="0.9"
          />
          <path
            d="M0,175 C420,235 980,98 1440,138 L1440,220 L0,220 Z"
            fill="#061B70"
          />
        </svg>
      </div>

      {/* Main Responsive Content Container (Stacked on Mobile, Balanced 2-Column on Desktop) */}
      <div className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-5 sm:px-8 py-6 sm:py-10 flex flex-col lg:flex-row items-center justify-between lg:justify-center gap-6 lg:gap-14">
        {/* ─── BRANDING + CTA COLUMN ─── */}
        <div className="w-full max-w-md lg:max-w-lg flex flex-col items-center lg:items-start text-center lg:text-left space-y-4 sm:space-y-5">
          {/* Crisp SVG Roof + PG Mate Wordmark */}
          <div className="flex flex-col items-center lg:items-start">
            {/* Roof Icon with Golden Chimney & Arc */}
            <svg
              viewBox="0 0 220 74"
              className="w-40 sm:w-48 h-auto -mb-2 drop-shadow-[0_4px_10px_rgba(0,0,0,0.25)]"
              fill="none"
            >
              {/* Left white roof slope */}
              <path
                d="M28 56 L110 8 L142 27 L142 16 L158 16 L158 36 L192 56 L176 56 L110 19 L44 56 Z"
                fill="#FFFFFF"
              />
              {/* Golden chimney & right slope highlight */}
              <path
                d="M142 14 L158 14 L158 36 L194 57 L177 57 L142 36 Z"
                fill="#FBBF24"
              />
              {/* 4-pane window */}
              <rect x="102" y="29" width="7" height="7" rx="1" fill="#FFFFFF" />
              <rect x="111" y="29" width="7" height="7" rx="1" fill="#FFFFFF" />
              <rect x="102" y="38" width="7" height="7" rx="1" fill="#FFFFFF" />
              <rect x="111" y="38" width="7" height="7" rx="1" fill="#FFFFFF" />
              {/* Golden curved swoosh under roof */}
              <path
                d="M36 63 Q110 44 184 63"
                stroke="#FBBF24"
                strokeWidth="5"
                strokeLinecap="round"
              />
            </svg>

            {/* "PG Mate" Crisp Wordmark with Spark Rays */}
            <div className="relative inline-flex items-baseline gap-2">
              <span className="text-5xl sm:text-6xl font-black italic tracking-tight text-white drop-shadow-[0_4px_12px_rgba(0,0,0,0.3)]">
                PG
              </span>
              <span className="text-5xl sm:text-6xl font-black italic tracking-tight bg-gradient-to-b from-[#FDE047] via-[#FBBF24] to-[#F59E0B] bg-clip-text text-transparent drop-shadow-[0_4px_12px_rgba(0,0,0,0.25)]">
                Mate
              </span>
              {/* Golden spark accents */}
              <svg
                viewBox="0 0 32 32"
                className="w-6 h-6 sm:w-7 sm:h-7 -ml-1 -mt-6 self-start"
                fill="none"
              >
                <path d="M6 12 L10 3" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M14 16 L24 10" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
                <path d="M16 24 L26 23" stroke="#FBBF24" strokeWidth="3.5" strokeLinecap="round" />
              </svg>
            </div>

            {/* Golden bottom swoosh */}
            <svg viewBox="0 0 260 16" className="w-52 sm:w-60 h-auto mt-0.5" fill="none">
              <path
                d="M16 12 Q130 2 244 12"
                stroke="#FBBF24"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
          </div>

          {/* Tagline with Side Dividers */}
          <div className="flex items-center justify-center lg:justify-start gap-3 w-full">
            <span className="h-[1px] w-8 sm:w-10 bg-white/40" />
            <p className="text-xs sm:text-sm font-semibold tracking-wide text-blue-50 whitespace-nowrap">
              Smart PG &amp; Resident Management
            </p>
            <span className="h-[1px] w-8 sm:w-10 bg-white/40" />
          </div>

          {/* Glowing "Manage • Track • Grow" Pill */}
          <div className="inline-flex items-center gap-2.5 px-5 py-2 rounded-full bg-blue-900/45 border border-amber-300/75 shadow-[0_0_20px_rgba(251,191,36,0.25)] backdrop-blur-sm">
            <Users className="w-4 h-4 text-white shrink-0" />
            <span className="text-xs sm:text-sm font-bold tracking-wide text-white">
              Manage <span className="text-amber-300 mx-1">•</span> Track{' '}
              <span className="text-amber-300 mx-1">•</span> Grow
            </span>
          </div>

          {/* Desktop-only CTA (so on desktop it sits right under the branding) */}
          <div className="hidden lg:block w-full max-w-sm pt-4 space-y-3">
            <Link
              to="/login"
              className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-blue-50 active:scale-[0.99] text-[#0A2472] font-extrabold text-base shadow-xl shadow-blue-950/40 flex items-center justify-center gap-3 transition"
            >
              <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                <Phone className="w-3.5 h-3.5" />
              </div>
              <span>Continue with Mobile Number</span>
              <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
            </Link>

            <div className="text-center">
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

        {/* ─── HIGH-RES HD LOGO ILLUSTRATION COLUMN ─── */}
        <div className="w-full max-w-md lg:max-w-xl flex flex-col items-center justify-center">
          <div className="w-full rounded-3xl overflow-hidden bg-white shadow-2xl shadow-blue-950/50 border-2 border-white/80 ring-4 ring-amber-300/30">
            <img
              src={appLogo}
              alt="PG Mate Illustration"
              className="w-full h-auto object-contain block"
            />
          </div>
        </div>

        {/* ─── MOBILE-ONLY BOTTOM CTA ─── */}
        <div className="lg:hidden w-full max-w-md space-y-3 pt-1 pb-4">
          <Link
            to="/login"
            className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-blue-50 active:scale-[0.98] text-[#0A2472] font-extrabold text-sm sm:text-base shadow-xl shadow-blue-950/45 flex items-center justify-center gap-3 transition"
          >
            <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
              <Phone className="w-3.5 h-3.5" />
            </div>
            <span>Continue with Mobile Number</span>
            <ArrowRight className="w-4 h-4 text-blue-600 shrink-0" />
          </Link>

          <div className="text-center">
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
    </div>
  );
};
