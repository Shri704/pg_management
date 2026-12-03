import React, { useState, useEffect } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { warmUpServer } from '../../lib/api';
import { Lock, ArrowRight, Eye, EyeOff, ArrowLeft } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialPhone = (searchParams.get('phone') || '').replace(/\D/g, '').slice(0, 10);
  const [phone, setPhone] = useState(initialPhone);
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [slowHint, setSlowHint] = useState(false);
  const [error, setError] = useState('');
  const navigate = useNavigate();

  // Wake Render backend & prefetch dashboard bundles while user types credentials
  useEffect(() => {
    warmUpServer();
    import('../../layouts/OwnerLayout').catch(() => {});
    import('../owner/OwnerDashboardPage').catch(() => {});
    import('../student/StudentDashboardPage').catch(() => {});
  }, []);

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
    setSlowHint(false);
    const hintTimer = setTimeout(() => setSlowHint(true), 3000);
    try {
      const response = await authService.login(cleanPhone, password);
      const redirectPath = authService.getRedirectPathForRole(response.user.role);
      navigate(redirectPath, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Invalid mobile number or password.');
    } finally {
      clearTimeout(hintTimer);
      setLoading(false);
      setSlowHint(false);
    }
  };

  return (
    <div className="min-h-[100dvh] pg-ambient-bg flex flex-col">
      {/* Clean Top Bar: Back Button on Left + PG Mate Brand Centered Upwards */}
      <header className="w-full max-w-md mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
        <Link
          to="/"
          aria-label="Back to Home"
          className="w-10 h-10 rounded-xl bg-[#2E1A05]/80 hover:bg-[#5C3311] border border-[#A66B2E]/50 text-[#FFF5E1] flex items-center justify-center transition active:scale-95"
        >
          <ArrowLeft className="w-4 h-4" />
        </Link>

        <Link to="/" className="inline-flex items-baseline gap-1.5">
          <span className="text-2xl font-black italic tracking-tight text-[#FFF5E1] drop-shadow-sm">
            PG
          </span>
          <span className="text-2xl font-black italic tracking-tight bg-gradient-to-b from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] bg-clip-text text-transparent drop-shadow-sm">
            Mate
          </span>
        </Link>

        <div className="w-10" />
      </header>

      {/* Centered Sign In Card */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 pb-10 pt-2">
        <div className="w-full max-w-md gform-card border-t-[6px] border-t-[#D1A450] p-6 sm:p-8 animate-fade-up">
          <h1 className="text-2xl font-black text-[#FFF5E1] mb-6">Sign In</h1>

          {error && (
            <div className="mb-5 p-3 bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-medium rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-5">
            <div>
              <label className="block text-xs font-bold text-[#F2D7A4] mb-1.5">
                Mobile Number <span className="text-[#D1A450]">*</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/50 px-3.5 focus-within:border-[#D1A450] transition-colors">
                <span className="text-sm font-bold text-[#D1A450] pr-2.5 border-r border-[#A66B2E]/40 select-none">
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
                  className="bg-transparent w-full py-3 pl-3 text-sm font-medium text-[#FFF5E1] placeholder:text-[#F2D7A4]/50 focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-[#F2D7A4] mb-1.5">
                Password <span className="text-[#D1A450]">*</span>
              </label>
              <div className="flex items-center rounded-xl bg-[#2E1A05]/80 border border-[#A66B2E]/50 px-3.5 focus-within:border-[#D1A450] transition-colors">
                <Lock className="w-4 h-4 text-[#D1A450]/80 mr-2.5 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                  className="bg-transparent w-full py-3 text-sm font-medium text-[#FFF5E1] placeholder:text-[#F2D7A4]/50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-[#F2D7A4]/75 hover:text-[#FFF5E1] p-1 transition shrink-0"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#FFF5E1] via-[#F2D7A4] to-[#D1A450] hover:brightness-105 active:scale-[0.98] text-[#2E1A05] font-black text-sm py-3.5 rounded-xl transition shadow-lg shadow-black/30 disabled:opacity-50 flex items-center justify-center gap-2"
            >
              <span>
                {loading ? (slowHint ? 'Waking server, almost ready...' : 'Signing in...') : 'Sign In'}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          <div className="mt-6 pt-5 border-t border-[#A66B2E]/30 flex items-center justify-between text-xs">
            <span className="text-[#F2D7A4]/85">New PG Owner?</span>
            <Link
              to="/owner/register"
              className="font-extrabold text-[#D1A450] hover:text-[#FFF5E1] transition"
            >
              Register PG →
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
};
