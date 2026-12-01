import React, { useState } from 'react';
import { Lock, UserRound, ShieldCheck, ArrowRight, CheckCircle2, MapPin } from 'lucide-react';

interface LoginPageProps {
  onLogin: (email: string, password: string) => Promise<void>;
}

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
    <div className="min-h-screen bg-gradient-to-br from-[#eef6ff] via-slate-50 to-[#e6f7f1] flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl bg-white rounded-[30px] border border-slate-200/80 shadow-[0_24px_70px_rgba(20,54,93,0.16)] overflow-hidden grid lg:grid-cols-[1.05fr_0.95fr]">
        <section className="relative min-h-[360px] lg:min-h-[620px] bg-gradient-to-br from-[#0d2e6e] via-[#105b7a] to-[#0c7a5f] text-white px-7 py-8 sm:px-12 sm:py-10 overflow-hidden flex flex-col">
          {/* Subtle Ethiopian tricolor accent strip */}
          <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-emerald-400 via-amber-300 to-red-500" />
          <div className="absolute -left-20 -bottom-24 w-72 h-72 rounded-full bg-emerald-400/20" />
          <div className="absolute right-[-80px] top-[-60px] w-64 h-64 rounded-full border-[34px] border-white/10" />
          <div className="absolute right-10 bottom-16 w-28 h-28 rounded-full bg-amber-300/20 blur-sm" />
          <div className="relative z-10 flex flex-col flex-1">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <img src="/orzo-logo.jpg" alt="ORZO Ethiopia" className="w-14 h-14 rounded-full object-cover ring-2 ring-white/40 shadow-lg" />
                <div>
                  <p className="text-lg font-black tracking-[0.2em]">ORZO <span className="text-amber-300">ET</span></p>
                  <p className="text-[10px] uppercase tracking-[0.18em] text-white/75">Ethiopia Language Access</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-white/15 border border-white/25 px-3 py-1 text-[11px] font-bold text-emerald-100">
                <MapPin className="w-3 h-3 text-amber-300" /> Addis Ababa
              </span>
            </div>
            <img
              src="/ethiopia-hero.jpg"
              alt="ORZO Ethiopia Interpreter"
              onError={(e) => {
                (e.currentTarget as HTMLImageElement).src = '/welcome-illustration.png';
              }}
              className="mt-7 w-44 h-44 rounded-3xl object-cover object-top self-start opacity-95 drop-shadow-xl ring-2 ring-white/30"
            />
            <div className="max-w-md pt-6">
              <p className="text-xs font-bold uppercase tracking-[0.22em] text-amber-300">ORZO Ethiopia Desk Portal</p>
              <h1 className="mt-2.5 text-3xl sm:text-4xl font-black tracking-tight">Serving Ethiopia’s languages with care.</h1>
              <p className="mt-3.5 text-sm sm:text-base text-white/85 leading-relaxed">
                Connect Ethiopian hospitals, courts, woreda desks, and humanitarian teams with trusted local interpreters.
              </p>
              <div className="mt-5 grid gap-2.5 text-xs font-medium text-white/95">
                {[
                  'Amharic (አማርኛ), Afaan Oromoo, Tigrinya (ትግርኛ), Somali & more',
                  'Built for Ethiopian hospitals, courts & public services',
                  'Low-bandwidth audio & video optimized for Ethiopia',
                ].map((item) => (
                  <span key={item} className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-2.5 backdrop-blur-sm">
                    <CheckCircle2 className="w-4 h-4 text-amber-300 shrink-0" />
                    {item}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="relative px-7 sm:px-12 py-9 sm:py-12 flex items-center">
          <div className="absolute right-[-45px] bottom-[-50px] w-36 h-36 rounded-full bg-[#dff4f2]" />
          <form onSubmit={handleSubmit} className="relative z-10 w-full max-w-md mx-auto">
            <div className="text-center">
              <div className="flex items-center justify-center gap-2 text-emerald-700 text-xs font-bold uppercase tracking-[0.16em]">
                <ShieldCheck className="w-4 h-4" />
                ORZO Ethiopia · Secure Access
              </div>
              <h2 className="mt-4 text-3xl font-black tracking-tight text-[#0d2e6e]">Welcome back</h2>
              <p className="mt-2 text-sm text-slate-500">Sign in to open your Ethiopian interpretation workspace.</p>
            </div>

            <label className="mt-8 flex items-center gap-3 border border-slate-200 bg-slate-50/70 rounded-xl px-4 py-3.5 transition focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10">
              <UserRound className="w-4 h-4 text-emerald-700" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Work email"
                className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
              />
            </label>

            <label className="mt-4 flex items-center gap-3 border border-slate-200 bg-slate-50/70 rounded-xl px-4 py-3.5 transition focus-within:border-emerald-600 focus-within:ring-4 focus-within:ring-emerald-600/10">
              <Lock className="w-4 h-4 text-emerald-700" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full text-sm outline-none bg-transparent text-slate-800 placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={() => setShowPassword((open) => !open)}
                className="text-[11px] font-bold tracking-wide text-emerald-700 cursor-pointer"
              >
                {showPassword ? 'HIDE' : 'SHOW'}
              </button>
            </label>

            <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                Remember me
              </label>
              <button
                type="button"
                onClick={() => setNotice('Passwords are issued by your Ethiopian institution desk.')}
                className="cursor-pointer text-emerald-700 hover:text-[#0d2e6e] font-semibold"
              >
                Forgot Password?
              </button>
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              className="mt-7 w-full bg-gradient-to-r from-[#0d3b9e] via-[#0e7490] to-[#059669] hover:from-[#0a2f80] hover:to-[#047857] disabled:opacity-60 text-white font-bold py-3.5 rounded-xl cursor-pointer shadow-lg shadow-blue-900/20 transition-all flex items-center justify-center gap-2"
            >
              {isSubmitting ? 'Signing in...' : 'Sign in'}
              {!isSubmitting && <ArrowRight className="w-4 h-4" />}
            </button>

            {notice && <p className="mt-3 text-center text-sm text-red-600">{notice}</p>}
          </form>
        </section>
      </div>
    </div>
  );
};
