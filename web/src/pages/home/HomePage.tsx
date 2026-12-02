import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight } from 'lucide-react';
import appLogo from '../../assets/logo.png';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-white via-blue-50/40 to-white flex flex-col items-center justify-between p-5 sm:p-8 font-sans selection:bg-blue-600 selection:text-white">
      {/* Top spacer for balanced vertical centering */}
      <div className="h-4 sm:h-6" />

      {/* Center Logo / Hero Artwork */}
      <div className="w-full max-w-md flex flex-col items-center text-center space-y-6 my-auto">
        <div className="w-full rounded-3xl overflow-hidden shadow-xl shadow-blue-900/10 border border-slate-100 bg-white">
          <img
            src={appLogo}
            alt="PG Manager App Logo"
            className="w-full h-auto object-cover block"
          />
        </div>

        <div className="space-y-1">
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            PG Manager
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium">
            Smart PG &amp; Resident Management
          </p>
        </div>
      </div>

      {/* Bottom Action Area */}
      <div className="w-full max-w-md space-y-3 pb-4 sm:pb-6 pt-6">
        <Link
          to="/login"
          className="w-full py-4 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 active:scale-[0.99] text-white font-extrabold text-sm sm:text-base shadow-lg shadow-blue-600/25 flex items-center justify-center gap-3 transition"
        >
          <Phone className="w-5 h-5" />
          <span>Continue with Mobile Number</span>
          <ArrowRight className="w-5 h-5" />
        </Link>

        <div className="text-center pt-1">
          <Link
            to="/owner/register"
            className="text-xs font-bold text-slate-500 hover:text-blue-600 transition"
          >
            New PG Owner? <span className="text-blue-600 underline underline-offset-2">Register your PG</span>
          </Link>
        </div>
      </div>
    </div>
  );
};
