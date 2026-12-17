import React, { useEffect, useRef, useState } from 'react';
import { api } from '../shared/api';
import { notifyIncomingCall, prepareCallNotifications } from '../native/notifications';
import {
  User,
  InterpreterProfile,
  Assignment,
  InterpretationRequest,
  SupportedLanguage
} from '../shared/types';
import {
  CheckCircle2,
  AlertTriangle,
  PhoneCall,
  ShieldCheck,
  Star,
  ChevronDown,
  UserRound,
  Languages,
  BadgeCheck,
  History,
  ArrowLeft,
  KeyRound,
  Headphones,
  Clock3,
  Video,
  MapPin,
  Briefcase,
  X,
} from 'lucide-react';
import { HistoryRange, inHistoryRange } from '../shared/historyRange';
import { HistoryRangeControl } from '../shared/components/HistoryRangeControl';
import { ChangePasswordPage } from '../shared/components/ChangePasswordPage';

const SERVICE_NAMES: Record<string, string> = {
  healthcare: 'Healthcare',
  legal_court: 'Court & legal',
  immigration: 'Immigration & refugee',
  public_services: 'Public services',
  ngo_humanitarian: 'Humanitarian',
  education: 'Education',
  business: 'Business & finance',
};

function serviceName(code: string) {
  return SERVICE_NAMES[code] || code.replaceAll('_', ' ');
}

interface InterpreterPortalProps {
  currentUser: User;
  profile: InterpreterProfile | null;
  assignments: Assignment[];
  requests: InterpretationRequest[];
  languages: SupportedLanguage[];
  onToggleAvailability: (status: 'available' | 'busy' | 'offline') => Promise<void>;
  onRespondAssignment: (assignmentId: string, response: 'accepted' | 'rejected', reason?: string) => Promise<void>;
  onJoinSession: (sessionId: string) => void;
  onTakeWaitingCall?: (reference: string) => Promise<void>;
}

