import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import appLogo from '../../assets/logo.png';
import {
  Lock,
  ArrowRight,
  Eye,
  EyeOff,
  Sparkles,
  Building2,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialPhone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(0, 10);
  const [phone, setPhone] = useState(initialPhone);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setLoading(true);

    try {
      // Backend automatically detects whether this phone is SuperAdmin, PG Owner, or Resident
      const response = await authService.login(cleanPhone, password);
      const redirectPath = authService.getRedirectPathForRole(response.user.role);
      navigate(redirectPath);
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your phone number and password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[100dvh] bg-gradient-to-b from-[#09215E] via-[#0F295C] to-[#061542] flex flex-col justify-center items-center p-4 sm:p-6 selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 sm:p-8 shadow-2xl shadow-blue-950/50 border border-white/80">
        {/* Brand Header - PG Mate */}
        <div className="text-center mb-6">
          <Link to="/" className="inline-flex flex-col items-center group">
            <div className="inline-flex items-baseline gap-1">
              <span className="text-3xl font-black italic tracking-tight text-[#0F295C]">
                PG
              </span>
              <span className="text-3xl font-black italic tracking-tight bg-gradient-to-b from-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent">
                Mate
              </span>
            </div>
          </Link>
          <h1 className="text-xl font-black text-slate-900 tracking-tight mt-2">
            Sign In to Your Account
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Enter your mobile number and password to access your dashboard
          </p>
        </div>

        {error && (
          <div className="mb-5 p-3.5 bg-rose-50 border border-rose-200 text-rose-700 text-xs rounded-xl flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Universal Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          {/* Mobile Number (10 digits) */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Mobile Number (10 digits)
            </label>
            <div className="relative">
              <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                +91
              </span>
              <input
                type="tel"
                required
                maxLength={10}
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                placeholder="9876543210"
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition"
              />
            </div>
          </div>

          {/* Password */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Password
            </label>
            <div className="relative">
              <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400">
                <Lock className="w-4 h-4" />
              </div>
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-10 py-3 rounded-xl border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white transition"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs py-3.5 rounded-xl transition shadow-md shadow-blue-500/20 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
          >
            <span>{loading ? 'Authenticating...' : 'Sign In'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Clear Onboarding Action Links for New Users */}
        <div className="mt-6 pt-5 border-t border-slate-100 space-y-2.5 text-xs text-center">
          <div className="p-3.5 rounded-2xl bg-blue-50/60 border border-blue-100 flex items-center justify-between gap-3 text-left">
            <div>
              <p className="font-bold text-slate-800">New PG Business?</p>
              <p className="text-[11px] text-slate-500">Register your PG properties & rooms</p>
            </div>
            <Link
              to="/owner/register"
              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-[11px] transition shrink-0 shadow-xs"
            >
              Register PG
            </Link>
          </div>

          <p className="text-[11px] text-slate-400 pt-1">
            Residents: Please scan the QR code posted at your PG entrance to access your admission form and resident portal.
          </p>

          <Link to="/" className="inline-block text-slate-400 hover:text-slate-600 text-[11px] pt-1">
            ← Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
