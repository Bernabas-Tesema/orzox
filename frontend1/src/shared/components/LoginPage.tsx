import React, { useState } from 'react';
import { Lock, UserRound, ShieldCheck, ArrowRight, Loader2, AlertCircle, Info } from 'lucide-react';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
}

const EthiopianFlag: React.FC<{ className?: string }> = ({ className = 'w-5 h-3.5' }) => (
  <svg viewBox="0 0 36 24" className={`${className} rounded-[3px] shadow-xs shrink-0`} aria-label="Flag of Ethiopia">
    <rect width="36" height="8" y="0" fill="#078930" />
    <rect width="36" height="8" y="8" fill="#FCDD09" />
    <rect width="36" height="8" y="16" fill="#DA121A" />
    <circle cx="18" cy="12" r="5" fill="#0F47AF" />
    <polygon
      points="18,8.2 19,11 21.8,11 19.5,12.7 20.4,15.5 18,13.8 15.6,15.5 16.5,12.7 14.2,11 17,11"
      fill="#FCDD09"
    />
  </svg>
);

export const LoginPage: React.FC<LoginPageProps> = ({ onLogin }) => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [notice, setNotice] = useState<string | null>(null);
  const [noticeTone, setNoticeTone] = useState<'error' | 'info'>('error');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotice(null);
    try {
      await onLogin(email.trim(), password);
    } catch (err: unknown) {
      setNoticeTone('error');
      setNotice(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <aside className="relative hidden overflow-hidden bg-[#0A1B33] text-white lg:flex lg:flex-col lg:justify-between p-12 xl:p-16">
        <div className="absolute inset-0 orzo-grid" aria-hidden="true" />
        <div className="absolute -left-32 bottom-0 h-[28rem] w-[28rem] rounded-full bg-[#0E9384]/50 blur-3xl" aria-hidden="true" />
        <div className="relative flex items-center gap-3">
          <img src="/orzo-logo.jpg" alt="" className="h-11 w-11 rounded-full object-cover ring-1 ring-white/20" />
          <div>
            <p className="text-lg font-bold">ORZO Ethiopia</p>
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/55">Translation &amp; Interpretation</p>
          </div>
        </div>
        <div className="relative">
          <div className="overflow-hidden rounded-3xl border border-white/15 shadow-2xl shadow-black/40">
            <img src="/ethiopia-hero.jpg" alt="" className="aspect-[4/3] w-full object-cover" />
          </div>
          <h2 className="mt-10 text-4xl font-extrabold leading-tight tracking-tight">
            Every Ethiopian voice
            <span className="block bg-gradient-to-r from-[#0E9384] via-emerald-300 to-[#D9A23B] bg-clip-text text-transparent">understood clearly</span>
          </h2>
        </div>
        <p className="relative text-xs text-white/50">© 2026 Addis Ababa, Ethiopia. All rights reserved.</p>
      </aside>

      {/* Form panel */}
      <div className="flex min-h-screen items-center justify-center bg-[#F6F7F4] lg:bg-white px-4 py-10 sm:px-8">
      <div className="w-full max-w-md rounded-3xl border border-slate-200 bg-white shadow-xl shadow-slate-900/5 lg:border-0 lg:shadow-none">
        <form onSubmit={handleSubmit} className="px-7 sm:px-9 py-9 sm:py-10 lg:px-2">
          <div className="text-center lg:text-left">
            <img
              src="/orzo-logo.jpg"
              alt="ORZO Ethiopia"
              className="mx-auto lg:hidden w-14 h-14 rounded-full object-cover ring-1 ring-slate-200"
            />
            <div className="mt-4 lg:mt-0 inline-flex items-center gap-2 rounded-full bg-[#0E9384]/10 px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.16em] text-[#0E9384]">
              <EthiopianFlag className="w-4 h-3" />
              <ShieldCheck className="w-3.5 h-3.5 text-[#0E9384]" />
              <span>ORZO Ethiopia</span>
            </div>
            <h1 className="mt-4 text-3xl sm:text-[2.25rem] font-extrabold tracking-tight text-slate-900">Welcome back</h1>
            <p className="mt-2 text-[15px] text-[#5F6B72]">Sign in to open your Ethiopian interpretation workspace.</p>
          </div>

          <label className="mt-7 flex items-center gap-3 border border-slate-200 bg-white rounded-xl px-4 h-12 transition focus-within:border-[#0E9384] focus-within:ring-4 focus-within:ring-[#0E9384]/15">
            <UserRound className="w-4 h-4 text-[#0E9384]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email"
              aria-label="Work email"
              autoComplete="email"
              className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
            />
          </label>

          <label className="mt-4 flex items-center gap-3 border border-slate-200 bg-white rounded-xl px-4 h-12 transition focus-within:border-[#0E9384] focus-within:ring-4 focus-within:ring-[#0E9384]/15">
            <Lock className="w-4 h-4 text-[#0E9384]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              aria-label="Password"
              autoComplete="current-password"
              className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
            />
            <button
              type="button"
              onClick={() => setShowPassword((open) => !open)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="shrink-0 rounded-md px-1.5 py-1 text-[11px] font-bold tracking-wide text-[#0E9384] hover:bg-[#0E9384]/10 cursor-pointer"
            >
              {showPassword ? 'HIDE' : 'SHOW'}
            </button>
          </label>

          <div className="mt-4 flex items-center justify-between gap-3 text-[13px] text-[#5F6B72]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" className="h-4 w-4 rounded accent-[#0E9384]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => {
                setNoticeTone('info');
                setNotice('Passwords are issued by your Ethiopian institution desk.');
              }}
              className="cursor-pointer text-[#0E9384] hover:text-[#0C7A6E] font-semibold"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D9A23B] font-bold text-[#0A1B33] shadow-lg shadow-[#D9A23B]/25 transition-all hover:bg-[#c4922e] disabled:opacity-70"
          >
            {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
            {isSubmitting ? 'Signing in...' : 'Sign in'}
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>

          {notice && (
            <div
              role={noticeTone === 'error' ? 'alert' : 'status'}
              className={`mt-4 flex items-start gap-2 rounded-xl border px-3.5 py-3 text-sm ${
                noticeTone === 'error'
                  ? 'border-red-200 bg-red-50 text-red-700'
                  : 'border-[#0E9384]/20 bg-[#0E9384]/5 text-[#0C7A6E]'
              }`}
            >
              {noticeTone === 'error' ? <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> : <Info className="mt-0.5 h-4 w-4 shrink-0" />}
              <span>{notice}</span>
            </div>
          )}
        </form>
      </div>
      </div>
    </div>
  );
};
