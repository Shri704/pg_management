import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { authService } from '../../services/auth.service';
import { ArrowRight, ArrowLeft, Eye, EyeOff, Clock, Lock } from 'lucide-react';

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
      <div className="min-h-[100dvh] pg-ambient-bg flex flex-col justify-center items-center p-4 sm:p-6">
        <div className="w-full max-w-md gform-card border-t-[6px] border-t-amber-400 p-6 sm:p-8 text-center space-y-5 animate-scale-in">
          <div className="w-14 h-14 bg-amber-400/20 border border-amber-300/40 text-amber-300 rounded-2xl flex items-center justify-center mx-auto">
            <Clock className="w-7 h-7" />
          </div>
          <div>
            <h1 className="text-xl font-black text-white">Approval Pending</h1>
            <p className="text-xs text-amber-100/90 mt-1.5 leading-relaxed">
              <strong>{orgName}</strong> (+91 {phone}) has been submitted for Super Admin approval. You can sign in as soon as it is approved.
            </p>
          </div>
          <Link
            to="/login"
            className="w-full py-3.5 rounded-xl bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] text-[#4C1108] font-black text-xs flex items-center justify-center gap-2 transition"
          >
            <span>Go to Sign In</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] pg-ambient-bg flex flex-col">
      {/* Clean Top Bar: Back Button on Left + PG Mate Centered Upwards */}
      <header className="w-full max-w-md mx-auto px-4 pt-5 pb-2 flex items-center justify-between">
        <Link
          to="/login"
          aria-label="Back to Sign In"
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

      <main className="flex-1 flex flex-col justify-center items-center px-4 pb-10 pt-2">
        <div className="w-full max-w-md gform-card border-t-[6px] border-t-amber-400 p-6 sm:p-8 animate-fade-up">
          <h1 className="text-2xl font-black text-white mb-5">
            {isSignUp ? 'Register Your PG' : 'Owner Sign In'}
          </h1>

          {/* Clean Tab Switcher */}
          <div className="flex bg-black/25 p-1 rounded-xl mb-5 border border-amber-200/15">
            <button
              type="button"
              onClick={() => {
                setIsSignUp(true);
                setError('');
              }}
              className={`flex-1 py-2 text-xs font-bold rounded-lg transition ${
                isSignUp ? 'bg-amber-400 text-[#4C1108] shadow-xs' : 'text-amber-100/80 hover:text-white'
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
                !isSignUp ? 'bg-amber-400 text-[#4C1108] shadow-xs' : 'text-amber-100/80 hover:text-white'
              }`}
            >
              Sign In
            </button>
          </div>

          {error && (
            <div className="mb-4 p-3 bg-rose-500/25 border border-rose-300/40 text-rose-100 text-xs font-medium rounded-xl animate-scale-in">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isSignUp && (
              <>
                <div>
                  <label className="block text-xs font-bold text-amber-100 mb-1.5">
                    PG Name <span className="text-amber-400">*</span>
                  </label>
                  <div className="flex items-center rounded-xl bg-[#3A0E0A]/80 border border-amber-200/25 px-3.5 focus-within:border-amber-400 transition-colors">
                    <input
                      type="text"
                      required
                      value={orgName}
                      onChange={(e) => setOrgName(e.target.value)}
                      placeholder="e.g. Royal Living PG"
                      className="bg-transparent w-full py-2.5 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-amber-100 mb-1.5">
                    Owner Full Name <span className="text-amber-400">*</span>
                  </label>
                  <div className="flex items-center rounded-xl bg-[#3A0E0A]/80 border border-amber-200/25 px-3.5 focus-within:border-amber-400 transition-colors">
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Your full name"
                      className="bg-transparent w-full py-2.5 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                    />
                  </div>
                </div>
              </>
            )}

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
                  className="bg-transparent w-full py-2.5 pl-3 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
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
                  placeholder="Min 6 characters"
                  className="bg-transparent w-full py-2.5 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-amber-200/70 hover:text-white p-1 shrink-0"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {isSignUp && (
              <div>
                <label className="block text-xs font-bold text-amber-100 mb-1.5">
                  Confirm Password <span className="text-amber-400">*</span>
                </label>
                <div className="flex items-center rounded-xl bg-[#3A0E0A]/80 border border-amber-200/25 px-3.5 focus-within:border-amber-400 transition-colors">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Re-enter password"
                    className="bg-transparent w-full py-2.5 text-sm font-medium text-white placeholder:text-amber-100/45 focus:outline-none"
                  />
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-[#FDE047] via-[#FBBF24] to-[#F59E0B] hover:from-[#FEF08A] hover:to-[#FBBF24] active:scale-[0.98] text-[#4C1108] font-black text-sm py-3.5 rounded-xl transition shadow-lg shadow-black/25 disabled:opacity-50 flex items-center justify-center gap-2 mt-2"
            >
              <span>{loading ? 'Submitting...' : isSignUp ? 'Submit Registration' : 'Sign In'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};
