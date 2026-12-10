import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'motion/react';
import {
  User,
  InterpretationRequest,
  SupportedLanguage,
  CommunicationMode
} from '../shared/types';
import {
  Video,
  PhoneCall,
  ArrowRight,
  RefreshCw,
  AlertCircle,
  ChevronDown,
  Check,
  Search,
  Globe,
  FileText,
  MessageSquare,
  Link2,
  Headphones,
  PhoneOff
} from 'lucide-react';
import { workplaceContext, workplaceName, workplaceOf } from '../shared/workplace';

function EthiopiaFlag({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 30 20" className={className} aria-hidden>
      <rect width="30" height="6.67" fill="#078930" />
      <rect y="6.67" width="30" height="6.66" fill="#FCDD09" />
      <rect y="13.33" width="30" height="6.67" fill="#DA121A" />
      <circle cx="15" cy="10" r="4.1" fill="#0F47AF" />
      <path
        d="M15 6.6l.9 2.55h2.7l-2.18 1.58.83 2.55L15 11.7l-2.25 1.58.83-2.55-2.18-1.58h2.7z"
        fill="#FCDD09"
      />
    </svg>
  );
}

function LanguageGlyph({ code }: { code: string }) {
  if (code === 'eng') {
    return <Globe className="h-[18px] w-[18px] text-slate-600" strokeWidth={1.75} />;
  }
  if (code === 'unknown') {
    return (
      <span className="inline-flex h-5 w-7 items-center justify-center rounded-[3px] bg-slate-200 text-[11px] font-bold text-slate-600">
        ?
      </span>
    );
  }
  return <EthiopiaFlag className="h-5 w-7 rounded-[3px] shadow-sm ring-1 ring-black/15" />;
}

const metalPillClass =
  'flex h-[46px] w-full items-center gap-2 rounded-full bg-gradient-to-b from-[#fbfcfe] via-[#e6edf4] to-[#c5d0dc] pl-2.5 pr-1.5 text-left shadow-[inset_0_1px_0_rgba(255,255,255,0.95),inset_0_-2px_3px_rgba(15,23,42,0.1),0_8px_16px_rgba(0,0,0,0.28)] ring-1 ring-white/80 cursor-pointer';

