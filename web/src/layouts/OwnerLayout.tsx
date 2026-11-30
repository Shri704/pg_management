import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { authService } from '../services/auth.service';
import {
  LayoutDashboard,
  QrCode,
  Users,
  Building2,
  FileCheck2,
  Receipt,
  LogOut,
  Smartphone,
  Menu,
  X,
  Sparkles,
  ShieldCheck,
} from 'lucide-react';

export const OwnerLayout: React.FC = () => {
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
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
    { label: 'Dashboard', to: '/owner/dashboard', icon: LayoutDashboard, end: true },
    { label: 'Wall QR Posters', to: '/owner/qr-poster', icon: QrCode },
    { label: 'Student Check-ins', to: '/owner/checkins', icon: FileCheck2 },
    { label: 'Rooms & Beds', to: '/owner/properties', icon: Building2 },
    { label: 'Residents & Rent', to: '/owner/tenants', icon: Users },
    { label: 'Police Verification', to: '/owner/police-verification', icon: ShieldCheck },
  ];

  return (
    <div className="flex h-screen bg-slate-50 font-sans overflow-hidden">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex w-64 bg-slate-900 text-white flex-col justify-between border-r border-slate-800">
        <div>
          {/* Logo */}
          <div className="p-5 border-b border-slate-800 flex items-center space-x-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-600 flex items-center justify-center font-black text-white shadow-md shadow-blue-500/20 text-sm">
              PG
            </div>
            <div>
              <div className="text-sm font-bold tracking-tight text-white leading-none">
                {currentUser?.orgName || 'PG Business Suite'}
              </div>
              <div className="text-[10px] text-blue-400 font-semibold uppercase tracking-wider mt-1">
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
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Navbar */}
        <header className="h-16 bg-white border-b border-slate-200 px-4 md:px-8 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="md:hidden p-2 rounded-xl text-slate-600 hover:bg-slate-100"
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
            <div className="text-sm font-bold text-slate-800 hidden sm:block">
              {currentUser?.orgName || 'Hostel Operations Portal'}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <NavLink
              to="/owner/police-verification"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-rose-50 text-rose-700 text-xs font-bold hover:bg-rose-100 transition border border-rose-200"
            >
              <ShieldCheck size={15} />
              <span>Police Verification</span>
            </NavLink>

            <NavLink
              to="/owner/qr-poster"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 text-blue-700 text-xs font-bold hover:bg-blue-100 transition border border-blue-200"
            >
              <QrCode size={15} />
              <span>Wall QR Code</span>
            </NavLink>

            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-blue-600 text-white flex items-center justify-center font-bold text-xs shadow-sm">
                {currentUser?.full_name ? currentUser.full_name[0] : 'O'}
              </div>
              <div className="text-right hidden sm:block">
                <div className="text-xs font-bold text-slate-900 leading-none">
                  {currentUser?.full_name || 'Owner'}
                </div>
                <div className="text-[10px] text-emerald-600 font-semibold mt-0.5">● Active Session</div>
              </div>
            </div>
          </div>
        </header>

        {/* Mobile Navigation Drawer */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-slate-900 text-white p-4 border-b border-slate-800 space-y-1 z-30">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition ${
                      isActive ? 'bg-blue-600 text-white' : 'text-slate-400 hover:text-white'
                    }`
                  }
                >
                  <Icon size={18} />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
            <button
              onClick={handleSignOut}
              className="flex items-center space-x-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-400 hover:bg-rose-500/10 w-full transition mt-2"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        )}

        {/* Dynamic Page Outlet */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};
