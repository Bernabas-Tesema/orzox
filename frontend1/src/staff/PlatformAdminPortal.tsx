import React, { useEffect, useRef, useState } from 'react';
import { api } from '../shared/api';
import {
  User,
  SupportedLanguage,
  InterpreterProfile,
  AuditLog,
  PlatformSettings
} from '../shared/types';
import { HistoryRange, inHistoryRange } from '../shared/historyRange';
import { HistoryRangeControl } from '../shared/components/HistoryRangeControl';
import { OperationalReports } from './OperationalReports';
import { WORKPLACE_OPTIONS } from '../shared/workplace';
import {
  Building2,
  ShieldCheck,
  BarChart3,
  Languages,
  Sliders,
  FileCheck2,
  Lock,
  Check,
  X,
  AlertTriangle,
  Search,
  ExternalLink,
  Save,
  Radio,
  Server,
  Ban,
  Trash2,
  LayoutDashboard,
  ChevronDown,
  UserPlus,
  Users,
  Video
} from 'lucide-react';

interface PlatformAdminPortalProps {
  currentUser: User;
  languages: SupportedLanguage[];
  interpreters: InterpreterProfile[];
  auditLogs: AuditLog[];
  settings: PlatformSettings;
  onUpdateLanguage: (code: string, data: Partial<SupportedLanguage>) => Promise<void>;
  onAddLanguage: (data: Partial<SupportedLanguage>) => Promise<void>;
  onVerifyInterpreter: (id: string, status: string, note?: string) => Promise<void>;
  onUpdateSettings: (settings: Partial<PlatformSettings>) => Promise<void>;
  onAccountsCreated?: () => Promise<void> | void;
  onOpenOperationalReports?: () => void;
  onOpenCreateMeeting?: () => void;
}

