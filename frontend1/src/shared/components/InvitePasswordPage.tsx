import React, { useMemo, useState } from 'react';
import { ArrowRight, Eye, EyeOff, KeyRound, LockKeyhole } from 'lucide-react';
import type { InterpreterProfile, User } from '../types';
import { api } from '../api';
import { AuthBrandPanel, AuthSplit } from './AuthSplit';

interface InvitePasswordPageProps {
  initialEmail: string;
  onComplete: (result: { token: string; user: User; interpreterProfile: InterpreterProfile | null }) => Promise<void>;
  onBack: () => void;
}

function scorePassword(value: string) {
  let score = 0;
  if (value.length >= 8) score += 1;
  if (value.length >= 12) score += 1;
  if (/[A-Za-z]/.test(value) && /\d/.test(value)) score += 1;
  if (/[^A-Za-z0-9]/.test(value)) score += 1;
  return score;
}

export const InvitePasswordPage: React.FC<InvitePasswordPageProps> = ({ initialEmail, onComplete, onBack }) => {
  const [email, setEmail] = useState(initialEmail);
  const [currentPassword, setCurrentPassword] = useState('');
  const [nextPassword, setNextPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNext, setShowNext] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [checked, setChecked] = useState(false);
  const strength = scorePassword(nextPassword);
  const passwordStarted = checked || nextPassword.length > 0;
  const confirmStarted = checked || confirmPassword.length > 0;
  const problems = useMemo(() => {
    const items: string[] = [];
    if (passwordStarted && nextPassword.length < 8) items.push('At least 8 characters');
    if (passwordStarted && !(/[A-Za-z]/.test(nextPassword) && /\d/.test(nextPassword))) items.push('A letter and a number');
    if (passwordStarted && nextPassword === currentPassword) items.push('Different from the temporary password');
    if (confirmStarted && confirmPassword !== nextPassword) items.push('Confirmation matches');
    return items;
  }, [confirmPassword, confirmStarted, currentPassword, nextPassword, passwordStarted]);
  const ready = email.trim().includes('@')
    && nextPassword.length >= 8
    && /[A-Za-z]/.test(nextPassword)
    && /\d/.test(nextPassword)
    && nextPassword !== currentPassword
    && confirmPassword === nextPassword;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!ready) {
      setChecked(true);
      return;
    }
    setBusy(true);
    setNotice(null);
    try {
      const result = await api.setupPassword(email.trim(), currentPassword, nextPassword);
      setSaved(true);
      window.setTimeout(() => {
        void onComplete(result);
      }, 500);
    } catch (err: unknown) {
      setNotice(err instanceof Error ? err.message : 'Could not save the new password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <AuthSplit brand={<AuthBrandPanel eyebrow="Welcome email" title="Choose the password" accent="only you know" />}>
      <form onSubmit={submit}>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] text-[#0E9384]">
          <KeyRound className="h-4 w-4" />
          Change password
        </div>
        <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-[#0A1B33]">Set your password</h2>
        <p className="mt-2 text-sm text-[#0A1B33]/60">Use the email and temporary password from the ORZO message.</p>

        <label className="mt-5 block">
          <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#0A1B33]/55">Work email</span>
          <input
            type="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="w-full rounded-2xl border border-[#0A1B33]/10 bg-white px-4 py-3.5 text-sm text-[#0A1B33] outline-none focus:border-[#D9A23B] focus:ring-4 focus:ring-[#D9A23B]/20"
          />
        </label>

        <SecretField label="Temporary password" value={currentPassword} shown={showCurrent} onToggle={() => setShowCurrent((open) => !open)} onChange={setCurrentPassword} autoComplete="current-password" />
        <SecretField label="New password" value={nextPassword} shown={showNext} onToggle={() => setShowNext((open) => !open)} onChange={setNextPassword} autoComplete="new-password" />
        {nextPassword.length > 0 && (
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#0A1B33]/10">
            <div
              className={`h-full rounded-full transition-all ${strength >= 3 ? 'bg-[#0E9384]' : strength >= 2 ? 'bg-[#D9A23B]' : 'bg-[#d36b6b]'}`}
              style={{ width: `${Math.max(8, strength * 25)}%` }}
            />
          </div>
        )}
        <SecretField label="Confirm new password" value={confirmPassword} shown={showNext} onToggle={() => setShowNext((open) => !open)} onChange={setConfirmPassword} autoComplete="new-password" />

        {problems.length > 0 && (
          <ul className="mt-5 space-y-1.5">
            {problems.map((problem) => (
              <li key={problem} className="text-sm text-red-600">{problem}</li>
            ))}
          </ul>
        )}

        <button
          type="submit"
          disabled={busy || saved}
          className="mt-7 flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#D9A23B] text-sm font-bold text-[#0A1B33] shadow-lg shadow-[#D9A23B]/25 hover:bg-[#c4922e] disabled:opacity-60"
        >
          {saved ? 'Opening your workspace' : busy ? 'Saving...' : 'Save my password'}
          {!busy && !saved && <ArrowRight className="h-4 w-4" />}
        </button>
        {notice && <p className="mt-3 text-center text-sm text-red-600">{notice}</p>}
        <div className="mt-4 text-center">
          <button type="button" onClick={onBack} className="cursor-pointer text-sm font-semibold text-[#0A1B33]/55 hover:text-[#0E9384]">
            Back to sign in
          </button>
        </div>
      </form>
    </AuthSplit>
  );
};

function SecretField({
  label,
  value,
  shown,
  onToggle,
  onChange,
  autoComplete,
}: {
  label: string;
  value: string;
  shown: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
  autoComplete: string;
}) {
  return (
    <label className="mt-4 block">
      <span className="mb-1.5 block text-[11px] font-bold uppercase tracking-wide text-[#0A1B33]/55">{label}</span>
      <span className="flex items-center gap-3 rounded-2xl border border-[#0A1B33]/10 bg-white px-4 py-3.5 focus-within:border-[#D9A23B] focus-within:ring-4 focus-within:ring-[#D9A23B]/20">
        <LockKeyhole className="h-4 w-4 text-[#0E9384]" />
        <input
          type={shown ? 'text' : 'password'}
          required
          value={value}
          autoComplete={autoComplete}
          onChange={(event) => onChange(event.target.value)}
          className="w-full bg-transparent text-sm text-[#0A1B33] outline-none"
        />
        <button type="button" onClick={onToggle} className="cursor-pointer text-[#0E9384]" aria-label={shown ? 'Hide password' : 'Show password'}>
          {shown ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
        </button>
      </span>
    </label>
  );
}
