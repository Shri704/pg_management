import React, { useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { supabase } from '../lib/supabase';
import { authService } from '../services/auth.service';
import appLogo from '../assets/logo.png';
import {
  LayoutDashboard,
  Building2,
  Users,
  CreditCard,
  Shield,
  Layers,
  LogOut,
} from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const navigate = useNavigate();
  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    if (!currentUser || currentUser.role !== 'super_admin') {
      navigate('/login');
    }
  }, [currentUser, navigate]);

  const handleSignOut = async () => {
    authService.logout();
    await supabase.auth.signOut();
    navigate('/login');
  };

  const navItems = [
    { label: 'Overview', shortLabel: 'Overview', to: '/admin', icon: LayoutDashboard, end: true },
    { label: 'PG Businesses & Approvals', shortLabel: 'Approvals', to: '/admin/owners', icon: Building2 },
    { label: 'All Users', shortLabel: 'Users', to: '/admin/users', icon: Users },
    { label: 'SaaS Plans', shortLabel: 'Plans', to: '/admin/plans', icon: Layers },
    { label: 'Security & Audit', shortLabel: 'Audit', to: '/admin/audit', icon: Shield },
  ];

  return (
    <div className="flex h-[100dvh] pg-ambient-bg font-sans overflow-hidden">
      {/* Desktop Sidebar (Only visible on screens >= 768px) */}
      <aside className="hidden md:flex w-64 shrink-0 bg-[#09215E] text-white flex-col justify-between border-r border-blue-900/60">
        <div>
          {/* Logo */}
          <div className="p-6 border-b border-blue-900/60 flex items-center space-x-3">
            <img
              src={appLogo}
              alt="PG Mate Logo"
              className="w-10 h-10 rounded-xl object-cover shadow-md border border-white/20 bg-white shrink-0"
            />
            <div>
              <div className="text-sm font-black tracking-tight">
                PG <span className="text-amber-400">Mate</span>
              </div>
              <div className="text-[10px] text-blue-300 font-semibold uppercase tracking-wider">
                Super Admin
              </div>
            </div>
          </div>

          {/* Navigation */}
          <nav className="p-4 space-y-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors ${
                      isActive
                        ? 'bg-blue-600 text-white'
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

        {/* Desktop Footer Sign Out */}
        <div className="p-4 border-t border-slate-800">
          <button
            onClick={handleSignOut}
            className="flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 w-full transition-colors"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden relative">
        {/* Top Header */}
        <header className="h-16 bg-white/75 backdrop-blur-xl border-b border-blue-200/70 px-4 md:px-8 flex items-center justify-between shrink-0 shadow-xs">
          <div className="flex items-center gap-3">
            <img
              src={appLogo}
              alt="PG Manager Logo"
              className="md:hidden w-9 h-9 rounded-xl object-cover shadow-sm border border-slate-200 shrink-0"
            />
            <div>
              <div className="text-sm font-bold text-slate-800 leading-tight">
                Platform Control Center
              </div>
              <div className="text-[10px] text-blue-600 font-bold md:hidden uppercase tracking-wider">
                Super Admin
              </div>
            </div>
          </div>

          <div className="flex items-center space-x-2.5">
            <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xs">
              SA
            </div>
            <div className="text-xs font-bold text-slate-900 hidden sm:block">Platform Admin</div>
            <button
              onClick={handleSignOut}
              className="md:hidden p-2 rounded-xl text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition"
              title="Sign Out"
            >
              <LogOut size={18} />
            </button>
          </div>
        </header>

        {/* Dynamic Page Outlet with bottom padding on mobile for the bottom nav */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-24 md:pb-8">
          <Outlet />
        </main>

        {/* Modern Mobile Bottom Navigation Bar (Docked at bottom of screen) */}
        <nav className="md:hidden fixed bottom-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-t border-slate-200/90 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] px-1 flex items-center justify-around shadow-[0_-4px_20px_rgba(15,41,92,0.08)]">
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
                      ? 'text-blue-600 font-bold'
                      : 'text-slate-400 hover:text-slate-600 font-medium'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <div
                      className={`p-1.5 rounded-xl transition ${
                        isActive ? 'bg-blue-50 text-blue-600 scale-105' : 'text-slate-400'
                      }`}
                    >
                      <Icon size={19} />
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
