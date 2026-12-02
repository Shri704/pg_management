import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { Lock, ArrowRight, Eye, EyeOff, ArrowLeft } from 'lucide-react';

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
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (!password) {
      setError('Enter your password.');
      return;
    }

    setLoading(true);
    try {
      const response = await authService.login(cleanPhone, password);
      const redirectPath = authService.getRedirectPathForRole(response.user.role);
      navigate(redirectPath);
    } catch (err: any) {
      setError(err.message || 'Invalid mobile number or password.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-[100dvh] pg-ambient-bg flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
      {/* Soft Animated Ambient Orbs */}
      <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-blue-400/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-24 -right-24 w-80 h-80 rounded-full bg-indigo-400/25 blur-3xl animate-float-slow" />

      <div className="relative z-10 w-full max-w-md space-y-4 animate-fade-up">
        {/* Back button */}
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-100 hover:text-amber-300 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back</span>
        </Link>

        {/* Google Forms Style Top-Accent Frosted Glass Card */}
        <div className="gform-card border-t-[6px] border-t-[#1D4ED8] p-6 sm:p-8">
          <div className="mb-6">
            <div className="inline-flex items-baseline gap-1 mb-1">
              <span className="text-2xl font-black italic tracking-tight text-[#0F295C]">PG</span>
              <span className="text-2xl font-black italic tracking-tight bg-gradient-to-b from-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent">
                Mate
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900">Sign In</h1>
          </div>

          {error && (
            <div className="mb-5 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center border-b-2 border-slate-200 focus-within:border-blue-600 transition-colors">
                <span className="text-sm font-bold text-slate-400 pr-2.5">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full py-2.5 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center border-b-2 border-slate-200 focus-within:border-blue-600 transition-colors">
                <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="w-full py-2.5 pr-8 text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 text-slate-400 hover:text-slate-600 p-1 transition"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1D4ED8] hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm py-3.5 rounded-xl transition shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-slate-100 flex items-center justify-between text-xs">
            <span className="text-slate-500">New PG Owner?</span>
            <Link
              to="/owner/register"
              className="font-bold text-blue-600 hover:text-blue-700 transition"
            >
              Register PG →
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
};
