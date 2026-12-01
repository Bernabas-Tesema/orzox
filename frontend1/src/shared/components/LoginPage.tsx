import React, { useState } from 'react';
import { Lock, UserRound, ShieldCheck, ArrowRight } from 'lucide-react';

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
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotice(null);
    try {
      await onLogin(email.trim(), password);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Sign-in failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-md bg-white rounded-3xl border border-[#8E989E]/30 shadow-[0_24px_70px_rgba(46,115,112,0.12)] overflow-hidden">
        <div className="h-1.5 w-full bg-[#2E7370]" />
        <form onSubmit={handleSubmit} className="px-7 sm:px-9 py-8 sm:py-10">
          <div className="text-center">
            <img
              src="/orzo-logo.jpg"
              alt="ORZO Ethiopia"
              className="mx-auto w-16 h-16 rounded-full object-cover shadow-md ring-2 ring-[#8E989E]/40"
            />
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-[#2E7370]/10 border border-[#2E7370]/20 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#2E7370]">
              <EthiopianFlag className="w-4 h-3" />
              <ShieldCheck className="w-3.5 h-3.5 text-[#2E7370]" />
              <span>ORZO Ethiopia</span>
            </div>
            <h1 className="mt-3 text-2xl sm:text-3xl font-black tracking-tight text-[#2E7370]">Welcome back</h1>
            <p className="mt-1.5 text-sm text-[#8E989E]">Sign in to open your Ethiopian interpretation workspace.</p>
          </div>

          <label className="mt-7 flex items-center gap-3 border border-[#8E989E]/35 bg-slate-50/80 rounded-xl px-4 py-3.5 transition focus-within:border-[#2E7370] focus-within:ring-4 focus-within:ring-[#2E7370]/15">
            <UserRound className="w-4 h-4 text-[#2E7370]" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Work email"
              className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-[#8E989E]"
            />
          </label>

          <label className="mt-4 flex items-center gap-3 border border-[#8E989E]/35 bg-slate-50/80 rounded-xl px-4 py-3.5 transition focus-within:border-[#2E7370] focus-within:ring-4 focus-within:ring-[#2E7370]/15">
            <Lock className="w-4 h-4 text-[#2E7370]" />
            <input
              type={showPassword ? 'text' : 'password'}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Password"
              className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-[#8E989E]"
            />
            <button
              type="button"
              onClick={() => setShowPassword((open) => !open)}
              className="text-[11px] font-bold tracking-wide text-[#2E7370] hover:text-[#245B58] cursor-pointer"
            >
              {showPassword ? 'HIDE' : 'SHOW'}
            </button>
          </label>

          <div className="mt-4 flex items-center justify-between text-xs text-[#8E989E]">
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
              Remember me
            </label>
            <button
              type="button"
              onClick={() => setNotice('Passwords are issued by your Ethiopian institution desk.')}
              className="cursor-pointer text-[#2E7370] hover:text-[#245B58] font-semibold"
            >
              Forgot Password?
            </button>
          </div>

          <button
            type="submit"
            disabled={isSubmitting}
            className="mt-7 w-full bg-[#2E7370] hover:bg-[#245B58] disabled:opacity-60 text-white font-bold py-3.5 rounded-xl cursor-pointer shadow-lg shadow-[#2E7370]/25 transition-all flex items-center justify-center gap-2"
          >
            {isSubmitting ? 'Signing in...' : 'Sign in'}
            {!isSubmitting && <ArrowRight className="w-4 h-4" />}
          </button>

          {notice && <p className="mt-3 text-center text-sm text-red-600">{notice}</p>}
        </form>
      </div>
    </div>
  );
};
