import React, { useEffect, useState } from 'react';
import { api } from '../shared/api';
import {
  User,
  InterpretationRequest,
  InterpretationSession,
  CompletionReport,
  InterpreterProfile,
  SupportedLanguage
} from '../shared/types';
import { HistoryRange, inHistoryRange } from '../shared/historyRange';
import { WORKPLACE_OPTIONS } from '../shared/workplace';
import { HistoryRangeControl } from '../shared/components/HistoryRangeControl';
import {
  Activity,
  AlertTriangle,
  HelpCircle,
  Clock,
  CheckCircle,
  Users,
  Search,
  Filter,
  ArrowRight,
  ShieldAlert,
  RotateCcw,
  MessageSquare,
  FileText,
  PhoneCall,
  UserCheck,
  Star
} from 'lucide-react';

interface SupervisorWorkspaceProps {
  currentUser: User;
  requests: InterpretationRequest[];
  sessions: InterpretationSession[];
  completions: CompletionReport[];
  interpreters: InterpreterProfile[];
  languages: SupportedLanguage[];
  onManualAssign: (requestReference: string, interpreterId?: string, reason?: string) => Promise<void>;
  onResolveUnknownLanguage: (requestReference: string, languageCode: string, notes?: string) => Promise<void>;
  onResolveIssue: (completionId: string, resolutionNote: string) => Promise<void>;
  onJoinSession: (sessionId: string) => void;
  onAccountsCreated?: () => Promise<void> | void;
}

