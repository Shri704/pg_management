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
  ShieldCheck,
  UserCircle2,
  Briefcase,
} from 'lucide-react';

export const OwnerLayout: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    if (!currentUser || (currentUser.role !== 'owner' && currentUser.role !== 'super_admin')) {
      navigate('/login', { replace: true });
    }
  }, [currentUser, navigate]);

  const navItems = [
    { label: 'Dashboard', shortLabel: 'Home', to: '/owner/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Rooms & Beds', shortLabel: 'Rooms', to: '/owner/properties', icon: Building2 },
    { label: 'Resident Check-ins', shortLabel: 'Check-ins', to: '/owner/checkins', icon: FileCheck2 },
    { label: 'Residents & Rent', shortLabel: 'Residents', to: '/owner/tenants', icon: Users },
    { label: 'Wall QR Posters', shortLabel: 'Wall QR', to: '/owner/qr-poster', icon: QrCode },
    { label: 'PG Operations', shortLabel: 'Ops', to: '/owner/operations', icon: Briefcase },
    { label: 'Police Verification', shortLabel: 'Police', to: '/owner/police-verification', icon: ShieldCheck },
  ];

  return (
    <div className="flex h-[100dvh] pg-ambient-bg font-sans overflow-hidden">
      {/* Desktop Sidebar — Deep Espresso Champagne Gold */}
      <aside className="hidden md:flex w-64 bg-[#2E1A05] text-[#FFF5E1] flex-col justify-between border-r border-[#A66B2E]/35 shrink-0">
        <div>
          {/* Logo */}
          <div className="p-5 border-b border-[#A66B2E]/35 flex items-center space-x-3">
            <img
              src={appLogo}
              alt="PG Mate Logo"
              className="w-12 h-9 object-contain shrink-0 drop-shadow-md"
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

        {/* Desktop Sidebar Footer — Clickable Profile Card (Logout is inside Profile) */}
        <div className="p-4 border-t border-blue-900/60">
          <NavLink
            to="/owner/profile"
            className={({ isActive }) =>
              `px-3 py-2.5 rounded-xl border flex items-center gap-2.5 transition ${
                isActive
                  ? 'bg-blue-600/30 border-amber-400/60 text-white'
                  : 'bg-white/5 border-white/10 hover:bg-white/10 text-blue-100'
              }`
            }
          >
            <UserCircle2 className="w-7 h-7 text-amber-400 shrink-0" />
            <div className="overflow-hidden">
              <p className="text-xs font-bold text-white truncate">{currentUser?.full_name || 'PG Profile'}</p>
              <p className="text-[10px] text-blue-200/80">PG Settings &amp; Logout</p>
            </div>
          </NavLink>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Dynamic Page Outlet with bottom padding on mobile for floating pill nav */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-28 md:pb-8">
          <Outlet />
        </main>

        {/* Floating Pill Mobile Bottom Navigation Bar (Warm Ivory Champagne Glass) */}
        <div
          className="md:hidden fixed bottom-3 left-3 right-3 z-50 flex justify-center pointer-events-none"
          style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
        >
          <nav className="pointer-events-auto w-full max-w-md rounded-full bg-[#FFF5E1]/95 backdrop-blur-xl border border-[#D1A450]/55 px-2 py-1.5 flex items-center justify-between shadow-[0_12px_34px_rgba(20,10,2,0.55),0_2px_10px_rgba(209,164,80,0.25)]">
            {navItems.slice(0, 5).map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  aria-label={item.label}
                  title={item.label}
                  className={({ isActive }) =>
                    `relative flex items-center justify-center h-11 px-3.5 rounded-full transition-all duration-200 ${
                      isActive
                        ? 'bg-[#F2D7A4]/70 text-[#2E1A05] shadow-inner'
                        : 'text-[#2E1A05]/80 hover:text-[#2E1A05] hover:bg-[#F2D7A4]/30'
                    }`
                  }
                >
                  {({ isActive }) => {
                    const pendingCount =
                      item.to === '/owner/checkins'
                        ? Number(localStorage.getItem('pg_owner_pending_checkins_count') || 0)
                        : 0;
                    return (
                      <div className="relative">
                        <Icon size={22} strokeWidth={isActive ? 2.5 : 2.1} />
                        {pendingCount > 0 && (
                          <span className="absolute -top-1.5 -right-2 min-w-[18px] h-[18px] px-1 rounded-full bg-[#FF3B4E] text-white text-[10px] font-black flex items-center justify-center shadow-sm">
                            {pendingCount}
                          </span>
                        )}
                      </div>
                    );
                  }}
                </NavLink>
              );
            })}

            {/* Right Circular Profile Avatar (matches floating pill style) */}
            <NavLink
              to="/owner/profile"
              aria-label="PG Profile"
              title="PG Profile & Settings"
              className={({ isActive }) =>
                `flex items-center justify-center h-11 px-2.5 rounded-full transition-all duration-200 ${
                  isActive ? 'bg-[#F2D7A4]/70' : 'hover:bg-[#F2D7A4]/30'
                }`
              }
            >
              {({ isActive }) => (
                <div
                  className={`w-8 h-8 rounded-full bg-gradient-to-br from-[#5C3311] via-[#A66B2E] to-[#D1A450] text-[#FFF5E1] font-black text-xs flex items-center justify-center shadow-sm transition ${
                    isActive ? 'ring-2 ring-[#2E1A05] ring-offset-1 ring-offset-[#FFF5E1]' : 'ring-1 ring-[#A66B2E]/50'
                  }`}
                >
                  {(currentUser?.orgName || currentUser?.full_name || 'P')[0].toUpperCase()}
                </div>
              )}
            </NavLink>
          </nav>
        </div>
      </div>
    </div>
  );
};
