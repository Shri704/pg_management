import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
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
  const [phone, setPhone] = useState('');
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

  // Quick fill helper for developer testing
  const handleDemoFill = (demoPhone: string, demoPass: string) => {
    setPhone(demoPhone);
    setPassword(demoPass);
    setError('');
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col justify-center items-center p-4 selection:bg-blue-600 selection:text-white">
      <div className="w-full max-w-md bg-white rounded-3xl p-6 md:p-8 shadow-2xl border border-slate-100">
        {/* Brand Header - Clean & Neutral for ALL roles */}
        <div className="text-center mb-7">
          <div className="w-14 h-14 bg-gradient-to-tr from-blue-600 to-indigo-600 rounded-2xl flex items-center justify-center text-white mx-auto mb-3 shadow-lg shadow-blue-500/25">
            <span className="font-black text-xl tracking-tight">PG</span>
          </div>
          <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 px-3 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>Smart PG Portal</span>
          </div>
          <h1 className="text-2xl font-black text-slate-900 tracking-tight">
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

        {/* Discreet Test Accounts Pill for Developers / Evaluators */}
        <div className="mt-5 pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between text-[11px] text-slate-400 mb-2">
            <span>Test Accounts (Auto-fill):</span>
          </div>
          <div className="grid grid-cols-3 gap-1.5 text-[10px]">
            <button
              type="button"
              onClick={() => handleDemoFill('9876543210', 'Owner@123')}
              className="py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold truncate transition text-center"
            >
              PG Owner
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('9123456789', 'Student@123')}
              className="py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold truncate transition text-center"
            >
              Resident
            </button>
            <button
              type="button"
              onClick={() => handleDemoFill('9999999999', 'SuperAdmin@123')}
              className="py-1.5 px-2 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-600 font-semibold truncate transition text-center"
            >
              SuperAdmin
            </button>
          </div>
        </div>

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
            Students & Residents: Please scan the QR code posted at your PG entrance to access your admission form and resident portal.
          </p>

          <Link to="/" className="inline-block text-slate-400 hover:text-slate-600 text-[11px] pt-1">
            ← Back to Homepage
          </Link>
        </div>
      </div>
    </div>
  );
};
