import React from 'react';
import { Link } from 'react-router-dom';
import {
  Building2,
  QrCode,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  ArrowRight,
  Bed,
  CreditCard,
  Users,
} from 'lucide-react';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col justify-between selection:bg-blue-600 selection:text-white">
      {/* Top Navigation */}
      <header className="border-b border-slate-800/80 bg-slate-950/80 backdrop-blur px-6 py-4 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-blue-500/25">
              <span className="font-black text-xl tracking-tight">PG</span>
            </div>
            <div>
              <span className="font-extrabold text-base tracking-tight text-white block leading-tight">
                PG Manager
              </span>
              <span className="text-[11px] text-blue-400 font-semibold uppercase tracking-wider">
                Operating System
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="text-xs font-bold text-slate-300 hover:text-white transition px-3.5 py-2 rounded-xl hover:bg-slate-900"
            >
              Sign In
            </Link>
            <Link
              to="/owner/register"
              className="text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-xl transition shadow-md shadow-blue-500/20"
            >
              Register PG Business
            </Link>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <main className="max-w-5xl mx-auto px-6 py-16 md:py-24 flex-1 flex flex-col items-center justify-center text-center">
        <div className="inline-flex items-center gap-1.5 bg-blue-500/10 border border-blue-500/20 px-3.5 py-1 rounded-full text-blue-400 text-xs font-bold uppercase tracking-wider mb-5">
          <Sparkles className="w-3.5 h-3.5" />
          <span>The Next-Gen Smart PG Platform</span>
        </div>

        <h1 className="text-3xl md:text-5xl font-black text-white tracking-tight max-w-3xl leading-tight mb-5">
          Effortless PG & Hostel Management with Instant Wall QR Check-In
        </h1>

        <p className="text-sm md:text-base text-slate-400 max-w-2xl leading-relaxed mb-10">
          Transform your PG operations. Print personalized QR codes for your hostel walls, receive resident admission forms with photo & ID proof, manage room allocations, and collect monthly rent smoothly.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row items-center gap-3.5 w-full max-w-md justify-center mb-16">
          <Link
            to="/owner/register"
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition shadow-lg shadow-blue-500/25 flex items-center justify-center gap-2"
          >
            <span>Register Your PG Business</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/login"
            className="w-full sm:w-auto px-7 py-3.5 rounded-2xl bg-slate-900 hover:bg-slate-800 border border-slate-700 text-white font-bold text-xs transition flex items-center justify-center gap-2"
          >
            <span>PG Sign In</span>
          </Link>
        </div>

        {/* Feature Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 w-full max-w-4xl text-left">
          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400 flex items-center justify-center">
              <QrCode className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-white">Wall QR Code Check-In</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Print high-resolution A4 posters for your entrance. Walk-in residents scan with their phone camera to register instantly.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <ShieldCheck className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-white">SuperAdmin Verified</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              Every PG business is verified and approved by the SuperAdmin panel before launch, ensuring safety and compliance.
            </p>
          </div>

          <div className="bg-slate-900/60 border border-slate-800 rounded-3xl p-6 space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
              <Bed className="w-6 h-6" />
            </div>
            <h3 className="text-base font-extrabold text-white">Rooms & Rent Control</h3>
            <p className="text-xs text-slate-400 leading-relaxed">
              1-click room allotment, live bed availability tracking, automated rent collection, and maintenance management.
            </p>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-900 px-6 py-6 text-xs text-slate-500">
        <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3 text-center sm:text-left">
          <span>PG Management System &copy; {new Date().getFullYear()} • Enterprise SaaS Edition</span>
          <div className="flex items-center gap-4">
            <Link to="/login" className="hover:text-slate-300 transition">
              Sign In
            </Link>
            <span>•</span>
            <Link to="/owner/register" className="hover:text-slate-300 transition">
              Register PG Business
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};