export const InterpreterPortal: React.FC<InterpreterPortalProps> = ({
  currentUser,
  profile,
  assignments,
  requests,
  languages,
  onToggleAvailability,
  onRespondAssignment,
  onJoinSession,
  onTakeWaitingCall,
}) => {
  const [rejectingAssignmentId, setRejectingAssignmentId] = useState<string | null>(null);
  const [rejectionReason, setRejectionReason] = useState('clinical_conflict');
  const [customRejectionText, setCustomRejectionText] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [phone, setPhone] = useState(profile?.phone || '');
  const [workstation, setWorkstation] = useState(profile?.currentWorkstation || '');
  const [aboutNote, setAboutNote] = useState(profile?.aboutNote || '');
  const [preferredMode, setPreferredMode] = useState<'audio' | 'video'>(profile?.preferredMode === 'video' ? 'video' : 'audio');
  const [photoUrl, setPhotoUrl] = useState(profile?.photoUrl || '');
  const [profileMessage, setProfileMessage] = useState<string | null>(null);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [detail, setDetail] = useState<'languages' | 'record' | 'history' | null>(null);
  const [historyRange, setHistoryRange] = useState<HistoryRange>('month');
  const [reviews, setReviews] = useState<Array<{ rating: number; comment: string; submittedAt: string; requestReference: string }>>([]);

  useEffect(() => {
    if (!profile) return;
    api.getInterpreterReviews(profile.id).then((result) => setReviews(result.comments)).catch(() => undefined);
  }, [profile?.id, profile?.rating]);

  useEffect(() => {
    if (!profile) return;
    setPhone(profile.phone || '');
    setWorkstation(profile.currentWorkstation || '');
    setAboutNote(profile.aboutNote || '');
    setPreferredMode(profile.preferredMode === 'video' ? 'video' : 'audio');
    setPhotoUrl(profile.photoUrl || '');
  }, [profile?.id]);

  const coversThisCall = (request: InterpretationRequest | undefined) => {
    if (!profile || !request || request.isUnknownLanguage) return false;
    const codes = new Set(profile.supportedLanguages.map((item) => item.languageCode.toLowerCase()));
    const source = String(request.sourceLanguage || '').trim().toLowerCase();
    const target = String(request.targetLanguage || '').trim().toLowerCase();
    if (!source || !target || source === target || source === 'unknown' || target === 'unknown') return false;
    return profile.serviceCategories.includes(request.serviceCategory) && codes.has(source) && codes.has(target);
  };
  const pendingAssignment = assignments.find((item) => {
    if (item.outcome !== 'pending') return false;
    return coversThisCall(requests.find((row) => row.reference === item.requestReference));
  });
  const [now, setNow] = useState(Date.now());
  const expiredFor = useRef<string | null>(null);
  const timeLeft = pendingAssignment
    ? Math.max(0, Math.ceil((new Date(pendingAssignment.expiresAt).getTime() - now) / 1000))
    : 0;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(timer);
  }, []);

  const [dismissedMissedId, setDismissedMissedId] = useState<string | null>(() => {
    try {
      return localStorage.getItem(`orzo-dismissed-missed-${currentUser.id}`);
    } catch {
      return null;
    }
  });

  const dismissMissedCard = (id: string, requestReference?: string) => {
    setDismissedMissedId(id);
    try {
      localStorage.setItem(`orzo-dismissed-missed-${currentUser.id}`, id);
    } catch {
      // ignore
    }
    api.clearWaitingCalls(requestReference ? [requestReference] : [], id).catch(() => undefined);
  };

  useEffect(() => {
    if (!pendingAssignment || timeLeft > 0 || expiredFor.current === pendingAssignment.id) return;
    // Guard against clock-skew instantly expiring a brand-new ring.
    const assignedMs = new Date(pendingAssignment.assignedAt).getTime();
    if (Number.isFinite(assignedMs) && Date.now() - assignedMs < 5000) return;
    expiredFor.current = pendingAssignment.id;
    api.expireAssignment(pendingAssignment.id).catch(() => undefined);
  }, [pendingAssignment, timeLeft]);

  // Native app: ask for notification permission once, then raise a system
  // notification + vibration when a call rings while the app is backgrounded.
  useEffect(() => {
    prepareCallNotifications();
  }, []);
  useEffect(() => {
    if (!pendingAssignment) return;
    const req = requests.find((r) => r.reference === pendingAssignment.requestReference);
    const body = req
      ? `${req.organizationName || 'ORZO'} · ${req.sourceLanguage.toUpperCase()} → ${req.targetLanguage.toUpperCase()}`
      : `Request ${pendingAssignment.requestReference}`;
    notifyIncomingCall(pendingAssignment.id, `${body}. Open ORZO to answer.`).catch(() => undefined);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pendingAssignment?.id]);

  useEffect(() => {
    // No audio ring when interpreter is already in an active session —
    // the waiting call cards in the sidebar are shown instead.
    if (!pendingAssignment || profile?.activeSessionId) return;
    const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return;
    const context = new AudioContextClass();
    let stopped = false;
    const strike = (frequency: number, time: number) => {
      const tone = context.createOscillator();
      const toneGain = context.createGain();
      tone.type = 'sine';
      tone.frequency.setValueAtTime(frequency, time);
      toneGain.gain.setValueAtTime(0.0001, time);
      toneGain.gain.exponentialRampToValueAtTime(0.2, time + 0.01);
      toneGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.42);
      tone.connect(toneGain);
      toneGain.connect(context.destination);
      tone.start(time);
      tone.stop(time + 0.44);

      const mallet = context.createOscillator();
      const malletGain = context.createGain();
      mallet.type = 'sine';
      mallet.frequency.setValueAtTime(frequency * 3.9, time);
      malletGain.gain.setValueAtTime(0.0001, time);
      malletGain.gain.exponentialRampToValueAtTime(0.07, time + 0.004);
      malletGain.gain.exponentialRampToValueAtTime(0.0001, time + 0.09);
      mallet.connect(malletGain);
      malletGain.connect(context.destination);
      mallet.start(time);
      mallet.stop(time + 0.1);
    };
    const phrase: Array<[number, number]> = [
      [0.0, 1318.51],
      [0.18, 1174.66],
      [0.36, 987.77],
      [0.54, 1046.5],
      [0.9, 880],
      [1.08, 783.99],
      [1.26, 659.25],
      [1.62, 783.99],
      [1.8, 880],
      [1.98, 1046.5],
      [2.34, 987.77],
      [2.52, 783.99],
      [2.7, 659.25],
      [3.06, 587.33],
    ];
    const vibrateWithRing = () => {
      if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
      const pattern: number[] = [];
      let cursor = 0;
      phrase.forEach(([offset]) => {
        const at = Math.round(offset * 1000);
        pattern.push(Math.max(0, at - cursor), 80);
        cursor = at + 80;
      });
      navigator.vibrate(pattern);
    };
    const ring = () => {
      if (stopped || context.state === 'closed') return;
      const start = context.currentTime;
      phrase.forEach(([offset, frequency]) => strike(frequency, start + offset));
      vibrateWithRing();
    };
    context.resume().then(ring).catch(() => undefined);
    const pulse = window.setInterval(() => {
      context.resume().then(ring).catch(() => undefined);
    }, 3600);
    return () => {
      stopped = true;
      window.clearInterval(pulse);
      navigator.vibrate?.(0);
      context.close().catch(() => undefined);
    };
  }, [pendingAssignment?.id]);

  if (changingPassword) {
    return (
      <ChangePasswordPage
        user={currentUser}
        onComplete={() => setChangingPassword(false)}
        onCancel={() => setChangingPassword(false)}
      />
    );
  }

  if (!profile) {
    return (
      <div className="rounded-3xl border border-slate-200 bg-white p-10 text-center shadow-sm">
        <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0E9384]/10 text-[#0E9384]">
          <Headphones className="h-5 w-5" />
        </span>
        <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900">Interpreter desk</h1>
        <p className="mt-1 text-sm text-slate-500">No interpreter profile is linked to {currentUser.email}.</p>
      </div>
    );
  }

  const saveProfile = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileMessage(null);
    try {
      await api.updateInterpreterProfile(profile.id, {
        phone,
        currentWorkstation: workstation,
        photoUrl,
        preferredMode,
        aboutNote,
      });
      setProfileMessage('Your photo and settings were saved.');
    } catch (err: unknown) {
      setProfileMessage(err instanceof Error ? err.message : 'Could not save your settings.');
    } finally {
      setSavingProfile(false);
    }
  };

  const choosePhoto = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const image = new Image();
      image.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 256;
        canvas.height = 256;
        const context = canvas.getContext('2d');
        if (!context) return;
        const scale = Math.max(256 / image.width, 256 / image.height);
        const width = image.width * scale;
        const height = image.height * scale;
        context.drawImage(image, (256 - width) / 2, (256 - height) / 2, width, height);
        setPhotoUrl(canvas.toDataURL('image/jpeg', 0.72));
      };
      image.src = String(reader.result || '');
    };
    reader.readAsDataURL(file);
  };

  const handleAccept = async (assignmentId: string) => {
    setIsSubmitting(true);
    try {
      await onRespondAssignment(assignmentId, 'accepted');
    } catch (err: any) {
      alert(`Failed to accept: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmReject = async () => {
    if (!rejectingAssignmentId) return;
    setIsSubmitting(true);
    try {
      const reasonString =
        rejectionReason === 'other'
          ? customRejectionText || 'Other reason'
          : rejectionReason.replace('_', ' ');
      await onRespondAssignment(rejectingAssignmentId, 'rejected', reasonString);
      setRejectingAssignmentId(null);
      setCustomRejectionText('');
    } catch (err: any) {
      alert(`Failed to decline: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingReq = pendingAssignment
    ? requests.find((r) => r.reference === pendingAssignment.requestReference)
    : null;
  const latestAssignment = [...assignments]
    .filter((item) => item.interpreterId === profile.id)
    .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime())[0];
  const missedCall = latestAssignment && (latestAssignment.outcome === 'expired' || latestAssignment.response === 'timeout')
    ? latestAssignment
    : null;
  const missedReq = missedCall ? requests.find((item) => item.reference === missedCall.requestReference) : null;
  const showMissedCall = Boolean(missedCall) && missedCall?.id !== dismissedMissedId && !pendingAssignment && !profile.activeSessionId;

  const isOnline = profile.availability !== 'offline';
  const detectedStatus = profile.availability === 'busy' ? 'Online (In Call)' : isOnline ? 'Online' : 'Offline';
  const languageName = (code: string) => languages.find((item) => item.code === code)?.name || code.toUpperCase();
  const pastCalls = assignments
    .filter((item) => item.interpreterId === profile.id && item.outcome !== 'pending' && inHistoryRange(item.assignedAt, historyRange))
    .sort((a, b) => new Date(b.assignedAt).getTime() - new Date(a.assignedAt).getTime());
  const visibleReviews = reviews.filter((note) => inHistoryRange(note.submittedAt, historyRange));

  if (detail) {
    return (
      <DetailPage title={detail === 'languages' ? 'Languages' : detail === 'record' ? 'Platform record' : 'Call history'} onBack={() => setDetail(null)}>
        {pendingAssignment && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-amber-700">Incoming request</p>
              <p className="font-mono text-xs text-amber-900/70">{pendingAssignment.requestReference}</p>
            </div>
            <p className="text-3xl font-bold tabular-nums text-amber-600">{timeLeft}</p>
            <button type="button" onClick={() => setDetail(null)} className="h-10 rounded-xl bg-[#0E9384] hover:bg-[#0C7A6E] px-4 text-sm font-semibold text-white cursor-pointer">Open</button>
          </div>
        )}
        {detail === 'languages' && (
          <div className="grid gap-4 sm:grid-cols-2">
            {profile.supportedLanguages.map((lang) => {
              const langObj = languages.find((item) => item.code === lang.languageCode);
              return (
                <article key={lang.languageCode} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex h-20 items-center justify-between bg-gradient-to-br from-[#eef7f6] to-[#d6ebe9] px-5">
                    <span className="text-2xl font-bold text-[#0C7A6E]" lang="und">{langObj?.nativeName || langObj?.name || lang.languageCode.toUpperCase()}</span>
                    <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white text-[#0E9384] shadow-sm"><Languages className="h-4 w-4" /></span>
                  </div>
                  <div className="p-5">
                    <p className="text-lg font-bold text-slate-900">{langObj?.name || lang.languageCode.toUpperCase()}</p>
                    <p className="text-sm text-slate-500">{langObj?.nativeName}</p>
                    <div className="mt-3 flex flex-wrap gap-1.5 text-xs font-medium capitalize">
                      <span className="rounded-full bg-[#0E9384]/10 px-2.5 py-0.5 text-[#0C7A6E]">{lang.proficiency}</span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-slate-600">{lang.pairDirection.replaceAll('_', ' ')}</span>
                    </div>
                  </div>
                </article>
              );
            })}
            {profile.supportedLanguages.length === 0 && <EmptyNote>No languages have been assigned yet.</EmptyNote>}
          </div>
        )}
        {detail === 'record' && (
          <div className="grid gap-4 sm:grid-cols-2">
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Verification</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600"><ShieldCheck className="h-4 w-4" /></span>
              </div>
              <p className="mt-3 text-xl font-bold capitalize text-slate-900">{profile.verificationState}</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-slate-500">Rating</p>
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-500"><Star className="h-4 w-4" /></span>
              </div>
              <p className="mt-3 text-xl font-bold text-slate-900">{profile.rating.toFixed(1)} · {profile.totalSessionsCompleted} sessions</p>
              <p className="mt-1 text-xs text-slate-500">Built from requester ratings. Higher scores are recommended first.</p>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-sm font-semibold text-slate-900">Requester comments</p>
                <HistoryRangeControl value={historyRange} onChange={setHistoryRange} />
              </div>
              <div className="mt-4 space-y-2.5">
                {visibleReviews.map((note) => (
                  <div key={`${note.requestReference}-${note.submittedAt}`} className="rounded-xl border border-slate-100 bg-[#F6F7F4] px-4 py-3">
                    <div className="flex items-center gap-2">
                      <span className="flex items-center gap-0.5">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <Star key={n} className={`h-3.5 w-3.5 ${n <= note.rating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'}`} />
                        ))}
                      </span>
                      <p className="text-xs font-semibold text-slate-700">{note.rating}/5 · <span className="font-mono font-normal text-slate-400">{note.requestReference}</span></p>
                    </div>
                    <p className="mt-1.5 text-sm text-slate-700">{note.comment || 'No written comment.'}</p>
                  </div>
                ))}
                {visibleReviews.length === 0 && <EmptyNote>No requester comments in this period.</EmptyNote>}
              </div>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
              <p className="text-sm font-semibold text-slate-900">Registered services</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {profile.serviceCategories.map((cat) => (
                  <span key={cat} className="inline-flex items-center gap-1.5 rounded-full bg-[#0E9384]/10 px-3 py-1 text-xs font-semibold text-[#0C7A6E]">
                    <Briefcase className="h-3.5 w-3.5" />
                    {serviceName(cat)}
                  </span>
                ))}
                {profile.serviceCategories.length === 0 && <EmptyNote>No services have been registered yet.</EmptyNote>}
              </div>
            </article>
            <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:col-span-2">
              <p className="text-sm font-semibold text-slate-900">Qualifications</p>
              <div className="mt-3 divide-y divide-slate-100">
                {profile.qualifications.map((item) => (
                  <div key={item.id} className="flex items-start gap-3 py-3 first:pt-0 last:pb-0">
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${item.verified ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-100 text-slate-500'}`}>
                      <BadgeCheck className="h-4 w-4" />
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{item.title}</p>
                      <p className="text-xs text-slate-500">{item.issuingBody} · {item.year} · {item.category.replaceAll('_', ' ')}{item.verified ? ' · verified' : ''}</p>
                    </div>
                  </div>
                ))}
                {profile.qualifications.length === 0 && <EmptyNote>No qualifications have been added.</EmptyNote>}
              </div>
            </article>
            <p className="text-xs text-slate-400 sm:col-span-2">This record is written by the platform. Your photo, phone, desk, and call mode stay in My profile.</p>
          </div>
        )}
        {detail === 'history' && (
          <div className="space-y-3">
            <HistoryRangeControl value={historyRange} onChange={setHistoryRange} />
            {pastCalls.map((item) => {
              const request = requests.find((entry) => entry.reference === item.requestReference);
              const missed = item.outcome === 'expired' || item.response === 'timeout';
              const tone = missed
                ? 'bg-red-50 text-red-700'
                : item.outcome === 'rejected'
                  ? 'bg-slate-100 text-slate-600'
                  : 'bg-emerald-50 text-emerald-700';
              return (
                <article key={item.id} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm">
                  <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}>
                    <PhoneCall className="h-4 w-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-sm font-semibold text-slate-900">
                        {request ? `${languageName(request.sourceLanguage)} to ${languageName(request.targetLanguage)}` : 'Interpretation call'}
                      </p>
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${tone}`}>
                        {missed ? 'Missed' : item.outcome}
                      </span>
                    </div>
                    <p className="mt-1 text-sm text-slate-600">
                      {missed
                        ? 'Missed. The timer ended before you answered, so the desk moved to ORZO Support.'
                        : item.outcome === 'rejected'
                          ? `Declined${item.rejectionReason ? `: ${item.rejectionReason}` : '.'}`
                          : 'Answered and connected.'}
                    </p>
                    <p className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400">
                      <span className="font-mono">{item.requestReference}</span>
                      <span>·</span>
                      <span>{request?.organizationName || 'ORZO'} · {new Date(item.assignedAt).toLocaleString()}</span>
                    </p>
                  </div>
                </article>
              );
            })}
            {pastCalls.length === 0 && <EmptyNote>No calls in this period.</EmptyNote>}
          </div>
        )}
      </DetailPage>
    );
  }

  const ringTotal = pendingAssignment
    ? Math.max(1, Math.round((new Date(pendingAssignment.expiresAt).getTime() - new Date(pendingAssignment.assignedAt).getTime()) / 1000))
    : 1;
  const navButtons: Array<{ label: string; icon: typeof Languages; onClick: () => void; primary?: boolean }> = [
    { label: 'Languages', icon: Languages, onClick: () => setDetail('languages') },
    { label: 'Record', icon: BadgeCheck, onClick: () => setDetail('record') },
    { label: 'History', icon: History, onClick: () => setDetail('history') },
    { label: 'My profile', icon: UserRound, onClick: () => setProfileOpen(true), primary: true },
    { label: 'Password', icon: KeyRound, onClick: () => setChangingPassword(true) },
  ];

  return (
    <>
    <div className="space-y-5 sm:space-y-6">
      {/* Profile header */}
      <section className="relative overflow-hidden rounded-3xl bg-[#0A1B33] text-white shadow-xl shadow-[#0A1B33]/20">
        <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-80 w-80 rounded-full bg-[#0E9384]/60 blur-3xl" />
        <div aria-hidden className="pointer-events-none absolute -left-20 bottom-0 h-56 w-72 rounded-full bg-[#0E9384]/30 blur-3xl" />
        <div className="relative flex flex-col gap-6 p-5 sm:p-8 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            <div className="relative shrink-0">
              {photoUrl ? (
                <img src={photoUrl} alt="" className="h-16 w-16 sm:h-20 sm:w-20 rounded-2xl object-cover ring-2 ring-white/20" />
              ) : (
                <div className="flex h-16 w-16 sm:h-20 sm:w-20 items-center justify-center rounded-2xl bg-white/10 text-xl font-bold ring-1 ring-white/15">
                  {profile.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                </div>
              )}
              <span className={`absolute -bottom-1 -right-1 h-4 w-4 rounded-full ring-4 ring-[#0A1B33] ${isOnline ? 'bg-emerald-400' : 'bg-slate-400'}`} aria-hidden />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{profile.fullName}</h1>
                {profile.verificationState === 'verified' && (
                  <span className="inline-flex items-center rounded-full border border-[#E8C56A]/30 bg-[#E8C56A]/10 px-2.5 py-0.5 text-[11px] font-semibold text-[#E8C56A]">
                    <ShieldCheck className="mr-1 h-3.5 w-3.5" />
                    Verified
                  </span>
                )}
              </div>
              <p className="mt-1.5 flex flex-wrap items-center gap-1.5 text-sm text-white/65">
                <MapPin className="h-3.5 w-3.5" />
                {profile.currentWorkstation || 'Central Operations'} • <span className="font-mono text-xs">{profile.id}</span>
              </p>
              <p className="mt-2 text-xs font-medium uppercase tracking-wider text-white/50">
                Platform status: <span className="text-white">{detectedStatus}</span>
              </p>
              {profile.serviceCategories.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {profile.serviceCategories.map((cat) => (
                    <span key={cat} className="rounded-full bg-white/10 px-2.5 py-1 text-[11px] font-semibold text-white ring-1 ring-white/15">
                      {serviceName(cat)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-5 rounded-2xl border border-white/10 bg-white/[0.06] px-5 py-4 backdrop-blur-sm lg:min-w-[280px]">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-white/50">Availability</p>
              <p className={`mt-1 flex items-center gap-2 text-sm font-semibold ${isOnline ? 'text-emerald-300' : 'text-slate-300'}`}>
                <span className="relative flex h-2 w-2">
                  {isOnline && <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />}
                  <span className={`relative inline-flex h-2 w-2 rounded-full ${isOnline ? 'bg-emerald-400' : 'bg-slate-400'}`} />
                </span>
                {detectedStatus}
              </p>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={isOnline}
              aria-label="Availability"
              onClick={() => onToggleAvailability(isOnline ? 'offline' : 'available')}
              className={`relative inline-flex h-9 w-[5.5rem] shrink-0 items-center rounded-full px-1 transition-colors cursor-pointer ${
                isOnline ? 'bg-emerald-500' : 'bg-white/15'
              }`}
            >
              <span className={`absolute text-[11px] font-bold uppercase ${isOnline ? 'left-3 text-emerald-950' : 'right-3 text-white/70'}`}>{isOnline ? 'ON' : 'OFF'}</span>
              <span className={`h-7 w-7 rounded-full bg-white shadow-md transition-transform duration-300 ${isOnline ? 'translate-x-[3.25rem]' : 'translate-x-0'}`} />
            </button>
          </div>
        </div>

        {/* Section navigation */}
        <nav className="relative flex flex-wrap gap-1.5 border-t border-white/10 bg-black/10 px-3 py-2.5 sm:px-6" aria-label="Interpreter sections">
          {navButtons.map((item) => (
            <button
              key={item.label}
              type="button"
              onClick={item.onClick}
              className={`inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3 sm:px-4 text-[13px] font-semibold transition-colors cursor-pointer ${
                item.primary ? 'bg-white text-[#0F2B4D] hover:bg-[#eef7f6]' : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </button>
          ))}
        </nav>
      </section>

      <div className="grid gap-5 sm:gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        {/* Call desk */}
        <section className="space-y-4">
          {pendingAssignment && (() => {
            const isMissed = timeLeft === 0;
            const fraction = Math.min(1, timeLeft / ringTotal);
            const R = 44;
            const C = 2 * Math.PI * R;
            const srcName = pendingReq ? (languages.find((l) => l.code === pendingReq.sourceLanguage)?.name || pendingReq.sourceLanguage) : '';
            const tgtName = pendingReq ? (languages.find((l) => l.code === pendingReq.targetLanguage)?.name || pendingReq.targetLanguage) : '';
            return (
              <div className={`relative overflow-hidden rounded-3xl text-white shadow-2xl ${
                isMissed ? 'bg-[#2a1214] shadow-red-900/30' : 'bg-[#0A1B33] shadow-[#0A1B33]/40'
              }`}>
                <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
                <div aria-hidden className={`pointer-events-none absolute -right-16 -top-20 h-64 w-64 rounded-full blur-3xl ${isMissed ? 'bg-red-500/30' : 'bg-emerald-400/25'}`} />
                <div className="relative p-5 sm:p-7">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-wider ${
                      isMissed ? 'bg-red-500/20 text-red-200' : 'bg-emerald-400/15 text-emerald-200'
                    }`}>
                      {!isMissed && (
                        <span className="relative flex h-2 w-2">
                          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-300 opacity-75" />
                          <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-300" />
                        </span>
                      )}
                      {isMissed ? 'Missed Call' : 'Incoming Call'}
                    </span>
                    <span className="font-mono text-xs text-white/50">{pendingAssignment.requestReference}</span>
                    {pendingReq?.urgency === 'emergency' && (
                      <span className="rounded-full bg-red-500 px-2.5 py-1 text-[11px] font-bold uppercase text-white">Emergency</span>
                    )}
                  </div>

                  <div className="mt-6 flex flex-col items-center gap-6 sm:flex-row sm:items-center">
                    {/* Ringing phone with countdown */}
                    <div className="relative h-28 w-28 shrink-0" aria-label={`${timeLeft} seconds left`}>
                      <svg viewBox="0 0 100 100" className="absolute inset-0 h-28 w-28 -rotate-90" aria-hidden>
                        <circle cx="50" cy="50" r={R} fill="none" strokeWidth="4" className="stroke-white/10" />
                        <circle
                          cx="50" cy="50" r={R} fill="none" strokeWidth="4" strokeLinecap="round"
                          stroke={isMissed ? '#f87171' : '#6ee7b7'}
                          strokeDasharray={C}
                          strokeDashoffset={C * (1 - fraction)}
                          style={{ transition: 'stroke-dashoffset 0.25s linear' }}
                        />
                      </svg>
                      <div className="absolute inset-3 flex items-center justify-center">
                        {!isMissed && <span className="absolute inset-2 animate-ping rounded-full bg-emerald-400/25" style={{ animationDuration: '1.4s' }} />}
                        <span className={`relative flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-br shadow-xl ${
                          isMissed ? 'from-red-400 to-red-600' : 'from-emerald-400 to-[#0E9384]'
                        }`}>
                          <PhoneCall className={`h-7 w-7 ${isMissed ? '' : 'animate-pulse'}`} />
                        </span>
                      </div>
                    </div>

                    <div className="min-w-0 flex-1 text-center sm:text-left">
                      {pendingReq ? (
                        <>
                          <p className="text-2xl font-bold tracking-tight">
                            {srcName} <span className="text-white/40">to</span> {tgtName}
                          </p>
                          <p className="mt-1 text-sm text-[#E8C56A]">{serviceName(pendingReq.serviceCategory)}</p>
                          <p className="mt-2 text-sm leading-6 text-white/60 line-clamp-2">
                            {pendingReq.organizationName}. {pendingReq.minRoutingContext}
                          </p>
                        </>
                      ) : (
                        <p className="text-2xl font-bold tracking-tight">{isMissed ? 'Missed Call' : 'Incoming Call'}</p>
                      )}
                      <p className={`mt-3 font-mono text-3xl font-semibold tabular-nums ${isMissed ? 'text-red-300' : 'text-white'}`}>
                        {isMissed ? '0s' : `${timeLeft}s`}
                      </p>
                    </div>
                  </div>

                  <div className="mt-6">
                    {isMissed ? (
                      <button
                        type="button"
                        onClick={() => onRespondAssignment(pendingAssignment.id, 'rejected', 'Missed call timeout')}
                        className="h-12 w-full rounded-full bg-red-500 text-sm font-semibold text-white shadow-lg shadow-red-500/30 hover:bg-red-600 cursor-pointer"
                      >
                        Missed Call — Clear
                      </button>
                    ) : (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          type="button"
                          onClick={() => setRejectingAssignmentId(pendingAssignment.id)}
                          disabled={isSubmitting}
                          className="flex h-13 items-center justify-center gap-2 rounded-full bg-red-500 text-sm font-semibold text-white shadow-lg shadow-red-500/25 hover:bg-red-600 cursor-pointer disabled:opacity-60"
                        >
                          <PhoneCall className="h-4 w-4 rotate-[135deg]" />
                          Decline
                        </button>
                        <button
                          type="button"
                          onClick={() => handleAccept(pendingAssignment.id)}
                          disabled={isSubmitting}
                          className="flex h-13 items-center justify-center gap-2 rounded-full bg-emerald-500 text-sm font-semibold text-white shadow-lg shadow-emerald-500/30 hover:bg-emerald-400 cursor-pointer disabled:opacity-60"
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Accept
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })()}
          {profile.activeSessionId && (
            <button
              type="button"
              onClick={() => onJoinSession(profile.activeSessionId!)}
              className="group flex w-full items-center justify-center gap-2.5 rounded-2xl bg-[#0E9384] hover:bg-[#0C7A6E] px-5 py-4 text-sm font-semibold text-white shadow-lg shadow-[#0E9384]/30 cursor-pointer"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
                <PhoneCall className="h-4 w-4" />
              </span>
              Enter session {profile.activeSessionId}
            </button>
          )}

          {showMissedCall && missedCall && (
            <div className="flex gap-4 rounded-2xl border border-red-200 bg-white p-5 shadow-sm">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-50 text-red-600">
                <PhoneCall className="h-5 w-5" />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-red-50 px-2.5 py-0.5 text-[11px] font-bold uppercase tracking-wider text-red-700">
                      Missed call
                    </span>
                    <span className="font-mono text-xs text-slate-400">{missedCall.requestReference}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => dismissMissedCard(missedCall.id, missedCall.requestReference)}
                    className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-100 hover:text-slate-800 cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" />
                    Clear
                  </button>
                </div>
                <p className="mt-2 text-sm font-semibold text-slate-900">You did not answer before the timer ended.</p>
                {missedReq && (
                  <p className="mt-1 text-sm text-slate-500">
                    {missedReq.organizationName} · {languageName(missedReq.sourceLanguage)} → {languageName(missedReq.targetLanguage)}
                  </p>
                )}
              </div>
            </div>
          )}

          {!pendingAssignment && !profile.activeSessionId && !showMissedCall && (
            <div className="relative flex flex-col items-center overflow-hidden rounded-3xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm sm:py-20">
              <div aria-hidden className="pointer-events-none absolute inset-0 orzo-dots opacity-60" />
              <div className="relative flex h-24 w-24 items-center justify-center">
                {isOnline && (
                  <>
                    <span className="absolute inset-0 animate-ping rounded-full bg-[#0E9384]/15 [animation-duration:2.4s]" />
                    <span className="absolute inset-3 rounded-full bg-[#0E9384]/10" />
                  </>
                )}
                <span className={`relative flex h-16 w-16 items-center justify-center rounded-2xl shadow-lg ${
                  isOnline ? 'bg-[#0E9384] text-white shadow-[#0E9384]/30' : 'bg-slate-100 text-slate-400 shadow-slate-200'
                }`}>
                  <Headphones className="h-7 w-7" />
                </span>
              </div>
              <p className="relative mt-6 text-lg font-bold text-slate-900">{isOnline ? 'Waiting for a request' : 'You are currently Offline'}</p>
              <p className="relative mt-2 max-w-md text-sm leading-6 text-slate-500">
                {isOnline
                  ? 'When a client starts a request, every free matching interpreter rings at once. Answer first to take the call.'
                  : 'Turn the Availability toggle ON to receive incoming interpretation requests.'}
              </p>
            </div>
          )}
        </section>

        {/* Side column */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <p className="text-sm font-medium text-slate-500">Your rating</p>
            <div className="mt-2 flex items-end gap-3">
              <span className="text-4xl font-bold tracking-tight tabular-nums text-slate-900">{profile.rating.toFixed(1)}</span>
              <div className="mb-1.5 flex items-center gap-0.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <Star key={n} className={`h-5 w-5 ${n <= Math.round(profile.rating) ? 'fill-amber-400 text-amber-400' : 'text-slate-200'}`} />
                ))}
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-100 pt-4">
              <div>
                <p className="flex items-center gap-1.5 text-xs text-slate-500"><Clock3 className="h-3.5 w-3.5" /> Sessions</p>
                <p className="mt-1 text-lg font-bold tabular-nums text-slate-900">{profile.totalSessionsCompleted}</p>
              </div>
              <div>
                <p className="flex items-center gap-1.5 text-xs text-slate-500">
                  {profile.preferredMode === 'video' ? <Video className="h-3.5 w-3.5" /> : <Headphones className="h-3.5 w-3.5" />}
                  Call mode
                </p>
                <p className="mt-1 text-lg font-bold capitalize text-slate-900">{profile.preferredMode === 'video' ? 'Video' : 'Audio'}</p>
              </div>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Languages</p>
              <button type="button" onClick={() => setDetail('languages')} className="text-xs font-semibold text-[#0E9384] hover:text-[#0C7A6E] cursor-pointer">View all</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.supportedLanguages.map((lang) => {
                const langObj = languages.find((item) => item.code === lang.languageCode);
                return (
                  <span key={lang.languageCode} className="rounded-full bg-[#0E9384]/10 px-3 py-1 text-xs font-semibold text-[#0C7A6E]">
                    {langObj?.name || lang.languageCode.toUpperCase()}
                  </span>
                );
              })}
              {profile.supportedLanguages.length === 0 && <p className="text-sm text-slate-500">No languages have been assigned yet.</p>}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-900">Services</p>
              <button type="button" onClick={() => setDetail('record')} className="text-xs font-semibold text-[#0E9384] hover:text-[#0C7A6E] cursor-pointer">View record</button>
            </div>
            <p className="mt-1 text-xs text-slate-500">Domains this interpreter is registered to take.</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {profile.serviceCategories.map((cat) => (
                <span key={cat} className="inline-flex items-center gap-1.5 rounded-full bg-[#0E9384]/10 px-3 py-1.5 text-xs font-semibold text-[#0C7A6E]">
                  <Briefcase className="h-3.5 w-3.5" />
                  {serviceName(cat)}
                </span>
              ))}
              {profile.serviceCategories.length === 0 && <p className="text-sm text-slate-500">No services have been registered yet.</p>}
            </div>
          </div>
        </aside>
      </div>
    </div>

      {rejectingAssignmentId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md space-y-4 rounded-2xl bg-white p-6 text-slate-900 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <h3 className="text-base font-bold">Decline assignment</h3>
            </div>
            <p className="text-sm text-slate-500">The request will route to the next qualified interpreter.</p>
            <div className="relative">
              <select
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                aria-label="Decline reason"
                className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white px-4 pr-10 text-sm text-slate-900 focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15"
              >
                <option value="clinical_conflict">Clinical / ethical conflict</option>
                <option value="technical_audio_failure">Hardware / bandwidth issue</option>
                <option value="schedule_overlap">Duty schedule overlap</option>
                <option value="dialect_mismatch">Regional dialect mismatch</option>
                <option value="other">Other reason</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3.5 top-4 h-4 w-4 text-slate-400" />
            </div>
            {rejectionReason === 'other' && (
              <textarea
                rows={2}
                value={customRejectionText}
                onChange={(e) => setCustomRejectionText(e.target.value)}
                placeholder="Specify reason..."
                className="w-full rounded-xl border border-slate-200 p-3 text-sm focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15"
              />
            )}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setRejectingAssignmentId(null)}
                className="h-11 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F6F7F4] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                className="h-11 rounded-xl bg-red-600 hover:bg-red-500 text-sm font-semibold text-white cursor-pointer"
              >
                Confirm decline
              </button>
            </div>
          </div>
        </div>
      )}
      {profileOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4 backdrop-blur-sm">
          <form onSubmit={saveProfile} className="w-full max-w-lg overflow-hidden rounded-2xl bg-white text-slate-900 shadow-2xl">
            <div className="relative bg-[#0A1B33] px-6 pb-12 pt-6 text-white">
              <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
              <div className="relative flex items-center justify-between">
                <h2 className="text-lg font-bold">My profile</h2>
                <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close" className="rounded-lg p-1.5 text-white/60 hover:bg-white/10 hover:text-white cursor-pointer">
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>
            <div className="-mt-9 px-6 pb-6">
              <div className="flex items-end gap-4">
                <label className="group relative shrink-0 cursor-pointer" title="Change photo">
                  {photoUrl ? (
                    <img src={photoUrl} alt="" className="h-20 w-20 rounded-2xl object-cover ring-4 ring-white shadow-md" />
                  ) : (
                    <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[#0E9384] text-xl font-bold text-white ring-4 ring-white shadow-md">
                      {profile.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()}
                    </div>
                  )}
                  <span className="absolute inset-0 flex items-center justify-center rounded-2xl bg-black/40 text-[11px] font-semibold text-white opacity-0 transition-opacity group-hover:opacity-100">Photo</span>
                  <input type="file" accept="image/*" className="sr-only" onChange={(event) => choosePhoto(event.target.files?.[0])} />
                </label>
                <h2 className="mb-1 min-w-0 truncate text-lg font-bold">{profile.fullName}</h2>
              </div>
              <div className="mt-5 space-y-3">
                <input value={phone} onChange={(event) => setPhone(event.target.value)} placeholder="Phone" aria-label="Phone" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15" />
                <input value={workstation} onChange={(event) => setWorkstation(event.target.value)} placeholder="Your desk or workstation" aria-label="Your desk or workstation" className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-sm text-slate-900 focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15" />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
                <button type="button" aria-pressed={preferredMode === 'audio'} onClick={() => setPreferredMode('audio')} className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold cursor-pointer ${preferredMode === 'audio' ? 'bg-white text-[#0E9384] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}><Headphones className="h-4 w-4" />Audio</button>
                <button type="button" aria-pressed={preferredMode === 'video'} onClick={() => setPreferredMode('video')} className={`flex h-10 items-center justify-center gap-1.5 rounded-lg text-sm font-semibold cursor-pointer ${preferredMode === 'video' ? 'bg-white text-[#0E9384] shadow-sm' : 'text-slate-500 hover:text-slate-800'}`}><Video className="h-4 w-4" />Video</button>
              </div>
              <textarea value={aboutNote} onChange={(event) => setAboutNote(event.target.value)} maxLength={280} rows={3} placeholder="A short note about how you work" aria-label="A short note about how you work" className="mt-3 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15" />
              <p className="mt-2 text-xs text-slate-400">Languages, domains, verification, and rating stay with the platform.</p>
              {profileMessage && <p role="status" className="mt-3 rounded-lg bg-[#0E9384]/5 px-3 py-2 text-sm text-[#0C7A6E]">{profileMessage}</p>}
              <div className="mt-5 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setProfileOpen(false)} className="h-11 rounded-xl border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F6F7F4] cursor-pointer">Close</button>
                <button disabled={savingProfile} className="h-11 rounded-xl bg-[#0E9384] hover:bg-[#0C7A6E] text-sm font-semibold text-white disabled:opacity-60 cursor-pointer">{savingProfile ? 'Saving...' : 'Save'}</button>
              </div>
            </div>
          </form>
        </div>
      )}
    </>
  );
};

function DetailPage({ title, onBack, children }: { title: string; onBack: () => void; children: React.ReactNode }) {
  return (
    <div className="space-y-5 sm:space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-[#0A1B33] px-5 py-6 text-white shadow-xl shadow-[#0A1B33]/20 sm:px-8 sm:py-8">
        <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-28 h-72 w-72 rounded-full bg-[#0E9384]/60 blur-3xl" />
        <div className="relative">
          <button type="button" onClick={onBack} className="inline-flex h-9 items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 text-xs font-semibold text-white hover:bg-white/20 cursor-pointer">
            <ArrowLeft className="h-3.5 w-3.5" />
            Desk
          </button>
          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight">{title}</h1>
        </div>
      </section>
      <div className="max-w-4xl space-y-4">{children}</div>
    </div>
  );
}

function EmptyNote({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-8 text-center text-sm text-slate-500 sm:col-span-2">
      {children}
    </p>
  );
}