export const PlatformAdminPortal: React.FC<PlatformAdminPortalProps> = ({
  currentUser,
  languages,
  interpreters,
  auditLogs,
  settings,
  onUpdateLanguage,
  onAddLanguage,
  onVerifyInterpreter,
  onUpdateSettings,
  onAccountsCreated,
  onOpenCreateMeeting,
}) => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'languages' | 'verification' | 'settings' | 'audit' | 'organizations' | 'interpreters' | 'supervisors'>('dashboard');
  const [systemAdminOpen, setSystemAdminOpen] = useState(true);
  const searchRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
  const [orgName, setOrgName] = useState('');
  const [orgWorkplace, setOrgWorkplace] = useState('healthcare');
  const [workplaceTouched, setWorkplaceTouched] = useState(false);
  const [adminName, setAdminName] = useState('');
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [deskName, setDeskName] = useState('');
  const [deskEmail, setDeskEmail] = useState('');
  const [deskPassword, setDeskPassword] = useState('');
  const [orgMessage, setOrgMessage] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [orgError, setOrgError] = useState<string | null>(null);
  const [orgBusy, setOrgBusy] = useState(false);
  const [registeredOrgs, setRegisteredOrgs] = useState<Array<{
    organizationName: string;
    workplace?: string;
    accounts: Array<{ id: string; fullName: string; email: string; clientAccountType?: string; workplace?: string }>;
  }>>([]);
  const [intName, setIntName] = useState('');
  const [intEmail, setIntEmail] = useState('');
  const [intPhone, setIntPhone] = useState('');
  const [intExtension, setIntExtension] = useState('');
  const [intLanguages, setIntLanguages] = useState('amh, eng');
  const [intCategories, setIntCategories] = useState('healthcare');
  const [intPassword, setIntPassword] = useState('');
  const [supervisorName, setSupervisorName] = useState('');
  const [supervisorEmail, setSupervisorEmail] = useState('');
  const [supervisorPassword, setSupervisorPassword] = useState('');
  const [supervisorPhone, setSupervisorPhone] = useState('');
  const [supervisors, setSupervisors] = useState<Array<{ id: string; fullName: string; email: string; phone: string }>>([]);
  const [searchAudit, setSearchAudit] = useState('');
  const [auditRange, setAuditRange] = useState<HistoryRange>('month');

  // Add Language modal
  const [showAddLang, setShowAddLang] = useState(false);
  const [newCode, setNewCode] = useState('');
  const [newName, setNewName] = useState('');
  const [newNativeName, setNewNativeName] = useState('');
  const [newScript, setNewScript] = useState<'Ethiopic' | 'Latin' | 'Arabic'>('Ethiopic');
  const [newVariants, setNewVariants] = useState('');

  // Settings form
  const [assignmentTimeout, setAssignmentTimeout] = useState(settings.assignmentTimeoutSeconds);
  const [maxRetries, setMaxRetries] = useState(settings.maxAutoRetries);
  const [lowBandwidthPreset, setLowBandwidthPreset] = useState(settings.telecomLowBandwidthPreset);
  const [emergencyBypass, setEmergencyBypass] = useState(settings.emergencyPriorityBypass);
  const [allowRecording, setAllowRecording] = useState(settings.allowDirectRecording);
  const [bannerNotice, setBannerNotice] = useState(settings.systemBannerNotice);
  const [savingSettings, setSavingSettings] = useState(false);
  const [settingsSuccess, setSettingsSuccess] = useState(false);

  // Interpreter verification note modal
  const [verifyModalInt, setVerifyModalInt] = useState<{ id: string; targetState: string } | null>(null);
  const [verifyNote, setVerifyNote] = useState('');

  const loadRegistry = async () => {
    const [orgData, supervisorData] = await Promise.all([api.listOrganizations(), api.listSupervisors()]);
    setRegisteredOrgs(orgData.organizations);
    if (typeof orgData.emailConfigured === 'boolean') setEmailConfigured(orgData.emailConfigured);
    setSupervisors(supervisorData.supervisors);
  };

  useEffect(() => {
    if (!['organizations', 'interpreters', 'supervisors'].includes(activeTab)) return;
    loadRegistry().catch((err: Error) => setOrgError(err.message));
  }, [activeTab]);

  const registerOrganization = async (event: React.FormEvent) => {
    event.preventDefault();
    setOrgBusy(true);
    setOrgError(null);
    setOrgMessage(null);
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
      setWorkplaceTouched(false);
      setAdminName('');
      setAdminEmail('');
      setAdminPassword('');
      setDeskName('');
      setDeskEmail('');
      setDeskPassword('');
      try {
        await loadRegistry();
        await onAccountsCreated?.();
      } catch {
        // Account was created; refresh failures should not look like create failures.
      }
    } catch (err: any) {
      setOrgError(err.message);
    } finally {
      setOrgBusy(false);
    }
  };

  const registerSupervisor = async (event: React.FormEvent) => {
    event.preventDefault();
    setOrgBusy(true);
    setOrgError(null);
    setOrgMessage(null);
    try {
      const created = await api.createSupervisor({
        fullName: supervisorName,
        email: supervisorEmail,
        password: supervisorPassword,
        phone: supervisorPhone,
      });
      setOrgMessage(created.message);
      setSupervisorName('');
      setSupervisorEmail('');
      setSupervisorPassword('');
      setSupervisorPhone('');
      try {
        await loadRegistry();
        await onAccountsCreated?.();
      } catch {
        // Account was created; refresh failures should not look like create failures.
      }
    } catch (err: any) {
      setOrgError(err.message);
    } finally {
      setOrgBusy(false);
    }
  };

  const removeOrganization = async (organizationName: string) => {
    const confirmed = window.confirm(
      `Delete ${organizationName}? This removes its accounts, calls, sessions, and reports.`,
    );
    if (!confirmed) return;
    setOrgBusy(true);
    setOrgError(null);
    setOrgMessage(null);
    try {
      const result = await api.deleteOrganization(organizationName);
      setOrgMessage(
        `${organizationName} was deleted with ${result.removed.accounts} accounts, ${result.removed.requests} requests, and ${result.removed.sessions} sessions.`,
      );
      try {
        await loadRegistry();
        await onAccountsCreated?.();
      } catch {
        setRegisteredOrgs((current) => current.filter((item) => item.organizationName !== organizationName));
      }
    } catch (err: any) {
      setOrgError(err.message);
    } finally {
      setOrgBusy(false);
    }
  };

  const saveInterpreter = async (event: React.FormEvent) => {
    event.preventDefault();
    setOrgBusy(true);
    setOrgError(null);
    setOrgMessage(null);
    try {
      const created = await api.createInterpreter({
        fullName: intName,
        email: intEmail,
        password: intPassword,
        phone: intPhone,
        extension: intExtension,
        languages: intLanguages.split(',').map((item) => item.trim()).filter(Boolean),
        categories: intCategories.split(',').map((item) => item.trim()).filter(Boolean),
      });
      setOrgMessage(created.message);
      setIntName('');
      setIntEmail('');
      setIntPhone('');
      setIntExtension('');
      setIntPassword('');
      try {
        await loadRegistry();
        await onAccountsCreated?.();
      } catch {
        // Account was created; refresh failures should not look like create failures.
      }
    } catch (err: any) {
      setOrgError(err.message);
    } finally {
      setOrgBusy(false);
    }
  };

  const handleToggleLang = async (code: string, currentActive: boolean) => {
    try {
      await onUpdateLanguage(code, { isActive: !currentActive });
    } catch (err: any) {
      alert(`Error toggling language: ${err.message}`);
    }
  };

  const handleCreateLanguage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCode || !newName) return;
    try {
      await onAddLanguage({
        code: newCode.toLowerCase(),
        name: newName,
        nativeName: newNativeName || newName,
        script: newScript,
        variants: newVariants ? newVariants.split(',').map((s) => s.trim()) : [],
        isActive: true,
      });
      setShowAddLang(false);
      setNewCode('');
      setNewName('');
      setNewNativeName('');
      setNewVariants('');
    } catch (err: any) {
      alert(`Failed to add language: ${err.message}`);
    }
  };

  const handleSaveSettings = async () => {
    setSavingSettings(true);
    setSettingsSuccess(false);
    try {
      await onUpdateSettings({
        assignmentTimeoutSeconds: Number(assignmentTimeout),
        maxAutoRetries: Number(maxRetries),
        telecomLowBandwidthPreset: lowBandwidthPreset,
        emergencyPriorityBypass: emergencyBypass,
        allowDirectRecording: allowRecording,
        systemBannerNotice: bannerNotice,
      });
      setSettingsSuccess(true);
      setTimeout(() => setSettingsSuccess(false), 3000);
    } catch (err: any) {
      alert(`Failed to update settings: ${err.message}`);
    } finally {
      setSavingSettings(false);
    }
  };

  const handleConfirmVerification = async () => {
    if (!verifyModalInt) return;
    try {
      await onVerifyInterpreter(verifyModalInt.id, verifyModalInt.targetState, verifyNote);
      setVerifyModalInt(null);
      setVerifyNote('');
    } catch (err: any) {
      alert(`Error updating verification: ${err.message}`);
    }
  };

  const filteredLogs = auditLogs.filter(
    (l) =>
      inHistoryRange(l.timestamp, auditRange) &&
      (
        l.action.toLowerCase().includes(searchAudit.toLowerCase()) ||
        l.actorName.toLowerCase().includes(searchAudit.toLowerCase()) ||
        l.resourceId.toLowerCase().includes(searchAudit.toLowerCase())
      )
  );

  const sectionTitles: Record<typeof activeTab, string> = {
    dashboard: 'Dashboard',
    organizations: 'Organizations',
    interpreters: 'Interpreters',
    supervisors: 'Supervisors',
    languages: 'Languages',
    verification: 'Accreditation',
    settings: 'Configuration',
    audit: 'Audit Logs',
  };

  return (
    <div className="min-h-[calc(100vh-64px)] w-full bg-[#F6F7F4] flex">
      {/* Cobalt Blue Sidebar (SilverLogix style) */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#0F2B4D] text-white md:flex">
        <div className="flex h-20 items-center gap-3 px-5 border-b border-white/10">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/15 border border-white/20 shadow-sm">
            <ShieldCheck className="h-5 w-5 text-white" />
          </div>
          <div>
            <p className="text-base font-bold tracking-tight text-white">ORZO Admin</p>
            <p className="text-[11px] font-medium text-white/60">Platform management</p>
          </div>
        </div>
        <nav className="flex-1 space-y-1 p-3.5">
          <button
            type="button"
            onClick={() => setActiveTab('dashboard')}
            className={`mb-2 w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold cursor-pointer transition-colors ${
              activeTab === 'dashboard'
                ? 'bg-white/15 text-white'
                : 'text-white/75 hover:bg-white/10 hover:text-white'
            }`}
          >
            <LayoutDashboard className="h-4 w-4" />
            <span>Dashboard</span>
          </button>

          {onOpenCreateMeeting && (
            <button
              type="button"
              onClick={onOpenCreateMeeting}
              className="mb-2 w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold bg-white text-[#0C7A6E] hover:bg-white/90 cursor-pointer transition-all"
            >
              <Video className="h-4 w-4" />
              <span>Start Meeting</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setSystemAdminOpen((open) => !open)}
            className="mb-1 w-full flex items-center justify-between rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold text-white/75 hover:bg-white/10 hover:text-white cursor-pointer"
          >
            <span className="flex items-center gap-3">
              <ShieldCheck className="h-4 w-4" />
              System Administration
            </span>
            <ChevronDown className={`h-3.5 w-3.5 transition-transform ${systemAdminOpen ? 'rotate-180' : ''}`} />
          </button>

          {systemAdminOpen && (
            <div className="mb-2 ml-3 space-y-1 border-l border-white/15 pl-3">
              {([
                ['organizations', 'Organizations', Building2],
                ['interpreters', 'Interpreters', UserPlus],
                ['supervisors', 'Supervisors', Users],
              ] as const).map(([tab, label, Icon]) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setActiveTab(tab)}
                  className={`w-full flex items-center gap-2.5 rounded-lg px-3 py-2 text-left text-xs font-semibold cursor-pointer transition-colors ${
                    activeTab === tab
                      ? 'bg-white/15 text-white'
                      : 'text-white/65 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          )}

          {([
            ['languages', 'Languages', Languages],
            ['verification', 'Accreditation', FileCheck2],
            ['settings', 'Configuration', Sliders],
            ['audit', 'Audit Logs', Lock],
          ] as const).map(([tab, label, Icon]) => (
            <button
              key={tab}
              type="button"
              onClick={() => setActiveTab(tab)}
              className={`w-full flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-[13px] font-semibold cursor-pointer transition-colors ${
                activeTab === tab
                  ? 'bg-white/15 text-white'
                  : 'text-white/75 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </nav>
      </aside>

      <main className="min-w-0 flex-1 flex flex-col overflow-auto bg-[#F6F7F4]">
        {/* Top White Search & Profile Bar */}
        <div className="bg-white border-b border-slate-200/80 px-5 sm:px-8 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-0 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchRef}
              type="search"
              aria-label="Search organizations, interpreters, logs"
              value={searchAudit}
              onChange={(e) => setSearchAudit(e.target.value)}
              placeholder="Search organizations, interpreters, logs..."
              className="w-full h-10 pl-10 pr-16 text-sm rounded-xl border border-slate-200 bg-[#F6F7F4] text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 focus:bg-white transition"
            />
            <span className="hidden sm:inline-block absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-semibold text-slate-400">
              Ctrl + K
            </span>
          </div>

          <div className="w-full order-first md:hidden">
            <select
              value={activeTab}
              onChange={(e) => setActiveTab(e.target.value as typeof activeTab)}
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700"
              aria-label="Admin section"
            >
              <option value="dashboard">Dashboard</option>
              <option value="organizations">Organizations</option>
              <option value="interpreters">Interpreters</option>
              <option value="supervisors">Supervisors</option>
              <option value="languages">Languages</option>
              <option value="verification">Accreditation</option>
              <option value="settings">Configuration</option>
              <option value="audit">Audit Logs</option>
            </select>
          </div>
        </div>

        <div className="p-5 sm:p-8 flex-1">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">{sectionTitles[activeTab]}</h1>
              {activeTab === 'dashboard' && (
                <p className="mt-1 text-sm text-slate-500">Overview of your platform operations</p>
              )}
            </div>
            <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 shadow-xs">
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
              <span>Secure admin session</span>
            </div>
          </div>

          {/* KPI summary cards (dashboard only) */}
          {activeTab === 'dashboard' && (
          <div className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Building2 className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Organizations</p>
                  <p className="text-2xl font-bold text-slate-900 leading-tight">{registeredOrgs.length}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">Active institutions</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Users className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Interpreters</p>
                  <p className="text-2xl font-bold text-slate-900 leading-tight">{interpreters.length}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">Accredited registry</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Languages className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Languages</p>
                  <p className="text-2xl font-bold text-slate-900 leading-tight">{languages.filter((l) => l.isActive).length}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">Active catalog</span>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm flex flex-col justify-between gap-3 min-w-0">
              <div className="flex items-center gap-3">
                <div className="h-9 w-9 sm:h-11 sm:w-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Lock className="h-5 w-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold text-slate-500">Audit Logs</p>
                  <p className="text-2xl font-bold text-slate-900 leading-tight">{auditLogs.length}</p>
                </div>
              </div>
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-slate-500">Immutable events</span>
              </div>
            </div>
          </div>
          )}

      {activeTab === 'dashboard' && (
        <div className="space-y-6">
          <OperationalReports />
        </div>
      )}

      {activeTab === 'organizations' && (
        <div className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-2">
          <form onSubmit={registerOrganization} className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">Open an organization</h3>
            <p className="text-xs text-slate-500">Each organization gets an admin account and a triage desk. Each address receives its own welcome email when mail is set up on the server.</p>
            {emailConfigured === false && (
              <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-950">
                This server cannot send email yet. The account is still saved. Give each person the temporary password yourself until SMTP_HOST, SMTP_USER, and SMTP_PASS are set on the host.
              </p>
            )}
            <input
              value={orgName}
              onChange={(e) => {
                const name = e.target.value;
                setOrgName(name);
                if (!workplaceTouched) {
                  const guessed = name.toLowerCase();
                  if (/(court|judicial|bench|ፍርድ)/.test(guessed)) setOrgWorkplace('legal_court');
                  else if (/(immigrat|refugee|unhcr|asylum)/.test(guessed)) setOrgWorkplace('immigration');
                  else if (/(\bngo\b|humanitarian|charit)/.test(guessed)) setOrgWorkplace('ngo_humanitarian');
                  else if (/(hospital|clinic|health)/.test(guessed)) setOrgWorkplace('healthcare');
                }
              }}
              required
              placeholder="Organization name"
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
            />
            <select
              value={orgWorkplace}
              onChange={(e) => {
                setWorkplaceTouched(true);
                setOrgWorkplace(e.target.value);
              }}
              aria-label="Organization service"
              className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
            >
              {WORKPLACE_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 pt-1">Organization admin</p>
            <input value={adminName} onChange={(e) => setAdminName(e.target.value)} required placeholder="Admin full name" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={adminEmail} onChange={(e) => setAdminEmail(e.target.value)} required type="email" placeholder="Admin email" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={adminPassword} onChange={(e) => setAdminPassword(e.target.value)} required type="password" minLength={6} placeholder="Temporary admin password" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-400 pt-1">Triage desk</p>
            <input value={deskName} onChange={(e) => setDeskName(e.target.value)} placeholder="Desk name (optional)" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={deskEmail} onChange={(e) => setDeskEmail(e.target.value)} required type="email" placeholder="Triage desk email" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={deskPassword} onChange={(e) => setDeskPassword(e.target.value)} required type="password" minLength={6} placeholder="Temporary triage password" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <button disabled={orgBusy} className="bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-sm font-semibold px-4 py-2 rounded-lg cursor-pointer">
              {orgBusy ? 'Sending...' : 'Create accounts and email credentials'}
            </button>
            {orgError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{orgError}</p>}
            {orgMessage && (
              <p className={`rounded-lg px-3 py-2 text-sm ${/not configured/i.test(orgMessage) ? 'border border-amber-200 bg-amber-50 text-amber-950' : 'bg-emerald-50 text-emerald-700'}`}>
                {orgMessage}
              </p>
            )}
          </form>

          <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
            <h3 className="text-sm font-bold text-slate-900">Organizations</h3>
            <div className="mt-3 space-y-3">
              {registeredOrgs.map((org) => (
                <div key={org.organizationName} className="rounded-2xl border border-slate-200 bg-[#F6F7F4] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div className="text-xs font-bold text-slate-900">{org.organizationName}</div>
                    <button
                      type="button"
                      disabled={orgBusy}
                      onClick={() => removeOrganization(org.organizationName)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Delete
                    </button>
                  </div>
                  <ul className="mt-2 space-y-2">
                    {org.accounts.map((account) => (
                      <li key={account.id} className="flex items-center justify-between gap-3 text-xs text-slate-600">
                        <span className="min-w-0 truncate">
                          {account.clientAccountType === 'organization_admin' ? 'Admin' : 'Triage'} — {account.fullName} ({account.email})
                        </span>
                        <select
                          value={account.workplace || org.workplace || 'healthcare'}
                          aria-label={`Service for ${account.email}`}
                          onChange={(event) => {
                            const workplace = event.target.value;
                            setRegisteredOrgs((current) => current.map((item) => item.organizationName === org.organizationName
                              ? {
                                  ...item,
                                  workplace,
                                  accounts: item.accounts.map((row) => ({ ...row, workplace })),
                                }
                              : item));
                            api.updateOrganizationWorkplace(org.organizationName, workplace)
                              .then(() => onAccountsCreated?.())
                              .catch((err: Error) => setOrgError(err.message));
                          }}
                          className="h-8 shrink-0 rounded-full border border-[#0E9384]/20 bg-[#0E9384]/10 px-2.5 text-[11px] font-semibold text-[#0C7A6E]"
                        >
                          {WORKPLACE_OPTIONS.map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
          </div>
        </div>
      )}

      {activeTab === 'interpreters' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <form onSubmit={saveInterpreter} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Add an interpreter</h3>
              <p className="mt-1 text-xs text-slate-500">Create the interpreter profile and sign-in account.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input value={intName} onChange={(e) => setIntName(e.target.value)} required placeholder="Full name" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <input value={intEmail} onChange={(e) => setIntEmail(e.target.value)} required type="email" placeholder="Email" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <input value={intPassword} onChange={(e) => setIntPassword(e.target.value)} required type="password" minLength={6} placeholder="Temporary password" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <input value={intPhone} onChange={(e) => setIntPhone(e.target.value)} placeholder="Phone" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <input value={intExtension} onChange={(e) => setIntExtension(e.target.value)} placeholder="Extension" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <input value={intLanguages} onChange={(e) => setIntLanguages(e.target.value)} required placeholder="Languages: amh, orm" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
              <select
                value={intCategories}
                onChange={(e) => setIntCategories(e.target.value)}
                aria-label="Interpreter service"
                className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15 sm:col-span-2"
              >
                {WORKPLACE_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
              <button disabled={orgBusy} className="sm:col-span-2 rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
                {orgBusy ? 'Saving...' : 'Save interpreter'}
              </button>
            </div>
            {orgError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{orgError}</p>}
            {orgMessage && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{orgMessage}</p>}
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Interpreter registry</h3>
            <div className="mt-3 space-y-2">
              {interpreters.map((item) => {
                const primary = item.serviceCategories[0] || 'healthcare';
                const secondary = item.serviceCategories[1] || '';
                const dualCount = interpreters.filter((person) => person.serviceCategories.length >= 2).length;
                const canHaveSecond = Boolean(secondary) || dualCount < 2;
                const saveDomains = (nextPrimary: string, nextSecondary: string) => {
                  const domains = [nextPrimary, nextSecondary].filter((domain, index, list) => domain && list.indexOf(domain) === index);
                  api.updateInterpreterProfile(item.id, { serviceCategories: domains as InterpreterProfile['serviceCategories'] })
                    .then(() => onAccountsCreated?.())
                    .catch((err: Error) => setOrgError(err.message));
                };
                return (
                <div key={item.id} className="rounded-xl border border-slate-200 bg-[#F6F7F4] p-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-slate-900">{item.fullName}</p>
                      <p className="mt-1 text-[11px] capitalize text-slate-500">{item.verificationState}</p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1.5">
                      <select
                        value={primary}
                        aria-label={`Service for ${item.fullName}`}
                        onChange={(event) => saveDomains(event.target.value, secondary)}
                        className="h-8 rounded-full border border-[#0E9384]/20 bg-white px-2 text-[11px] font-semibold text-[#0C7A6E]"
                      >
                        {WORKPLACE_OPTIONS.map((option) => (
                          <option key={option.value} value={option.value}>{option.label}</option>
                        ))}
                      </select>
                      {canHaveSecond && (
                        <select
                          value={secondary}
                          aria-label={`Second service for ${item.fullName}`}
                          onChange={(event) => saveDomains(primary, event.target.value)}
                          className="h-8 rounded-full border border-slate-200 bg-white px-2 text-[11px] font-semibold text-slate-600"
                        >
                          <option value="">One service</option>
                          {WORKPLACE_OPTIONS.filter((option) => option.value !== primary).map((option) => (
                            <option key={option.value} value={option.value}>{option.label}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  </div>
                </div>
                );
              })}
              {interpreters.length === 0 && <p className="text-xs text-slate-500">No interpreters registered.</p>}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'supervisors' && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <form onSubmit={registerSupervisor} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-3">
            <div>
              <h3 className="text-base font-bold text-slate-900">Create a supervisor</h3>
              <p className="mt-1 text-xs text-slate-500">Supervisors can manage organizations and interpreters.</p>
            </div>
            <input value={supervisorName} onChange={(e) => setSupervisorName(e.target.value)} required placeholder="Supervisor full name" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={supervisorEmail} onChange={(e) => setSupervisorEmail(e.target.value)} required type="email" placeholder="Supervisor email" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={supervisorPassword} onChange={(e) => setSupervisorPassword(e.target.value)} required type="password" minLength={6} placeholder="Temporary supervisor password" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <input value={supervisorPhone} onChange={(e) => setSupervisorPhone(e.target.value)} placeholder="Phone (optional)" className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15" />
            <button disabled={orgBusy} className="rounded-xl bg-blue-600 px-4 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60 cursor-pointer">
              {orgBusy ? 'Saving...' : 'Create supervisor'}
            </button>
            {orgError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{orgError}</p>}
            {orgMessage && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">{orgMessage}</p>}
          </form>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h3 className="text-sm font-bold text-slate-900">Supervisor accounts</h3>
            <div className="mt-3 space-y-2">
              {supervisors.map((person) => (
                <div key={person.id} className="rounded-xl border border-slate-200 bg-[#F6F7F4] p-3">
                  <p className="text-xs font-bold text-slate-900">{person.fullName}</p>
                  <p className="mt-1 text-[11px] text-slate-500">{person.email}</p>
                </div>
              ))}
              {supervisors.length === 0 && <p className="text-xs text-slate-500">No supervisors registered.</p>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 1: SUPPORTED LANGUAGES CATALOG (FR-014, FR-019) */}
      {activeTab === 'languages' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-[#F6F7F4] flex items-center justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                National Supported Language Catalog (SRS FR-014)
              </h3>
              <p className="text-xs text-slate-500">
                Only Amharic, English, Afaan Oromo, Sidama, Wolaytta, and Tigrinya are used. A call rings only when the interpreter has both languages.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/75 text-slate-700 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Code</th>
                  <th className="py-3 px-4">Language Name</th>
                  <th className="py-3 px-4">Native Name</th>
                  <th className="py-3 px-4">Script</th>
                  <th className="py-3 px-4">Dialect Variants</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {languages.map((l) => (
                  <tr key={l.code} className="hover:bg-[#F6F7F4]/80">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900 uppercase">{l.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">{l.name}</td>
                    <td className="py-3 px-4 text-slate-700 font-medium">{l.nativeName}</td>
                    <td className="py-3 px-4 text-slate-600">
                      <span className="bg-slate-100 px-2 py-0.5 rounded text-[11px] font-mono">
                        {l.script}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-500 max-w-xs truncate">
                      {l.variants.join(', ')}
                    </td>
                    <td className="py-3 px-4">
                      {l.isActive ? (
                        <span className="inline-flex items-center text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-full font-semibold border border-emerald-200 text-[11px]">
                          Active
                        </span>
                      ) : (
                        <span className="inline-flex items-center text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full font-semibold text-[11px]">
                          Inactive
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => handleToggleLang(l.code, l.isActive)}
                        className={`text-xs font-semibold px-2.5 py-1 rounded cursor-pointer ${
                          l.isActive
                            ? 'text-red-700 hover:bg-red-50'
                            : 'text-emerald-700 hover:bg-emerald-50'
                        }`}
                      >
                        {l.isActive ? 'Deactivate' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: INTERPRETER ACCREDITATION REGISTRY (FR-011, FR-012, FR-013) */}
      {activeTab === 'verification' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-[#F6F7F4]">
            <h3 className="text-sm font-bold text-slate-900">
              Accredited Interpreters Verification Status (SRS FR-012)
            </h3>
            <p className="text-xs text-slate-500">
              High-stakes medical and court assignments require verified credentials. Unverified or suspended interpreters are excluded from dispatch (FR-013).
            </p>
          </div>

          <div className="divide-y divide-slate-100">
            {interpreters.map((int) => (
              <div key={int.id} className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 hover:bg-[#F6F7F4]">
                <div className="space-y-1.5">
                  <div className="flex items-center space-x-2">
                    <h4 className="text-sm font-bold text-slate-900">{int.fullName}</h4>
                    <span
                      className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                        int.verificationState === 'verified'
                          ? 'bg-emerald-100 text-emerald-800'
                          : int.verificationState === 'suspended'
                          ? 'bg-red-100 text-red-800'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {int.verificationState}
                    </span>
                    <span className="text-xs text-slate-500">ID: {int.id}</span>
                  </div>
                  <div className="text-xs text-slate-600">
                    <strong>Languages:</strong>{' '}
                    {int.supportedLanguages.map((l) => `${l.languageCode.toUpperCase()} (${l.proficiency})`).join(', ')}
                  </div>
                  <div className="text-xs text-slate-500">
                    <strong>Credentials:</strong>{' '}
                    {int.qualifications.map((q) => `${q.title} [${q.issuingBody}]`).join(' • ')}
                  </div>
                </div>

                <div className="flex items-center space-x-2 shrink-0">
                  {int.verificationState !== 'verified' && (
                    <button
                      onClick={() => setVerifyModalInt({ id: int.id, targetState: 'verified' })}
                      className="px-3 py-1.5 text-xs font-bold bg-emerald-700 text-white rounded-lg hover:bg-emerald-800 cursor-pointer"
                    >
                      Approve & Verify
                    </button>
                  )}
                  {int.verificationState === 'pending' && (
                    <button
                      onClick={() => setVerifyModalInt({ id: int.id, targetState: 'rejected' })}
                      className="px-3 py-1.5 text-xs font-semibold text-red-800 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      Reject
                    </button>
                  )}
                  {int.verificationState !== 'suspended' && int.verificationState !== 'rejected' && (
                    <button
                      onClick={() => setVerifyModalInt({ id: int.id, targetState: 'suspended' })}
                      className="px-3 py-1.5 text-xs font-semibold text-red-700 border border-red-200 hover:bg-red-50 rounded-lg cursor-pointer"
                    >
                      Suspend
                    </button>
                  )}
                  {int.verificationState === 'suspended' && (
                    <button
                      onClick={() => setVerifyModalInt({ id: int.id, targetState: 'verified' })}
                      className="px-3 py-1.5 text-xs font-bold bg-blue-700 text-white rounded-lg hover:bg-blue-800 cursor-pointer"
                    >
                      Reinstate
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: PLATFORM SETTINGS (FR-016, 7.4) */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-3xl space-y-6">
          <div>
            <h3 className="text-base font-bold text-slate-900">Global Platform Configuration</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tune dispatch timeouts, telecom network resilience, and security policies.
            </p>
          </div>

          {settingsSuccess && (
            <div className="p-3 bg-emerald-50 border border-emerald-300 text-emerald-800 text-xs rounded-lg flex items-center space-x-2">
              <Check className="w-4 h-4 text-emerald-600" />
              <span>Configuration successfully saved and applied to dispatch workers.</span>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Interpreter Assignment Accept Timeout (Seconds)
              </label>
              <input
                type="number"
                min={15}
                max={180}
                value={assignmentTimeout}
                onChange={(e) => setAssignmentTimeout(Number(e.target.value))}
                className="w-48 h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                After this duration, unanswered assignments automatically cycle to next candidate or coordinator queue (FR-033).
              </p>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Maximum Automated Dispatch Retries
              </label>
              <input
                type="number"
                min={1}
                max={5}
                value={maxRetries}
                onChange={(e) => setMaxRetries(Number(e.target.value))}
                className="w-48 h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </div>

            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-slate-900">Emergency Priority Bypass</div>
                  <div className="text-[11px] text-slate-500">
                    Emergency requests skip the normal queue and are offered to the next available verified interpreter.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={emergencyBypass}
                  onChange={(e) => setEmergencyBypass(e.target.checked)}
                  className="rounded text-amber-600 h-4 w-4"
                />
              </label>
            </div>

            {/* Telecom Low Bandwidth Preset */}
            <div className="p-4 bg-[#F6F7F4] border border-slate-200 rounded-xl">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="text-xs font-bold text-slate-900">
                    Ethiopian Telecom Low-Bandwidth Resilience Preset
                  </div>
                  <div className="text-[11px] text-slate-500">
                    Forces 16kbps Opus voice audio codec fallback for unstable rural 3G/4G connections.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={lowBandwidthPreset}
                  onChange={(e) => setLowBandwidthPreset(e.target.checked)}
                  className="rounded text-purple-600 h-4 w-4"
                />
              </label>
            </div>

            {/* Direct Recording Warning per SRS FR-016 & 7.4 */}
            <div className="p-4 bg-red-50/60 border border-red-200 rounded-xl">
              <label className="flex items-start justify-between cursor-pointer">
                <div className="pr-4">
                  <div className="text-xs font-bold text-red-900 flex items-center">
                    <Ban className="w-3.5 h-3.5 mr-1 text-red-700" />
                    Session Media Recording Policy (SRS Section 7.4)
                  </div>
                  <div className="text-[11px] text-red-800 mt-0.5 leading-relaxed">
                    <strong>Recording is disabled by default.</strong> Any recording requires written legal policy approval, patient/witness explicit consent, and defined retention rules. Turning this on without prior legal approval breaches SRS Section 7.4.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={allowRecording}
                  onChange={(e) => setAllowRecording(e.target.checked)}
                  className="mt-1 rounded text-red-600 h-4 w-4"
                />
              </label>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                System Broadcast Announcement Notice
              </label>
              <input
                type="text"
                value={bannerNotice}
                onChange={(e) => setBannerNotice(e.target.value)}
                className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-200">
            <button
              onClick={handleSaveSettings}
              disabled={savingSettings}
              className="px-5 py-2.5 bg-blue-600 text-white text-xs font-bold rounded-xl hover:bg-blue-700 transition-colors shadow-xs flex items-center space-x-1.5 cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>{savingSettings ? 'Saving...' : 'Save Configuration'}</span>
            </button>
          </div>
        </div>
      )}

      {/* TAB 4: AUDIT LOGS (FR-066, FR-067, 7.5) */}
      {activeTab === 'audit' && (
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-200 bg-[#F6F7F4] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">
                Security & Operational Audit Trail (SRS FR-066)
              </h3>
              <p className="text-xs text-slate-500">
                Non-tamperable chronological security log for privileged actions, reassignments, and verification checks.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row sm:items-center gap-2">
              <HistoryRangeControl value={auditRange} onChange={setAuditRange} />
            <div className="relative w-64">
              <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search action, actor, resource..."
                value={searchAudit}
                onChange={(e) => setSearchAudit(e.target.value)}
                className="w-full pl-8 pr-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none"
              />
            </div>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100/75 text-slate-700 font-bold uppercase tracking-wider text-[11px] border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Actor</th>
                  <th className="py-3 px-4">Resource</th>
                  <th className="py-3 px-4">Result</th>
                  <th className="py-3 px-4">Security Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredLogs.length === 0 && (
                  <tr>
                    <td className="py-8 px-4 text-center text-slate-500" colSpan={6}>No audit entries in this period.</td>
                  </tr>
                )}
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-[#F6F7F4]">
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-bold text-slate-900">
                      {log.action}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700">
                      <span className="font-semibold">{log.actorName}</span>{' '}
                      <span className="text-[11px] text-slate-400">({log.actorRole})</span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-600">
                      {log.resourceType}:{log.resourceId}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`text-[11px] font-bold uppercase px-2 py-0.5 rounded ${
                          log.result === 'success'
                            ? 'bg-emerald-100 text-emerald-800'
                            : log.result === 'denied'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {log.result}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-slate-500 max-w-xs truncate text-[11px]">
                      {log.securityMetadata?.note || log.correlationId}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
        </div>
      </main>

      {/* Add Language Modal */}
      {showAddLang && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">Add Ethiopian Language to Catalog</h3>
            <form onSubmit={handleCreateLanguage} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Language Code (ISO/Custom 3-letter)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., kst, brm, hrr"
                  value={newCode}
                  onChange={(e) => setNewCode(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Language Name (English)
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g., Harari"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Native Script Display
                </label>
                <input
                  type="text"
                  placeholder="e.g., ሐረሪ"
                  value={newNativeName}
                  onChange={(e) => setNewNativeName(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Orthography / Script Type
                </label>
                <select
                  value={newScript}
                  onChange={(e) => setNewScript(e.target.value as any)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                >
                  <option value="Ethiopic">Ethiopic (ግዕዝ)</option>
                  <option value="Latin">Latin / Qubee</option>
                  <option value="Arabic">Arabic</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Regional Dialect Variants (comma separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g., Jugol, Aw Abdal"
                  value={newVariants}
                  onChange={(e) => setNewVariants(e.target.value)}
                  className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-500/15"
                />
              </div>

              <div className="pt-3 flex items-center justify-end space-x-2 border-t">
                <button
                  type="button"
                  onClick={() => setShowAddLang(false)}
                  className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Save Language
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Verify Interpreter Modal */}
      {verifyModalInt && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200">
            <h3 className="text-base font-bold text-slate-900">
              Update Accreditation Status: {verifyModalInt.targetState.toUpperCase()}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Interpreter ID: {verifyModalInt.id}. This action is logged permanently to the platform security audit trail.
            </p>

            <div className="mt-4">
              <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                Audit Note / Verification Registry Reference
              </label>
              <textarea
                rows={3}
                value={verifyNote}
                onChange={(e) => setVerifyNote(e.target.value)}
                placeholder="e.g. Verified with Ethiopian Medical Association registry #EMA-2026-904"
                className="w-full text-xs p-2 border border-slate-300 rounded-lg focus:ring-1 focus:ring-purple-500"
              />
            </div>

            <div className="pt-4 mt-4 flex items-center justify-end space-x-2 border-t">
              <button
                onClick={() => setVerifyModalInt(null)}
                className="px-3 py-1.5 text-xs text-slate-600 hover:text-slate-800"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmVerification}
                className="px-4 py-2 text-xs font-bold bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                Confirm Status Change
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