function LanguageSheet({
  title,
  onClose,
  align,
  search,
  children,
}: {
  title: string;
  onClose: () => void;
  align: 'left' | 'right';
  search?: React.ReactNode;
  children: React.ReactNode;
}) {
  const desktopAlign = align === 'right' ? 'right-0' : 'left-0';
  return (
    <>
      {createPortal(
        <div data-language-sheet className="sm:hidden">
          <button
            type="button"
            aria-label="Close language list"
            className="fixed inset-0 z-[80] bg-slate-950/45"
            onClick={onClose}
          />
          <div className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-[81] flex max-h-[70vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl">
            <p className="px-4 pb-1 pt-3.5 text-sm font-bold text-slate-900">{title}</p>
            {search}
            <div className="min-h-0 flex-1 space-y-0.5 overflow-y-auto p-1.5">{children}</div>
          </div>
        </div>,
        document.body,
      )}
      <div className={`absolute z-50 mt-1.5 hidden w-72 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl sm:block ${desktopAlign}`}>
        {search}
        <div className="max-h-64 space-y-0.5 overflow-y-auto p-1.5">{children}</div>
      </div>
    </>
  );
}

function SwapArrows({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="2.15" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M8 7.2a6.2 6.2 0 0 1 9.2 2.1" />
      <path d="M15.2 6.1 17.6 9.4 14.2 10.2" />
      <path d="M16 16.8a6.2 6.2 0 0 1-9.2-2.1" />
      <path d="M8.8 17.9 6.4 14.6 9.8 13.8" />
    </svg>
  );
}

// ── Waiting / searching state component ──────────────────────────────────────
interface WaitingStateProps {
  ringingRequest: InterpretationRequest | undefined;
  interpreterReady: boolean;
  declinedByOther?: boolean;
  sourceLanguage: string;
  targetLanguage: string;
  callMode: 'audio' | 'video';
  organizationName: string;
  languageName: (code?: string) => string;
  onJoinSession: (id: string) => void;
  onBack: () => void;
  onRetry: () => void;
  attempt: number;
  onOpenSupport: () => void;
}

function WaitingState({
  ringingRequest, interpreterReady, declinedByOther, sourceLanguage, targetLanguage,
  callMode, organizationName, languageName, onJoinSession, onBack, onRetry,
  attempt, onOpenSupport,
}: WaitingStateProps) {
  const [elapsed, setElapsed] = React.useState(0);
  const [noAnswer, setNoAnswer] = React.useState(false);

  React.useEffect(() => {
    const timer = setInterval(() => setElapsed((s) => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);

  // After 60 seconds with no interpreter, show the retry option.
  // On second attempt failure, auto-open ORZO Support.
  React.useEffect(() => {
    if (elapsed >= 60 && !interpreterReady) {
      if (attempt >= 2) {
        // Second attempt also failed — go straight to AI support
        onOpenSupport();
      } else {
        setNoAnswer(true);
      }
    }
  }, [elapsed, interpreterReady, attempt, onOpenSupport]);

  const fmt = (s: number) =>
    `${Math.floor(s / 60).toString().padStart(2, '0')}:${(s % 60).toString().padStart(2, '0')}`;
  const countdown = Math.max(0, 60 - elapsed);

  const details = (reference?: string, src = sourceLanguage, tgt = targetLanguage) => (
    <dl className="divide-y divide-white/[0.08] rounded-2xl border border-white/[0.08] bg-white/[0.03] text-left text-sm">
      <div className="flex items-center justify-between gap-4 px-4 py-2.5">
        <dt className="text-white/45">Ref</dt>
        <dd className="truncate font-mono text-xs text-white/85">{reference || '—'}</dd>
      </div>
      <div className="flex items-center justify-between gap-4 px-4 py-2.5">
        <dt className="text-white/45">Languages</dt>
        <dd className="text-right font-semibold text-[#a6eee4]">{languageName(src)} → {languageName(tgt)}</dd>
      </div>
      <div className="flex items-center justify-between gap-4 px-4 py-2.5">
        <dt className="text-white/45">Mode</dt>
        <dd className="text-right text-white/85">{callMode === 'video' ? 'Video' : 'Audio'} · {organizationName}</dd>
      </div>
    </dl>
  );

  const backButton = (label: string) => (
    <button
      type="button"
      onClick={onBack}
      className="h-11 w-full rounded-full text-sm font-semibold text-white/60 transition hover:bg-white/[0.06] hover:text-white cursor-pointer"
    >
      {label}
    </button>
  );

  // Large status icon with optional pulsing halo.
  const statusIcon = (tone: 'teal' | 'emerald' | 'amber' | 'red', icon: React.ReactNode, pulse = false) => {
    const tones = {
      teal: { halo: 'bg-[#2E7370]/30', ring: 'bg-[#2E7370]/20', core: 'from-[#4f9b96] to-[#1f4a48] shadow-[#2E7370]/40' },
      emerald: { halo: 'bg-emerald-400/20', ring: 'bg-emerald-400/15', core: 'from-emerald-400 to-emerald-600 shadow-emerald-500/40' },
      amber: { halo: 'bg-amber-400/20', ring: 'bg-amber-400/10', core: 'from-amber-400 to-amber-600 shadow-amber-500/30' },
      red: { halo: 'bg-red-400/20', ring: 'bg-red-400/10', core: 'from-red-400 to-red-600 shadow-red-500/30' },
    }[tone];
    return (
      <div className="relative mx-auto flex h-36 w-36 items-center justify-center">
        {pulse && (
          <>
            <span className={`absolute inset-0 animate-ping rounded-full ${tones.halo}`} style={{ animationDuration: '2s' }} />
            <span className={`absolute inset-3 animate-ping rounded-full ${tones.halo}`} style={{ animationDuration: '2s', animationDelay: '0.5s' }} />
          </>
        )}
        <span className={`absolute inset-5 rounded-full ${tones.ring}`} />
        <span className={`relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br text-white shadow-2xl ${tones.core}`}>
          {icon}
        </span>
      </div>
    );
  };

  const shell = (children: React.ReactNode) => (
    <div className="space-y-4 text-white">
      <div className="relative overflow-hidden rounded-[2rem] border border-white/10 bg-white/[0.04] px-6 pb-6 pt-8 text-center shadow-2xl shadow-black/40 backdrop-blur-xl">
        <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid opacity-50" />
        <div className="relative">{children}</div>
      </div>
    </div>
  );

  if (declinedByOther) {
    return (
      <>
        {shell(
          <>
            {statusIcon('red', <PhoneOff className="h-8 w-8" />)}
            <h2 className="mt-4 text-2xl font-bold tracking-tight">Call Declined</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/60">
              The call was declined and the session has ended for both sides.
            </p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#2E7370] text-sm font-semibold text-white shadow-lg shadow-[#2E7370]/30 transition hover:bg-[#3a8580] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              Call Again
            </button>
          </>,
        )}
        <div className="mt-2">{backButton('Back to form')}</div>
      </>
    );
  }

  if (interpreterReady && ringingRequest?.activeSessionId) {
    return (
      <>
        {shell(
          <>
            {statusIcon('emerald', <Check className="h-9 w-9" />, true)}
            <span className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-emerald-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-emerald-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Connected
            </span>
            <h2 className="mt-3 text-2xl font-bold tracking-tight">
              {ringingRequest.status === 'in_session' && ringingRequest.assignedInterpreterName
                ? ringingRequest.assignedInterpreterName
                : 'Interpreter'}
            </h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/60">
              {ringingRequest.status === 'in_session' && ringingRequest.assignedInterpreterName
                ? 'Accepted the request and is waiting in the room.'
                : 'Waiting for the interpreter to accept.'}
            </p>
            <button
              type="button"
              onClick={() => onJoinSession(ringingRequest.activeSessionId!)}
              className="mt-6 flex h-14 w-full items-center justify-center gap-2 rounded-full bg-emerald-500 text-[15px] font-semibold text-white shadow-lg shadow-emerald-500/30 transition hover:bg-emerald-400 cursor-pointer"
            >
              {callMode === 'video' ? <Video className="h-5 w-5" /> : <PhoneCall className="h-5 w-5" />}
              Join {callMode === 'video' ? 'video' : 'audio'} call
            </button>
            <div className="mt-5">{details(ringingRequest.reference, ringingRequest.sourceLanguage, ringingRequest.targetLanguage)}</div>
          </>,
        )}
      </>
    );
  }

  if (noAnswer) {
    return (
      <>
        {shell(
          <>
            {statusIcon('amber', <AlertCircle className="h-8 w-8" />)}
            <h2 className="mt-4 text-2xl font-bold tracking-tight">No interpreter available yet</h2>
            <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/60">
              {attempt === 1
                ? 'No interpreter answered on the first try. We will ring again — a second attempt often connects.'
                : 'Still no answer. ORZO Support can help while you wait.'}
            </p>
            <p className="mt-3 text-xs text-white/40">Waited: <span className="font-mono font-semibold text-white">{fmt(elapsed)}</span> · Attempt {attempt} of 2</p>
            <button
              type="button"
              onClick={onRetry}
              className="mt-6 flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#2E7370] text-sm font-semibold text-white shadow-lg shadow-[#2E7370]/30 transition hover:bg-[#3a8580] cursor-pointer"
            >
              <RefreshCw className="h-4 w-4" />
              {attempt === 1 ? 'Try again (second attempt)' : 'Open ORZO Support'}
            </button>
          </>,
        )}
        <div className="mt-2">{backButton('Back to form')}</div>
      </>
    );
  }

  const R = 70;
  const C = 2 * Math.PI * R;
  return (
    <>
      {shell(
        <>
          <span className="inline-flex items-center gap-2 rounded-full bg-[#2E7370]/30 px-3 py-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#a6eee4] ring-1 ring-[#a6eee4]/20">
            <span className="relative flex h-2 w-2 shrink-0">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#a6eee4] opacity-75" style={{ animationDuration: '1.2s' }} />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-[#a6eee4]" />
            </span>
            {attempt === 2 ? 'Ringing (Attempt 2)' : 'Ringing…'}
          </span>

          <div className="relative mx-auto mt-5 h-40 w-40">
            <svg viewBox="0 0 160 160" className="absolute inset-0 h-40 w-40 -rotate-90" aria-hidden>
              <circle cx="80" cy="80" r={R} fill="none" strokeWidth="4" className="stroke-white/[0.08]" />
              <circle
                cx="80" cy="80" r={R} fill="none" strokeWidth="4" strokeLinecap="round"
                stroke="#a6eee4"
                strokeDasharray={C}
                strokeDashoffset={C * (1 - countdown / 60)}
                style={{ transition: 'stroke-dashoffset 1s linear' }}
              />
            </svg>
            <div className="absolute inset-2 flex items-center justify-center">
              <span className="absolute inset-4 animate-ping rounded-full bg-[#2E7370]/30" style={{ animationDuration: '1.8s' }} />
              <span className="relative flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-[#4f9b96] to-[#1f4a48] shadow-2xl shadow-[#2E7370]/40">
                <PhoneCall className="h-8 w-8 animate-pulse" />
              </span>
            </div>
          </div>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-white" title="Countdown timer">{fmt(countdown)}</p>

          <h2 className="mt-3 text-2xl font-bold leading-snug tracking-tight">
            Locating an available interpreter
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-sm leading-6 text-white/60">
            Please stay on this screen. Interpreters are being notified now.
          </p>
          <div className="mt-5 flex h-8 items-end justify-center gap-1.5" aria-hidden>
            {[0.3, 0.6, 1.0, 0.7, 0.4, 0.9, 0.5, 0.8, 0.3].map((h, i) => (
              <span
                key={i}
                className="w-1.5 animate-bounce rounded-full bg-[#a6eee4]/70"
                style={{ height: `${Math.round(h * 28)}px`, animationDelay: `${i * 0.08}s`, animationDuration: '0.9s' }}
              />
            ))}
          </div>
          <div className="mt-6">{details(ringingRequest?.reference)}</div>
        </>,
      )}
      <div className="mt-3">
        <button
          type="button"
          onClick={onBack}
          className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-red-500 text-sm font-semibold text-white shadow-lg shadow-red-500/30 transition hover:bg-red-600 cursor-pointer"
        >
          <PhoneOff className="h-4 w-4" />
          Cancel and back to form
        </button>
      </div>
    </>
  );
}



interface TriageTerminalProps {
  currentUser: User;
  requests: InterpretationRequest[];
  languages: SupportedLanguage[];
  onCreateRequest: (data: {
    sourceLanguage?: string;
    targetLanguage: string;
    isUnknownLanguage?: boolean;
    unknownLanguageNotes?: string;
    serviceCategory: any;
    urgency: any;
    modality: CommunicationMode;
    scheduleType: any;
    scheduledTime?: string;
    minRoutingContext: string;
  }) => Promise<string | undefined | void>;
  onCancelRequest: (reference: string, reason?: string) => Promise<void>;
  onJoinSession: (sessionId: string) => void;
  onOpenFeedback: (sessionId: string) => void;
  initialSourceLanguage?: string | null;
  onOpenSupport?: () => void;
}

export const TriageTerminal: React.FC<TriageTerminalProps> = ({
  currentUser,
  requests,
  languages,
  onCreateRequest,
  onCancelRequest,
  onJoinSession,
  initialSourceLanguage,
  onOpenSupport,
}) => {
  const workplace = workplaceOf(currentUser);
  const [sourceLanguage, setSourceLanguage] = useState(initialSourceLanguage || 'orm');
  const [targetLanguage, setTargetLanguage] = useState('amh');
  const [context, setContext] = useState('');
  const [callMode, setCallMode] = useState<'audio' | 'video'>('audio');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [calling, setCalling] = useState(false);
  const [declinedByOther, setDeclinedByOther] = useState(false);
  const [trackedRef, setTrackedRef] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(1);
  const ringRef = useRef<{ stop: () => void } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const routingContext = context.trim() || workplaceContext(workplace);

    setIsSubmitting(true);
    setCalling(true);
    // No outgoing ring sound — the waiting state is shown silently.
    try {
      const result = await onCreateRequest({
        sourceLanguage: sourceLanguage === 'unknown' ? undefined : sourceLanguage,
        targetLanguage,
        isUnknownLanguage: sourceLanguage === 'unknown',
        unknownLanguageNotes: sourceLanguage === 'unknown' ? 'Unknown dialect reported at desk' : undefined,
        serviceCategory: workplace,
        urgency: 'emergency',
        modality: callMode,
        scheduleType: 'immediate',
        minRoutingContext: routingContext,
      });

      // Keep waiting UI while interpreters ring — never auto-join the call room.
      if (result === 'waiting' || result === 'ringing') {
        return;
      }
      setCalling(false);
      if (result === 'no_interpreter') {
        setError('No interpreter available for this service and language.');
      } else {
        setError('The request was saved. An interpreter will be assigned from the dispatch queue.');
      }
    } catch (err: any) {
      setCalling(false);
      setError(err?.message || 'The request could not be saved.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [sourceOpen, setSourceOpen] = useState(false);
  const [targetOpen, setTargetOpen] = useState(false);
  const [sourceSearch, setSourceSearch] = useState('');
  const sourceDropdownRef = useRef<HTMLDivElement | null>(null);
  const targetDropdownRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!sourceOpen && !targetOpen) return;
    const onOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (target.closest?.('[data-language-sheet]')) return;
      if (sourceDropdownRef.current && !sourceDropdownRef.current.contains(target)) {
        setSourceOpen(false);
      }
      if (targetDropdownRef.current && !targetDropdownRef.current.contains(target)) {
        setTargetOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [sourceOpen, targetOpen]);

  const activeLanguages = languages.filter((l) => l.isActive);
  const filteredSourceLanguages = activeLanguages.filter((lang) => {
    if (lang.code === targetLanguage) return false;
    const q = sourceSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      lang.name.toLowerCase().includes(q) ||
      lang.nativeName.toLowerCase().includes(q) ||
      lang.code.toLowerCase().includes(q)
    );
  });
  const selectedSourceObj = activeLanguages.find((l) => l.code === sourceLanguage);
  const selectedTargetObj = activeLanguages.find((l) => l.code === targetLanguage);
  const sourcePillName =
    sourceLanguage === 'unknown'
      ? 'Other'
      : selectedSourceObj?.name || sourceLanguage.toUpperCase();
  const targetPillName = selectedTargetObj?.name || targetLanguage.toUpperCase();
  const targetLanguageOptions = activeLanguages.filter((lang) => lang.code !== sourceLanguage);

  const handleSourceLanguageChange = (nextSource: string) => {
    setSourceLanguage(nextSource);
    if (nextSource === targetLanguage) {
      const fallback = activeLanguages.find((lang) => lang.code !== nextSource);
      if (fallback) setTargetLanguage(fallback.code);
    }
  };

  const swapLanguages = () => {
    if (sourceLanguage === 'unknown') return;
    setSourceLanguage(targetLanguage);
    setTargetLanguage(sourceLanguage);
    setSourceOpen(false);
    setTargetOpen(false);
  };

  // Derive active request from server state — this means the ringing page
  // shows even on page reload or if the user navigates away and comes back.
  const activeRequest = requests.find(
    (item) =>
      item.requesterId === currentUser.id &&
      ['submitted', 'validating', 'matching', 'assigned', 'pending_matching'].includes(item.status),
  );

  // Only show ring/wait UI after the desk starts a call from this form (no auto call on load).
  const ringingRequest = calling
    ? requests.find(
        (item) =>
          item.requesterId === currentUser.id &&
          ['matching', 'assigned', 'in_session', 'cancelled', 'unresolved'].includes(item.status),
      )
    : activeRequest; // also show if there's already an active request from a previous load

  const interpreterReady =
    Boolean(ringingRequest?.activeSessionId) &&
    (ringingRequest?.status === 'assigned' || ringingRequest?.status === 'in_session');

  // Show the ringing page if either the client just submitted (calling) OR
  // there is already an active request in progress (prevents double-submit).
  const showCalling = calling || Boolean(activeRequest) || declinedByOther;
  const phoneRinging = showCalling && !interpreterReady && !declinedByOther && !isSubmitting;
  const languageName = (code?: string) => languages.find((item) => item.code === code)?.name || (code ? code.toUpperCase() : 'Unknown language');

  // Track active request reference and detect if it is declined/unresolved while waiting.
  useEffect(() => {
    if (ringingRequest?.reference && ['matching', 'assigned', 'in_session'].includes(ringingRequest.status)) {
      setTrackedRef(ringingRequest.reference);
    }
  }, [ringingRequest?.reference, ringingRequest?.status]);

  useEffect(() => {
    if (!showCalling || isSubmitting) return;
    const target = trackedRef
      ? requests.find((item) => item.reference === trackedRef)
      : requests.find((item) => item.requesterId === currentUser.id &&
          ['submitted', 'validating', 'matching', 'assigned', 'pending_matching',
           'completed', 'cancelled', 'expired', 'unresolved', 'in_session'].includes(item.status));
    if (!target) return;
    if (['unresolved', 'cancelled'].includes(target.status)) {
      setDeclinedByOther(true);
    } else if (['completed', 'expired'].includes(target.status)) {
      setCalling(false);
      setDeclinedByOther(false);
      setTrackedRef(null);
      setAttempt(1);
    }
  }, [showCalling, currentUser.id, isSubmitting, requests, trackedRef]);

  useEffect(() => {
    if (!phoneRinging) {
      stopOutgoingRing(ringRef);
      return;
    }
    // No audio ring on the client side — the waiting state is visual only.
    return () => stopOutgoingRing(ringRef);
  }, [phoneRinging]);

  return (
    <div className={`relative w-full flex flex-col items-center justify-center ${showCalling ? 'min-h-[calc(100vh-140px)] bg-[radial-gradient(circle_at_top,_rgba(46,115,112,0.45),transparent_55%),linear-gradient(160deg,#0a1615,#0f2524_60%,#0a1615)]' : 'min-h-[calc(100vh-140px)] pb-16 bg-slate-50'}`}>
      {/* Animated ambient orbs & subtle bottom skyline glow */}
      {!showCalling && (
        <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
          <motion.div
            aria-hidden
            animate={{ x: [0, 30, -15, 0], y: [0, -25, 15, 0], scale: [1, 1.08, 0.96, 1] }}
            transition={{ duration: 14, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute top-24 -right-24 h-96 w-96 rounded-full bg-blue-300/15 blur-3xl"
          />
          <motion.div
            aria-hidden
            animate={{ x: [0, -25, 20, 0], y: [0, 20, -20, 0], scale: [1, 0.94, 1.06, 1] }}
            transition={{ duration: 16, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -bottom-24 -left-24 h-96 w-96 rounded-full bg-blue-200/20 blur-3xl"
          />
        </div>
      )}

      {!showCalling && (
        <motion.div
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="relative w-full overflow-hidden bg-[#13302f] text-white"
        >
          {/* Decorative animated radial glow & Ethiopian-inspired accent ribbon */}
          <motion.div
            aria-hidden
            animate={{ scale: [1, 1.12, 1], opacity: [0.25, 0.4, 0.25] }}
            transition={{ duration: 8, repeat: Infinity, ease: 'easeInOut' }}
            className="pointer-events-none absolute -right-16 -top-24 h-80 w-80 rounded-full bg-[#2E7370]/60 blur-3xl"
          />

          <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
          <div aria-hidden className="pointer-events-none absolute -left-24 bottom-0 h-64 w-96 rounded-full bg-[#2E7370]/40 blur-3xl" />
          <div className="relative z-10 mx-auto max-w-4xl px-5 sm:px-8 pt-8 pb-24 sm:pb-28">
            {/* Top Bar */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 border border-white/15">
                  <span className="text-xs font-bold text-white -translate-x-1 -translate-y-0.5">A</span>
                  <span className="text-xs font-bold text-emerald-300 translate-x-1 translate-y-1">አ</span>
                </div>
                <div>
                  <p className="text-sm font-bold tracking-tight text-white">Live Interpretation Desk</p>
                  <p className="text-[11px] font-medium text-white/70">Connect • Communicate • Include</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/10 border border-emerald-300/30 px-3 py-1 text-xs font-semibold text-emerald-200">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
                </span>
                Ready
              </span>
            </div>

            {/* Hero Copy + Animated Live Badge */}
            <div className="mt-10 flex flex-col sm:flex-row sm:items-end justify-between gap-6">
              <div>
                <h1 className="text-[2rem] sm:text-5xl font-extrabold tracking-tight text-white leading-[1.08]">
                  Request an <span className="text-[#a6eee4]">Interpreter</span>
                </h1>
                <p className="mt-3 text-[15px] sm:text-base text-white/70">
                  Get real-time language support for better communication.
                </p>
                {currentUser.organizationName && (
                  <p className="mt-4 inline-flex max-w-full items-center gap-2 rounded-full border border-white/15 bg-white/5 py-1 pl-3 pr-1 text-xs font-medium text-white/80">
                    <span className="truncate">{currentUser.organizationName}</span>
                    <span className="shrink-0 rounded-full bg-white/15 px-2.5 py-1 font-semibold text-white">{workplaceName(workplace)}</span>
                  </p>
                )}
              </div>

              <motion.div
                animate={{ y: [0, -5, 0] }}
                transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
                className="hidden sm:flex items-center gap-3 rounded-2xl border border-white/15 bg-white/[0.06] p-2 pr-4 backdrop-blur-md shadow-xl shadow-black/20"
              >
                <img
                  src="/ethiopia-hero.jpg"
                  alt="Ethiopian Interpreter"
                  className="h-14 w-14 rounded-xl object-cover object-top ring-2 ring-white/40"
                />
                <div>
                  <p className="text-xs font-extrabold text-white">Ethiopian Desk</p>
                  <div className="mt-1 flex items-end gap-1 h-3">
                    {[0.4, 0.85, 0.55, 1, 0.7].map((h, i) => (
                      <motion.span
                        key={i}
                        animate={{ scaleY: [0.4, 1, 0.4] }}
                        transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.14 }}
                        style={{ height: `${Math.round(h * 12)}px` }}
                        className="w-1 rounded-full bg-emerald-300 origin-bottom"
                      />
                    ))}
                    <span className="ml-1.5 text-[11px] font-bold text-emerald-200">On-Demand</span>
                  </div>
                </div>
              </motion.div>
            </div>
          </div>
        </motion.div>
      )}

      {/* Triage Card */}
      <motion.div
        initial={{ opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
        className={`relative z-10 w-full ${showCalling ? 'max-w-md px-4 py-8' : 'mx-auto max-w-3xl -mt-14 sm:-mt-16 px-4 sm:px-6'}`}
      >
        <div className={showCalling ? '' : 'rounded-3xl border border-slate-200 bg-white p-6 sm:p-9 space-y-6 text-slate-900 shadow-[0_30px_80px_-30px_rgba(15,23,42,0.35)]'}>

        {error && !showCalling && (
          <div className="p-3.5 bg-red-50 border border-red-200 rounded-xl text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-500" />
            <span>{error}</span>
          </div>
        )}

        {showCalling ? (
          <WaitingState
            key={attempt}
            ringingRequest={ringingRequest}
            interpreterReady={interpreterReady}
            declinedByOther={declinedByOther}
            sourceLanguage={sourceLanguage}
            targetLanguage={targetLanguage}
            callMode={callMode}
            organizationName={currentUser.organizationName}
            languageName={languageName}
            onJoinSession={onJoinSession}
            onBack={async () => {
              stopOutgoingRing(ringRef);
              const refToCancel = ringingRequest?.reference || activeRequest?.reference || trackedRef;
              setCalling(false);
              setDeclinedByOther(false);
              setTrackedRef(null);
              setAttempt(1);
              setError(null);
              if (refToCancel && !declinedByOther) {
                try {
                  await onCancelRequest(refToCancel, 'Cancelled by caller');
                } catch {
                  // Request may already be cancelled/completed
                }
              }
            }}
            onRetry={async () => {
              stopOutgoingRing(ringRef);
              setDeclinedByOther(false);
              setTrackedRef(null);
              setCalling(false);
              setAttempt((a) => a + 1);
              await new Promise((r) => setTimeout(r, 100));
              setCalling(true);
              setIsSubmitting(true);
              try {
                await onCreateRequest({
                  sourceLanguage: sourceLanguage === 'unknown' ? undefined : sourceLanguage,
                  targetLanguage,
                  isUnknownLanguage: sourceLanguage === 'unknown',
                  serviceCategory: workplace,
                  urgency: 'emergency',
                  modality: callMode,
                  scheduleType: 'immediate',
                  minRoutingContext: context.trim() || workplaceContext(workplace),
                });
              } catch (err: any) {
                setCalling(false);
                setError(err?.message || 'Could not retry.');
              } finally {
                setIsSubmitting(false);
              }
            }}
            attempt={attempt}
            onOpenSupport={() => { stopOutgoingRing(ringRef); setCalling(false); setAttempt(1); onOpenSupport?.(); }}
          />
        ) : (
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3">
            <span className="text-sm font-semibold text-slate-700">Service</span>
            <span className="rounded-full bg-[#2E7370]/10 px-3 py-1 text-sm font-bold text-[#245B58]">{workplaceName(workplace)}</span>
          </div>
          {/* Languages Row */}
          <div className="rounded-[22px] bg-[radial-gradient(ellipse_at_18%_0%,rgba(255,255,255,0.22),transparent_46%),linear-gradient(180deg,#4b8fd0_0%,#2d6aa8_100%)] px-3 py-3.5 sm:px-4 sm:py-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.28)]">
            <div className="flex flex-col gap-2.5 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] sm:grid-rows-[auto_auto] sm:items-end sm:gap-x-3 sm:gap-y-2">
              <p className="text-[13px] font-medium text-white sm:col-start-1 sm:row-start-1 sm:text-[15px]">From Language</p>

              <div ref={sourceDropdownRef} className={`relative sm:col-start-1 sm:row-start-2 ${sourceOpen ? 'z-30' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    setSourceOpen((open) => !open);
                    setTargetOpen(false);
                  }}
                  className={metalPillClass}
                  aria-haspopup="listbox"
                  aria-expanded={sourceOpen}
                >
                  <LanguageGlyph code={sourceLanguage} />
                  <span className="min-w-0 flex-1 truncate text-[14px] sm:text-[15px] font-semibold text-slate-800">{sourcePillName}</span>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-b from-[#d7dee7] to-[#b4c0cd] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_1px_rgba(0,0,0,0.16)]">
                    <ChevronDown className={`h-4 w-4 text-slate-700 transition-transform ${sourceOpen ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                {sourceOpen && (
                    <LanguageSheet
                      title="From language"
                      align="left"
                      onClose={() => {
                        setSourceOpen(false);
                        setSourceSearch('');
                      }}
                      search={
                        <div className="border-b border-slate-100 bg-slate-50/70 p-2">
                          <div className="relative">
                            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                            <input
                              type="text"
                              value={sourceSearch}
                              onChange={(e) => setSourceSearch(e.target.value)}
                              placeholder="Search language..."
                              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-8 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                            />
                          </div>
                        </div>
                      }
                    >
                        {filteredSourceLanguages.map((lang) => {
                          const selected = lang.code === sourceLanguage;
                          return (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() => {
                                handleSourceLanguageChange(lang.code);
                                setSourceOpen(false);
                                setSourceSearch('');
                              }}
                              className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                                selected ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-100'
                              }`}
                            >
                              <LanguageGlyph code={lang.code} />
                              <span className="min-w-0 flex-1 whitespace-normal leading-snug">{lang.name} ({lang.nativeName})</span>
                              {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                            </button>
                          );
                        })}
                        {('uncertain / other dialect'.includes(sourceSearch.trim().toLowerCase()) || !sourceSearch.trim()) && (
                          <button
                            type="button"
                            onClick={() => {
                              handleSourceLanguageChange('unknown');
                              setSourceOpen(false);
                              setSourceSearch('');
                            }}
                            className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                              sourceLanguage === 'unknown' ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-100'
                            }`}
                          >
                            <LanguageGlyph code="unknown" />
                            <span className="min-w-0 flex-1 whitespace-normal leading-snug">Uncertain / Other Dialect</span>
                            {sourceLanguage === 'unknown' && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                          </button>
                        )}
                        {filteredSourceLanguages.length === 0 && !'uncertain / other dialect'.includes(sourceSearch.trim().toLowerCase()) && (
                          <p className="px-3 py-3 text-xs text-slate-400 text-center">No matching language found.</p>
                        )}
                    </LanguageSheet>
                  )}
              </div>

              <button
                type="button"
                onClick={swapLanguages}
                disabled={sourceLanguage === 'unknown'}
                aria-label="Swap languages"
                className="mx-auto inline-flex h-[46px] w-[46px] items-center justify-center rounded-full bg-gradient-to-b from-[#f7f9fc] via-[#dfe6ee] to-[#b7c3d0] text-slate-600 shadow-[inset_0_1px_0_rgba(255,255,255,0.95),0_6px_12px_rgba(0,0,0,0.28)] ring-1 ring-white/70 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed sm:col-start-2 sm:row-start-2 sm:mx-0"
              >
                <SwapArrows className="h-5 w-5" />
              </button>

              <p className="text-[13px] font-medium text-white sm:col-start-3 sm:row-start-1 sm:text-[15px]">To Language</p>

              <div ref={targetDropdownRef} className={`relative sm:col-start-3 sm:row-start-2 ${targetOpen ? 'z-30' : ''}`}>
                <button
                  type="button"
                  onClick={() => {
                    setTargetOpen((open) => !open);
                    setSourceOpen(false);
                  }}
                  className={metalPillClass}
                  aria-haspopup="listbox"
                  aria-expanded={targetOpen}
                >
                  <LanguageGlyph code={targetLanguage} />
                  <span className="min-w-0 flex-1 truncate text-[14px] sm:text-[15px] font-semibold text-slate-800">{targetPillName}</span>
                  <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-b from-[#d7dee7] to-[#b4c0cd] shadow-[inset_0_1px_0_rgba(255,255,255,0.75),inset_0_-1px_1px_rgba(0,0,0,0.16)]">
                    <ChevronDown className={`h-4 w-4 text-slate-700 transition-transform ${targetOpen ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                {targetOpen && (
                    <LanguageSheet title="To language" align="right" onClose={() => setTargetOpen(false)}>
                        {targetLanguageOptions.map((lang) => {
                          const selected = lang.code === targetLanguage;
                          return (
                            <button
                              key={lang.code}
                              type="button"
                              onClick={() => {
                                setTargetLanguage(lang.code);
                                setTargetOpen(false);
                              }}
                              className={`flex w-full cursor-pointer items-center gap-2 rounded-xl px-2.5 py-2.5 text-left text-sm font-semibold transition-colors ${
                                selected ? 'bg-blue-50 text-blue-700' : 'text-slate-800 hover:bg-slate-100'
                              }`}
                            >
                              <LanguageGlyph code={lang.code} />
                              <span className="min-w-0 flex-1 whitespace-normal leading-snug">{lang.name} ({lang.nativeName})</span>
                              {selected && <Check className="w-3.5 h-3.5 text-blue-600 shrink-0" />}
                            </button>
                          );
                        })}
                    </LanguageSheet>
                  )}
              </div>
            </div>
          </div>

          {/* Context Input */}
          <div>
            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 mb-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <FileText className="w-3.5 h-3.5" />
              </span>
              <span>Context</span>
            </label>
            <div className="relative">
              <MessageSquare className="w-4 h-4 text-slate-400 absolute left-3.5 top-4 pointer-events-none" />
              <input
                type="text"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder={workplaceContext(workplace)}
                className="w-full h-12 pl-10 pr-4 text-sm border border-slate-200 hover:border-slate-300 rounded-xl bg-white text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 transition"
              />
            </div>
          </div>

          {/* Call Preference (Audio vs Video) */}
          <div>
            <label className="flex items-center gap-2.5 text-sm font-semibold text-slate-800 mb-2.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <PhoneCall className="w-3.5 h-3.5" />
              </span>
              <span>Call Preference</span>
            </label>
            <div className="grid grid-cols-2 gap-3.5">
              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setCallMode('audio')}
                aria-pressed={callMode === 'audio'}
                className={`h-14 sm:h-16 px-3 sm:px-4 gap-2 rounded-xl border font-semibold text-sm whitespace-nowrap flex items-center justify-between transition-all cursor-pointer ${
                  callMode === 'audio'
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <span className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200"><PhoneCall className="w-4 h-4" /></span>
                  <PhoneCall className="sm:hidden w-4 h-4" />
                  <span>Audio Call</span>
                </span>
                {callMode === 'audio' ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                ) : (
                  <span className="h-5 w-5 rounded-full border-2 border-slate-300" />
                )}
              </motion.button>

              <motion.button
                type="button"
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => setCallMode('video')}
                aria-pressed={callMode === 'video'}
                className={`h-14 sm:h-16 px-3 sm:px-4 gap-2 rounded-xl border font-semibold text-sm whitespace-nowrap flex items-center justify-between transition-all cursor-pointer ${
                  callMode === 'video'
                    ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500 text-blue-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <span className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg bg-white ring-1 ring-slate-200"><Video className="w-4 h-4" /></span>
                  <Video className="sm:hidden w-4 h-4" />
                  <span>Video Call</span>
                </span>
                {callMode === 'video' ? (
                  <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-blue-600 text-white">
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  </span>
                ) : (
                  <span className="h-5 w-5 rounded-full border-2 border-slate-300" />
                )}
              </motion.button>
            </div>
          </div>

          {/* Connect with Interpreter Button */}
          <div className="pt-6 border-t border-slate-100">
            <motion.button
              type="submit"
              disabled={isSubmitting}
              whileHover={{ scale: 1.01, y: -1 }}
              whileTap={{ scale: 0.99 }}
              className="w-full h-14 rounded-xl bg-[#2E7370] hover:bg-[#245B58] text-white font-semibold text-[15px] transition-colors shadow-lg shadow-[#2E7370]/30 flex items-center justify-center gap-2.5 cursor-pointer disabled:opacity-60"
            >
              {isSubmitting ? (
                <>
                  <RefreshCw className="w-4 h-4 animate-spin text-white" />
                  <span>Connecting to Call...</span>
                </>
              ) : (
                <>
                  <Link2 className="w-4 h-4" />
                  <span>Connect with Interpreter</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </motion.button>
          </div>
        </form>
        )}
        </div>
      </motion.div>
    </div>
  );
};

function stopOutgoingRing(ringRef: React.MutableRefObject<{ stop: () => void } | null>) {
  ringRef.current?.stop();
  ringRef.current = null;
}
