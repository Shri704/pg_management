import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import {
  ArrowRight,
  ArrowLeft,
  Eye,
  EyeOff,
  Clock,
  Lock,
} from 'lucide-react';

export const OwnerAuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get('mode') === 'login' ? 'login' : 'signup';
  const [isSignUp, setIsSignUp] = useState(initialMode === 'signup');

  const [fullName, setFullName] = useState('');
  const [orgName, setOrgName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [isSubmittedForApproval, setIsSubmittedForApproval] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanPhone = phone.trim().replace(/\D/g, '');
    if (cleanPhone.length < 10) {
      setError('Enter a valid 10-digit mobile number.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (isSignUp) {
      if (!fullName.trim()) {
        setError('Enter your full name.');
        return;
      }
      if (!orgName.trim()) {
        setError('Enter your PG name.');
        return;
      }
      if (password !== confirmPassword) {
        setError('Passwords do not match.');
        return;
      }
    }

    setLoading(true);
    try {
      if (isSignUp) {
        await authService.registerOwner(cleanPhone, password, fullName.trim(), orgName.trim());
        setIsSubmittedForApproval(true);
      } else {
        await authService.login(cleanPhone, password);
        navigate('/owner/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setLoading(false);
    }
  };

  if (isSubmittedForApproval) {
    return (
      <div className="relative min-h-[100dvh] pg-ambient-bg flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
        <div className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-amber-300/25 blur-3xl animate-float-slow" />
        <div className="relative z-10 w-full max-w-md gform-card border-t-[6px] border-t-amber-500 p-6 sm:p-8 text-center space-y-5 animate-scale-in">
          <div className="w-14 h-14 bg-amber-50 border border-amber-200 text-amber-600 rounded-2xl flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-black text-slate-900">Approval Pending</h1>
            <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
              <strong>{orgName}</strong> (+91 {phone}) has been submitted for Super Admin approval. You can sign in as soon as it is approved.
            </p>
          </div>
          <Link
            to="/login"
            className="w-full py-3 rounded-xl bg-[#1D4ED8] hover:bg-blue-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative min-h-[100dvh] pg-ambient-bg flex flex-col justify-center items-center p-4 sm:p-6 overflow-hidden">
      {/* Soft Animated Ambient Orbs */}
      <div className="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-blue-400/25 blur-3xl animate-float-slow" />
      <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-indigo-400/25 blur-3xl animate-float-slow" />

      <div className="relative z-10 w-full max-w-md space-y-4 animate-fade-up">
        <Link
          to="/login"
          className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-100 hover:text-amber-300 transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Sign In</span>
        </Link>

        {/* Google Forms Style Top-Accent Frosted Glass Card */}
        <div className="gform-card border-t-[6px] border-t-[#1D4ED8] p-6 sm:p-8">
          <div className="mb-5">
            <div className="inline-flex items-baseline gap-1 mb-1">
              <span className="text-2xl font-black italic tracking-tight text-[#0F295C]">PG</span>
              <span className="text-2xl font-black italic tracking-tight bg-gradient-to-b from-[#FBBF24] to-[#EA580C] bg-clip-text text-transparent">
                Mate
              </span>
            </div>
            <h1 className="text-xl font-black text-slate-900">
              {isSignUp ? 'Register Your PG' : 'Owner Sign In'}
            </h1>
          </div>

          {/* Clean Tab Switcher */}
          <div className="flex bg-slate-100 p-1 rounded-xl mb-5">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                isSignUp ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Register PG
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSignUp(false);
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                !isSignUp ? 'bg-white text-blue-600 shadow-xs' : 'text-slate-500 hover:text-slate-900'
              }`}
            >
              Sign In
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    PG Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="e.g. Royal Living PG"
                    className="gform-input"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Owner Full Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Your full name"
                    className="gform-input"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Mobile Number <span className="text-rose-500">*</span>
              </label>
              <div className="flex items-center border-b-[1.5px] border-slate-300 focus-within:border-blue-600 transition-colors">
                <span className="text-sm font-bold text-slate-400 pr-2">+91</span>
                <input
                  type="tel"
                  inputMode="numeric"
                  required
                  maxLength={10}
                  value={phone}
                  onChange={(e) => setPhone(e.target.value.replace(/\D/g, ''))}
                  placeholder="10-digit mobile number"
                  className="w-full py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Password <span className="text-rose-500">*</span>
              </label>
              <div className="relative flex items-center border-b-[1.5px] border-slate-300 focus-within:border-blue-600 transition-colors">
                <Lock className="w-4 h-4 text-slate-400 mr-2 shrink-0" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min 6 characters"
                  className="w-full py-2 pr-8 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none bg-transparent"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-0 text-slate-400 hover:text-slate-600 p-1"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSignUp && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Confirm Password <span className="text-rose-500">*</span>
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="gform-input"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-[#1D4ED8] hover:bg-blue-700 active:scale-[0.99] text-white font-bold text-sm py-3.5 rounded-xl transition shadow-md shadow-blue-600/20 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              <span>{loading ? 'Submitting...' : isSignUp ? 'Submit Registration' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
