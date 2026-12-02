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
    <div className="min-h-[100dvh] pg-ambient-bg flex flex-col">
      {/* Clean Top Bar: Back Button on Left + PG Mate Brand Centered Upwards */}
      <header className="w-full max-w-md mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
        <Link
          to="/"
          aria-label="Back to Home"
          className="w-10 h-10 rounded-xl bg-black/25 hover:bg-black/35 border border-amber-200/25 text-white flex items-center justify-center transition active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <Link to="/" className="inline-flex items-baseline gap-1.5">
          <span className="text-2xl font-black italic tracking-tight text-white drop-shadow-sm">
            PG
          </span>
          <span className="text-2xl font-black italic tracking-tight bg-gradient-to-b from-[#FEF08A] via-[#FBBF24] to-[#F59E0B] bg-clip-text text-transparent drop-shadow-sm">
            Mate
          </span>
        </Link>

        <div className="w-10" />
      </header>

      {/* Centered Sign In Card */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 pb-10 pt-2">
        <div className="w-full max-w-md gform-card border-t-[6px] border-t-amber-400 p-6 sm:p-8 animate-fade-up">
          <h1 className="text-2xl font-black text-white mb-6">Sign In</h1>

          {error && (
            <div className="mb-5 p-3 bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-medium rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-amber-100 mb-1.5">
                Mobile Number <span className="text-amber-400">*</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#3A0E0A]/80 border border-amber-200/25 px-3.5 focus-within:border-amber-400 transition-colors">
                <span className="text-sm font-bold text-amber-200 pr-2.5 border-r border-amber-200/20 select-none">
                  +91
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="bg-transparent w-full py-3 pl-3 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-amber-100 mb-1.5">
                Password <span className="text-amber-400">*</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#3A0E0A]/80 border border-amber-200/25 px-3.5 focus-within:border-amber-400 transition-colors">
                <Lock className="w-4 h-4 text-amber-200/70 mr-2.5 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="bg-transparent w-full py-3 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-amber-200/70 hover:text-white p-1 transition shrink-0"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#4C1108] font-black text-sm py-3.5 rounded-xl transition shadow-lg shadow-black/25 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>{loading ? 'Signing in...' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-amber-200/15 flex items-center justify-between text-xs">
            <span className="text-amber-100/80">New PG Owner?</span>
            <Link
              to="/owner/register"
              className="font-extrabold text-amber-300 hover:text-white transition"
            >
              Register PG →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