export const SupervisorWorkspace: React.FC<SupervisorWorkspaceProps> = ({
  requests,
  sessions,
  completions,
  interpreters,
  languages,
  onManualAssign,
  onResolveUnknownLanguage,
  onResolveIssue,
  onJoinSession,
  onAccountsCreated,
}) => {
  const [activeTab, setActiveTab] = useState<'unknown_language' | 'delayed_unmatched' | 'active_sessions' | 'flagged_issues' | 'ratings'>('unknown_language');
  const [historyRange, setHistoryRange] = useState<HistoryRange>('month');
  const [ratingRows, setRatingRows] = useState<Array<{
    id: string;
    fullName: string;
    rating: number;
    comments: Array<{ rating: number; comment: string; submittedAt: string }>;
  }>>([]);
  const [openRatingId, setOpenRatingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');

  // Unknown language modal
  const [resolvingReq, setResolvingReq] = useState<InterpretationRequest | null>(null);
  const [selectedLanguageCode, setSelectedLanguageCode] = useState('orm');
  const [coordinatorAssessment, setCoordinatorAssessment] = useState('');

  // Flagged issue resolution modal
  const [resolvingCompletion, setResolvingCompletion] = useState<CompletionReport | null>(null);
  const [resolutionNote, setResolutionNote] = useState('');
  const [interpreterForm, setInterpreterForm] = useState({
    fullName: '',
    email: '',
    password: '',
    phone: '',
    extension: '',
    languages: 'amh, eng',
    categories: 'healthcare',
  });
  const [interpreterFormMessage, setInterpreterFormMessage] = useState<string | null>(null);
  const [interpreterFormError, setInterpreterFormError] = useState<string | null>(null);
  const [savingInterpreter, setSavingInterpreter] = useState(false);
  const [orgName, setOrgName] = useState('');
  const [orgWorkplace, setOrgWorkplace] = useState('healthcare');
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [deskName, setDeskName] = useState('');
  const [deskEmail, setDeskEmail] = useState('');
  const [deskPassword, setDeskPassword] = useState('');
  const [orgMessage, setOrgMessage] = useState<string | null>(null);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [orgBusy, setOrgBusy] = useState(false);

  // Filters
  const unknownLanguageList = requests.filter(
    (r) => r.isUnknownLanguage && r.status === 'pending_coordinator'
  );

  const delayedOrUnmatchedList = requests.filter(
    (r) =>
      (r.status === 'pending_coordinator' && !r.isUnknownLanguage) ||
      r.status === 'matching' ||
      r.status === 'unresolved'
  );

  const activeSessionsList = sessions.filter((s) => ['ready_to_join', 'active'].includes(s.status));

  const flaggedIssuesList = completions.filter(
    (c) => c.reviewStatus === 'flagged_for_review' && inHistoryRange(c.createdAt, historyRange)
  );

  const handleConfirmResolveUnknown = async () => {
    if (!resolvingReq) return;
    try {
      await onResolveUnknownLanguage(
        resolvingReq.reference,
        selectedLanguageCode,
        coordinatorAssessment
      );
      setResolvingReq(null);
      setCoordinatorAssessment('');
    } catch (err: any) {
      alert(`Error resolving unknown language: ${err.message}`);
    }
  };

  const handleRingInterpreters = async (reference: string) => {
    try {
      await onManualAssign(reference);
    } catch (err: any) {
      alert(`Error ringing interpreters: ${err.message}`);
    }
  };

  const handleConfirmIssueResolution = async () => {
    if (!resolvingCompletion) return;
    try {
      await onResolveIssue(resolvingCompletion.id, resolutionNote);
      setResolvingCompletion(null);
      setResolutionNote('');
    } catch (err: any) {
      alert(`Error resolving issue: ${err.message}`);
    }
  };

  const handleCreateOrganization = async (event: React.FormEvent) => {
    event.preventDefault();
    setOrgBusy(true);
    setOrgMessage(null);
    setOrgError(null);
    try {
      const created = await api.createOrganizationAccounts({
        organizationName: orgName,
        adminName,
        adminEmail,
        adminPassword,
        deskName: deskName || `${orgName} triage desk`,
        deskEmail,
        deskPassword,
        workplace: orgWorkplace,
      });
      setOrgMessage(created.message);
      setOrgName('');
      setOrgWorkplace('healthcare');
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setDeskName('');
      setDeskEmail('');
      setDeskPassword('');
      try {
        await onAccountsCreated?.();
      } catch {
        // Account was created; refresh failures should not look like create failures.
      }
    } catch (err: unknown) {
      setOrgError(err instanceof Error ? err.message : 'Could not open the organization');
    } finally {
      setOrgBusy(false);
    }
  };

  const handleCreateInterpreter = async (event: React.FormEvent) => {
    event.preventDefault();
    setSavingInterpreter(true);
    setInterpreterFormMessage(null);
    setInterpreterFormError(null);
    try {
      const created = await api.createInterpreter({
        ...interpreterForm,
        languages: interpreterForm.languages.split(',').map((item) => item.trim()).filter(Boolean),
        categories: interpreterForm.categories.split(',').map((item) => item.trim()).filter(Boolean),
      });
      setInterpreterFormMessage(created.message);
      setInterpreterForm({
        fullName: '',
        email: '',
        password: '',
        phone: '',
        extension: '',
        languages: 'amh, eng',
        categories: 'healthcare',
      });
      try {
        await onAccountsCreated?.();
      } catch {
        // Account was created; refresh failures should not look like create failures.
      }
    } catch (err: unknown) {
      setInterpreterFormError(err instanceof Error ? err.message : 'Could not add interpreter');
    } finally {
      setSavingInterpreter(false);
    }
  };

  useEffect(() => {
    if (activeTab !== 'ratings') return;
    api.getInterpreterRatings()
      .then((data) => setRatingRows(data.interpreters))
      .catch(() => setRatingRows([]));
  }, [activeTab]);

  return (
    <div className="space-y-6">
      {/* Top Coordinator Banner */}
      <div className="bg-white rounded-2xl p-5 sm:p-7 shadow-sm border border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center space-x-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-xs font-semibold text-blue-700 uppercase tracking-wider">
                Live Dispatch Console
              </span>
            </div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1.5">Supervisor & Dispatch Hub</h1>
            <p className="text-sm text-slate-500 mt-1 max-w-2xl">
              Monitor live rings and sessions. Calls go directly to available interpreters — no manual assignment step.
            </p>
          </div>
        </div>

        {/* 4 Metric Counters */}
        <div role="tablist" aria-label="Dispatch queues" className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 mt-6 pt-5 border-t border-slate-100">
          <button
            onClick={() => setActiveTab('unknown_language')}
            role="tab"
            aria-selected={activeTab === 'unknown_language'}
            className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'unknown_language'
                ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-[#F6F7F4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold mb-1">
              <span>Unknown Dialects</span>
              <HelpCircle className="w-4 h-4 shrink-0 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{unknownLanguageList.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Triage required</div>
          </button>

          <button
            onClick={() => setActiveTab('delayed_unmatched')}
            role="tab"
            aria-selected={activeTab === 'delayed_unmatched'}
            className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'delayed_unmatched'
                ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-[#F6F7F4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold mb-1">
              <span>Unmatched Requests</span>
              <AlertTriangle className="w-4 h-4 shrink-0 text-red-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{delayedOrUnmatchedList.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Waiting / re-ring</div>
          </button>

          <button
            onClick={() => setActiveTab('active_sessions')}
            role="tab"
            aria-selected={activeTab === 'active_sessions'}
            className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'active_sessions'
                ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-[#F6F7F4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold mb-1">
              <span>Active Calls</span>
              <Activity className="w-4 h-4 shrink-0 text-blue-600" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{activeSessionsList.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Live sessions</div>
          </button>

          <button
            onClick={() => setActiveTab('flagged_issues')}
            role="tab"
            aria-selected={activeTab === 'flagged_issues'}
            className={`p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'flagged_issues'
                ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-[#F6F7F4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold mb-1">
              <span>Flagged Reviews</span>
              <FileText className="w-4 h-4 shrink-0 text-slate-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{flaggedIssuesList.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Post-call review</div>
          </button>

          <button
            onClick={() => setActiveTab('ratings')}
            role="tab"
            aria-selected={activeTab === 'ratings'}
            className={`col-span-2 sm:col-span-1 p-3.5 rounded-xl border text-left transition-colors cursor-pointer ${
              activeTab === 'ratings'
                ? 'bg-blue-50 border-blue-500 ring-1 ring-blue-500'
                : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-[#F6F7F4]'
            }`}
          >
            <div className="flex items-center justify-between gap-2 text-xs text-slate-600 font-semibold mb-1">
              <span>Ratings</span>
              <Star className="w-4 h-4 shrink-0 text-amber-500" />
            </div>
            <div className="text-2xl font-bold text-slate-900 tabular-nums">{interpreters.length}</div>
            <div className="text-xs text-slate-500 mt-0.5">Score and comments</div>
          </button>
        </div>
      </div>

      <form onSubmit={handleCreateOrganization} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
        <h2 className="text-base font-bold text-slate-900">Open an organization</h2>
        <p className="text-sm text-slate-500">Create the organization admin and the triage desk for a hospital, court, or partner site.</p>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input required value={orgName} onChange={(e) => setOrgName(e.target.value)} placeholder="Organization name" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <select value={orgWorkplace} onChange={(e) => setOrgWorkplace(e.target.value)} aria-label="Organization service" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15">
            {WORKPLACE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <input required value={adminName} onChange={(e) => setAdminName(e.target.value)} placeholder="Admin full name" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required type="email" value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} placeholder="Admin email" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required minLength={6} type="password" value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} placeholder="Admin password" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input value={deskName} onChange={(e) => setDeskName(e.target.value)} placeholder="Desk name (optional)" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required type="email" value={deskEmail} onChange={(e) => setDeskEmail(e.target.value)} placeholder="Triage desk email" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required minLength={6} type="password" value={deskPassword} onChange={(e) => setDeskPassword(e.target.value)} placeholder="Triage desk password" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <button disabled={orgBusy} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl h-10 px-4 cursor-pointer">
            {orgBusy ? 'Saving...' : 'Create organization'}
          </button>
        </div>
        {(orgMessage || orgError) && (
          <p role={orgError ? 'alert' : 'status'} className={`rounded-lg px-3 py-2 text-sm ${orgError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>{orgError || orgMessage}</p>
        )}
      </form>

      <form onSubmit={handleCreateInterpreter} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
        <div className="flex items-start justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-slate-900">Interpreter registry</h2>
            <p className="text-sm text-slate-500 mt-1">The account is saved in the database. The interpreter replaces this temporary password the first time they sign in.</p>
          </div>
          <UserCheck className="w-5 h-5 text-blue-600 shrink-0" />
        </div>
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
          <input required value={interpreterForm.fullName} onChange={(e) => setInterpreterForm({ ...interpreterForm, fullName: e.target.value })} placeholder="Full name" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required type="email" value={interpreterForm.email} onChange={(e) => setInterpreterForm({ ...interpreterForm, email: e.target.value })} placeholder="Email" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required minLength={6} type="password" value={interpreterForm.password} onChange={(e) => setInterpreterForm({ ...interpreterForm, password: e.target.value })} placeholder="Temporary password" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required value={interpreterForm.phone} onChange={(e) => setInterpreterForm({ ...interpreterForm, phone: e.target.value })} placeholder="Phone number" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input value={interpreterForm.extension} onChange={(e) => setInterpreterForm({ ...interpreterForm, extension: e.target.value })} placeholder="Extension or interpreter ID" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <input required value={interpreterForm.languages} onChange={(e) => setInterpreterForm({ ...interpreterForm, languages: e.target.value })} placeholder="Both languages, e.g. amh, eng" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
          <select required value={interpreterForm.categories} onChange={(e) => setInterpreterForm({ ...interpreterForm, categories: e.target.value })} aria-label="Interpreter service" className="h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15">
            {WORKPLACE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          <button disabled={savingInterpreter} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold rounded-xl h-10 px-4 cursor-pointer">
            {savingInterpreter ? 'Saving...' : 'Add interpreter'}
          </button>
        </div>
        {(interpreterFormMessage || interpreterFormError) && (
          <p role={interpreterFormError ? 'alert' : 'status'} className={`mt-3 rounded-lg px-3 py-2 text-sm ${interpreterFormError ? 'bg-red-50 text-red-700' : 'bg-emerald-50 text-emerald-700'}`}>
            {interpreterFormError || interpreterFormMessage}
          </p>
        )}
      </form>

      {/* Main Tabbed Queue Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center space-x-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Queue:</span>
            <span className="text-sm font-bold text-slate-900">
              {activeTab === 'unknown_language' && 'Unknown Dialect Requests'}
              {activeTab === 'delayed_unmatched' && 'Awaiting Dispatch & Assignment'}
              {activeTab === 'active_sessions' && 'Active Sessions Monitor'}
              {activeTab === 'flagged_issues' && 'Flagged Completion Review'}
              {activeTab === 'ratings' && 'Interpreter ratings'}
            </span>
          </div>
          {(activeTab === 'flagged_issues' || activeTab === 'ratings') && (
            <HistoryRangeControl value={historyRange} onChange={setHistoryRange} />
          )}
        </div>

        {/* TAB 1: UNKNOWN LANGUAGE */}
        {activeTab === 'unknown_language' && (
          <div className="divide-y divide-slate-100">
            {unknownLanguageList.length === 0 ? (
              <div className="px-6 py-14 text-center text-slate-500">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800">No unknown dialect requests pending</p>
              </div>
            ) : (
              unknownLanguageList.map((req) => (
                <div key={req.reference} className="p-5 hover:bg-amber-50/40 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-amber-100 text-amber-900 px-2 py-0.5 rounded border border-amber-300">
                          {req.reference}
                        </span>
                        <span className="text-xs font-bold text-red-600 uppercase bg-red-50 px-2 py-0.5 rounded">
                          {req.urgency}
                        </span>
                        <span className="text-xs text-slate-600 font-semibold">
                          {req.organizationName}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {req.serviceCategory.replace('_', ' ').toUpperCase()} • Target: {req.targetLanguage.toUpperCase()}
                      </h4>
                      <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900 max-w-2xl">
                        <strong>Intake Dialect Notes:</strong> {req.unknownLanguageNotes || 'No initial notes.'}
                        <br />
                        <strong>Routing Context:</strong> {req.minRoutingContext}
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => {
                          setResolvingReq(req);
                          setSelectedLanguageCode('orm');
                        }}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <UserCheck className="w-4 h-4" />
                        <span>Assess & Assign Language</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 2: DELAYED OR UNMATCHED */}
        {activeTab === 'delayed_unmatched' && (
          <div className="divide-y divide-slate-100">
            {delayedOrUnmatchedList.length === 0 ? (
              <div className="px-6 py-14 text-center text-slate-500">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800">No unmatched requests in queue</p>
              </div>
            ) : (
              delayedOrUnmatchedList.map((req) => (
                <div key={req.reference} className="p-5 hover:bg-[#F6F7F4] transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-slate-100 px-2 py-0.5 rounded">
                          {req.reference}
                        </span>
                        <span className="text-xs px-2 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold">
                          {req.status}
                        </span>
                        <span className="text-xs text-slate-500">
                          {req.organizationName}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {req.sourceLanguage.toUpperCase()} ⇄ {req.targetLanguage.toUpperCase()} (
                        {req.serviceCategory.replace('_', ' ')})
                      </h4>
                      <p className="text-xs text-slate-600 max-w-2xl">{req.minRoutingContext}</p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => handleRingInterpreters(req.reference)}
                        className="bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <Users className="w-4 h-4" />
                        <span>Ring interpreters</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 3: ACTIVE SESSIONS MONITOR */}
        {activeTab === 'active_sessions' && (
          <div className="divide-y divide-slate-100">
            {activeSessionsList.length === 0 ? (
              <div className="p-10 text-center text-slate-500">
                <Clock className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-800">No active calls in flight</p>
              </div>
            ) : (
              activeSessionsList.map((session) => (
                <div key={session.id} className="p-5 hover:bg-blue-50/30 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-blue-100 text-blue-900 px-2 py-0.5 rounded">
                          {session.id}
                        </span>
                        <span className="text-xs bg-blue-600 text-white font-bold px-2 py-0.5 rounded-full flex items-center">
                          <span className="w-1.5 h-1.5 rounded-full bg-white mr-1.5 animate-ping" />
                          {session.status}
                        </span>
                        <span className="text-xs text-slate-500 font-mono">
                          Ref: {session.requestReference}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        {session.sourceLanguage.toUpperCase()} ⇄ {session.targetLanguage.toUpperCase()} •{' '}
                        {session.serviceCategory.replace('_', ' ')}
                      </h4>
                      <p className="text-xs text-slate-600">
                        <strong>Client:</strong> {session.clientName} ({session.organizationName}) •{' '}
                        <strong>Interpreter:</strong> {session.interpreterName || 'Connecting'}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => onJoinSession(session.id)}
                        className="bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-xs flex items-center space-x-1.5 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>Supervisor Observe</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* TAB 4: FLAGGED REVIEWS */}
        {activeTab === 'flagged_issues' && (
          <div className="divide-y divide-slate-100">
            {flaggedIssuesList.length === 0 ? (
              <div className="px-6 py-14 text-center text-slate-500">
                <CheckCircle className="w-8 h-8 text-emerald-500 mx-auto mb-3" />
                <p className="text-sm font-semibold text-slate-800">No flagged reviews in this period</p>
              </div>
            ) : (
              flaggedIssuesList.map((comp) => (
                <div key={comp.id} className="p-5 hover:bg-red-50/20 transition-colors">
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold bg-purple-100 text-purple-900 px-2 py-0.5 rounded">
                          {comp.id}
                        </span>
                        <span className="text-xs bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded">
                          Issue: {comp.issueCode.replace('_', ' ')}
                        </span>
                      </div>
                      <h4 className="text-sm font-bold text-slate-900">
                        Interpreter: {comp.interpreterName} • Duration: {comp.durationMinutes} mins
                      </h4>
                      <p className="text-xs text-slate-700 bg-[#F6F7F4] p-2.5 rounded-lg border border-slate-200 max-w-2xl">
                        <strong>Notes:</strong> {comp.notes}
                      </p>
                    </div>

                    <div className="flex items-center space-x-2 shrink-0">
                      <button
                        onClick={() => {
                          setResolvingCompletion(comp);
                          setResolutionNote('');
                        }}
                        className="bg-purple-800 hover:bg-purple-900 text-white font-bold text-xs px-4 py-2 rounded-lg shadow-xs cursor-pointer"
                      >
                        Record Resolution
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'ratings' && (
          <div className="grid gap-3 p-4 sm:grid-cols-2">
            {ratingRows.map((person) => (
              <article key={person.id} className="rounded-2xl border border-slate-200 bg-white p-4">
                <button
                  type="button"
                  onClick={() => setOpenRatingId(openRatingId === person.id ? null : person.id)}
                  className="flex w-full items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <p className="font-bold text-slate-900">{person.fullName}</p>
                    <p className="mt-1 text-xs text-slate-500">{person.comments.filter((note) => inHistoryRange(note.submittedAt, historyRange)).length} comment{person.comments.filter((note) => inHistoryRange(note.submittedAt, historyRange)).length === 1 ? '' : 's'}</p>
                  </div>
                  <span className="flex items-center gap-1 text-lg font-bold text-slate-900">
                    <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
                    {person.rating.toFixed(1)}
                  </span>
                </button>
                {openRatingId === person.id && (
                  <div className="mt-3 space-y-2">
                    {person.comments.filter((note) => inHistoryRange(note.submittedAt, historyRange)).length === 0 ? (
                      <p className="text-xs text-slate-500">No comments in this period.</p>
                    ) : (
                      person.comments.filter((note) => inHistoryRange(note.submittedAt, historyRange)).map((note) => (
                        <div key={note.submittedAt} className="rounded-xl bg-amber-50 px-3 py-2 text-sm text-slate-700">
                          <span className="font-bold text-amber-800">{note.rating}/5</span>
                          {note.comment ? ` · ${note.comment}` : ''}
                        </div>
                      ))
                    )}
                  </div>
                )}
              </article>
            ))}
          </div>
        )}
      </div>

      {/* MODAL 1: RESOLVE UNKNOWN LANGUAGE */}
      {resolvingReq && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-extrabold text-slate-900">
              Assign Verified Language
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Request: {resolvingReq.reference} • Organization: {resolvingReq.organizationName}
            </p>

            <div className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Identified Language
                </label>
                <select
                  value={selectedLanguageCode}
                  onChange={(e) => setSelectedLanguageCode(e.target.value)}
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg bg-white"
                >
                  {languages.filter((l) => l.isActive).map((l) => (
                    <option key={l.code} value={l.code}>
                      {l.name} ({l.nativeName}) - {l.script}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Coordinator Assessment Notes
                </label>
                <textarea
                  rows={2}
                  value={coordinatorAssessment}
                  onChange={(e) => setCoordinatorAssessment(e.target.value)}
                  placeholder="Notes on dialect assessment..."
                  className="w-full text-xs p-2 border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="mt-5 flex items-center justify-end space-x-2 border-t pt-3">
              <button
                onClick={() => setResolvingReq(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmResolveUnknown}
                className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer"
              >
                Confirm & ring interpreters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: RESOLVE FLAGGED ISSUE */}
      {resolvingCompletion && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-extrabold text-slate-900">
              Close & Resolve Flagged Session
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Issue code: <strong>{resolvingCompletion.issueCode}</strong> for session {resolvingCompletion.sessionId}.
            </p>

            <div className="mt-3">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Resolution Note
              </label>
              <textarea
                rows={3}
                value={resolutionNote}
                onChange={(e) => setResolutionNote(e.target.value)}
                placeholder="Resolution details..."
                className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="mt-5 flex items-center justify-end space-x-2 border-t pt-3">
              <button
                onClick={() => setResolvingCompletion(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800 cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmIssueResolution}
                disabled={!resolutionNote.trim()}
                className="px-4 py-2 text-xs font-bold bg-purple-800 text-white rounded-lg hover:bg-purple-900 disabled:opacity-50 cursor-pointer"
              >
                Save Resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
