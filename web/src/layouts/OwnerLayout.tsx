import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import appLogo from '../assets/logo.png';
import {
  LayoutDashboard,
  QrCode,
  Users,
  Building2,
  FileCheck2,
  Receipt,
  LogOut,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

export const OwnerLayout: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    if (!currentUser || (currentUser.role !== 'owner' && currentUser.role !== 'super_admin')) {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const handleSignOut = () => {
    authService.logout();
    navigate('/login');
  };

  const navItems = [
    { label: 'Dashboard', shortLabel: 'Home', to: '/owner/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Rooms & Beds', shortLabel: 'Rooms', to: '/owner/properties', icon: Building2 },
    { label: 'Resident Check-ins', shortLabel: 'Check-ins', to: '/owner/checkins', icon: FileCheck2 },
    { label: 'Residents & Rent', shortLabel: 'Residents', to: '/owner/tenants', icon: Users },
    { label: 'Wall QR Posters', shortLabel: 'Wall QR', to: '/owner/qr-poster', icon: QrCode },
    { label: 'Police Verification', shortLabel: 'Police', to: '/owner/police-verification', icon: ShieldCheck },
  ];

  return (
    <div className="flex h-[100dvh] pg-ambient-bg font-sans overflow-hidden">
      {/* Desktop Sidebar (Only visible on screens >= 768px) */}
      <aside className="hidden md:flex w-64 bg-[#09215E] text-white flex-col justify-between border-r border-blue-900/60 shrink-0">
        <div>
          {/* Logo */}
          <div className="p-5 border-b border-blue-900/60 flex items-center space-x-3">
            <img
              src={appLogo}
              alt="PG Mate Logo"
              className="w-10 h-10 rounded-2xl object-cover shadow-md border border-white/20 bg-white shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-black tracking-tight text-white leading-none truncate">
                {currentUser?.orgName || 'PG Mate'}
              </div>
              <div className="text-[10px] text-amber-300 font-semibold uppercase tracking-wider mt-1">
                Owner Dashboard
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-3 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive
                        ? 'bg-blue-600 text-white shadow-md shadow-blue-600/20'
                        : 'text-slate-400 hover:text-white hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </nav>
        </div>

        {/* User Card & Sign Out */}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <div className="px-3 py-2 rounded-xl bg-slate-800/60 border border-slate-700/50 flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-500/20 border border-blue-400/40 text-blue-400 flex items-center justify-center text-xs font-bold">
              {currentUser?.full_name ? currentUser.full_name[0] : 'O'}
            </div>
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">{currentUser?.full_name || 'PG Owner'}</p>
              <p className="text-[10px] text-slate-400">+91 {currentUser?.phone}</p>
            </div>
          </div>

          <button
            onClick={handleSignOut}
            className="flex items-center space-x-3 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 w-full transition"
          >
            <LogOut size={16} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Navbar — Deep Sapphire Glass (No stray M circle) */}
        <header className="h-14 md:h-16 bg-[#0B1D4A]/95 backdrop-blur-xl border-b border-blue-400/20 px-4 md:px-8 flex items-center justify-between shrink-0 shadow-md">
          <div className="flex items-center gap-2.5 min-w-0">
            <img
              src={appLogo}
              alt="PG Mate"
              className="md:hidden w-8 h-8 rounded-xl object-cover bg-white border border-white/25 shrink-0"
            />
            <div className="min-w-0">
              <div className="text-sm font-black text-white leading-tight truncate">
                {currentUser?.orgName || 'PG Mate'}
              </div>
              <div className="text-[10px] text-amber-300 font-semibold md:hidden">
                PG Mate Owner
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <NavLink
              to="/owner/police-verification"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-blue-100 text-xs font-bold hover:bg-white/20 transition border border-white/15"
            >
              <ShieldCheck size={14} className="text-amber-300" />
              <span>Police</span>
            </NavLink>

            <NavLink
              to="/owner/qr-poster"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 text-blue-100 text-xs font-bold hover:bg-white/20 transition border border-white/15"
            >
              <QrCode size={14} className="text-amber-300" />
              <span>Wall QR</span>
            </NavLink>

            <button
              onClick={handleSignOut}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-rose-500/25 text-blue-100 hover:text-rose-200 border border-white/15 text-xs font-bold transition"
              title="Sign Out"
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </header>

        {/* Dynamic Page Outlet with bottom padding on mobile for the bottom nav */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <Outlet />
        </main>

        {/* Deep Sapphire Mobile Bottom Navigation Bar */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-[#0B1D4A]/95 backdrop-blur-xl border-t border-blue-400/20 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] px-1 flex items-center justify-around shadow-[0_-6px_24px_rgba(5,14,42,0.45)]">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center flex-1 py-1 px-0.5 rounded-xl transition ${
                    isActive
                      ? 'text-amber-300 font-bold'
                      : 'text-blue-200/70 hover:text-white font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition ${
                        isActive ? 'bg-amber-400/20 text-amber-300 scale-105' : 'text-blue-200/75'
                      }`}
                    >
                      <Icon size={18} />
                    </div>
                    <span className="text-[10px] mt-0.5 tracking-tight leading-none text-center truncate max-w-full">
                      {item.shortLabel}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
        </nav>
      </div>
    </div>
  );
};
