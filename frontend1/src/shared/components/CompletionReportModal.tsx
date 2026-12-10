import React, { useState } from 'react';
import { CompletionOutcome, IssueCode } from '../types';
import { Check, Clock3 } from 'lucide-react';

interface CompletionReportModalProps {
  sessionId: string;
  durationSeconds?: number;
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: {
    sessionId: string;
    requestReference: string;
    outcome: CompletionOutcome;
    durationMinutes: number;
    issueCode: IssueCode;
    notes: string;
  }) => Promise<void>;
}

const OUTCOMES: { id: CompletionOutcome; label: string }[] = [
  { id: 'completed', label: 'Completed' },
  { id: 'interrupted', label: 'Interrupted' },
  { id: 'not_completed', label: 'Not completed' },
];

const ISSUES: { id: IssueCode; label: string }[] = [
  { id: 'none', label: 'No issue' },
  { id: 'audio_distortion', label: 'Sound problem' },
  { id: 'disconnect_drop', label: 'Call dropped' },
  { id: 'client_no_show', label: 'Caller did not join' },
  { id: 'dialect_barrier', label: 'Dialect was hard to follow' },
  { id: 'sensitive_case_escalation', label: 'Needs a supervisor' },
  { id: 'other', label: 'Something else' },
];

function countedMinutes(seconds: number) {
  const safe = Math.max(0, seconds);
  if (safe <= 0) return 1;
  return Math.max(1, Math.round(safe / 60));
}

function countedLabel(seconds: number) {
  const safe = Math.max(0, Math.floor(seconds));
  if (safe < 60) return safe <= 0 ? '1 min' : `${safe} sec`;
  const minutes = Math.floor(safe / 60);
  const rest = safe % 60;
  if (rest === 0) return `${minutes} min`;
  return `${minutes} min ${rest} sec`;
}

export const CompletionReportModal: React.FC<CompletionReportModalProps> = ({
  sessionId,
  durationSeconds = 0,
  isOpen,
  onClose,
  onSubmit,
}) => {
  const [outcome, setOutcome] = useState<CompletionOutcome>('completed');
  const [issueCode, setIssueCode] = useState<IssueCode>('none');
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isOpen) return null;

  const minutes = countedMinutes(durationSeconds);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setIsSubmitting(true);
    try {
      await onSubmit({
        sessionId,
        requestReference: '',
        outcome,
        durationMinutes: minutes,
        issueCode,
        notes: notes.trim(),
      });
      onClose();
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : 'Could not save the report';
      alert(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-slate-950/45 p-3 sm:items-center sm:p-6">
      <form
        onSubmit={handleSubmit}
        className="flex max-h-[min(92vh,720px)] w-full max-w-md flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="bg-gradient-to-br from-[#1f4a48] via-[#245B58] to-[#2E7370] px-5 py-5 text-white">
          <p className="text-[11px] font-bold uppercase tracking-wider text-white/70">Call finished</p>
          <h2 className="mt-1 text-2xl font-extrabold tracking-tight">Session report</h2>
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 px-3 py-3 ring-1 ring-white/15">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15">
              <Clock3 className="h-5 w-5" />
            </span>
            <span>
              <span className="block text-lg font-extrabold tabular-nums">{countedLabel(durationSeconds)}</span>
              <span className="block text-xs text-white/75">Time counted by the call</span>
            </span>
          </div>
        </div>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5">
          <div>
            <p className="text-sm font-semibold text-slate-900">How did it end?</p>
            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {OUTCOMES.map((item) => {
                const selected = outcome === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setOutcome(item.id)}
                    className={`flex h-11 items-center justify-center gap-1.5 rounded-xl border text-sm font-semibold cursor-pointer ${
                      selected
                        ? 'border-[#2E7370] bg-[#2E7370]/10 text-[#245B58]'
                        : 'border-slate-200 bg-white text-slate-600'
                    }`}
                  >
                    {selected && <Check className="h-4 w-4" />}
                    {item.label}
                  </button>
                );
              })}
            </div>
          </div>

          <label className="block">
            <span className="text-sm font-semibold text-slate-900">Anything get in the way?</span>
            <select
              value={issueCode}
              onChange={(event) => setIssueCode(event.target.value as IssueCode)}
              className="mt-2 h-12 w-full cursor-pointer appearance-none rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800"
            >
              {ISSUES.map((item) => (
                <option key={item.id} value={item.id}>{item.label}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-sm font-semibold text-slate-900">Note</span>
            <textarea
              rows={3}
              value={notes}
              onChange={(event) => setNotes(event.target.value)}
              placeholder="Optional"
              className="mt-2 w-full resize-none rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-[#2E7370]"
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-3 border-t border-slate-100 px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-600 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="h-11 rounded-xl bg-[#2E7370] text-sm font-bold text-white disabled:opacity-60 cursor-pointer"
          >
            {isSubmitting ? 'Saving...' : 'Save report'}
          </button>
        </div>
      </form>
    </div>
  );
};
