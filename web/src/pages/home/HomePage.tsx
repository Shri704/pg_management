import React from 'react';
import { Link } from 'react-router-dom';
import { Phone, ArrowRight } from 'lucide-react';
import welcomeScreenImg from '../../assets/welcome-screen.jpg';

export const HomePage: React.FC = () => {
  return (
    <div className="min-h-[100dvh] w-full bg-[#092488] flex items-center justify-center font-sans selection:bg-amber-400 selection:text-slate-900">
      {/* Full-screen on mobile; sleek phone-proportioned card on desktop */}
      <div className="relative w-full min-h-[100dvh] sm:min-h-0 sm:h-[92vh] sm:max-h-[860px] sm:max-w-[430px] sm:rounded-[2.25rem] overflow-hidden shadow-2xl shadow-blue-950/60 flex flex-col justify-end">
        {/* Full-bleed PG Mate Welcome Screen Background */}
        <img
          src={welcomeScreenImg}
          alt="PG Mate — Smart PG & Resident Management"
          className="absolute inset-0 w-full h-full object-cover object-center select-none pointer-events-none"
        />

        {/* Subtle bottom gradient so buttons are always crisp & readable */}
        <div className="absolute inset-x-0 bottom-0 h-56 bg-gradient-to-t from-[#061A66] via-[#07217C]/80 to-transparent pointer-events-none" />

        {/* Bottom Action Area */}
        <div className="relative z-10 w-full px-5 pb-8 pt-6 space-y-3">
          <Link
            to="/login"
            className="w-full py-4 px-6 rounded-2xl bg-white hover:bg-blue-50 active:scale-[0.98] text-[#0A2472] font-extrabold text-sm sm:text-base shadow-xl shadow-blue-950/40 flex items-center justify-center gap-3 transition border border-white/80"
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
    </div>
  );
};
