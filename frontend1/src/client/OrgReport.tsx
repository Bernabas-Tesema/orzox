import { useEffect, useState } from 'react';
import { Building2, Clock, AlertTriangle, CheckCircle2, ChevronLeft, ChevronRight, RefreshCw, Inbox, BarChart3, Users } from 'lucide-react';
import { api } from '../shared/api';
import { HistoryRange } from '../shared/historyRange';

type OrganizationReport = Awaited<ReturnType<typeof api.getOrganizationReport>>;
export type OrgReportSection = 'overview' | 'usage' | 'accounts' | 'recent';

const RECENT_PAGE_SIZE = 6;

export function OrgReport({
  range,
  section = 'overview',
}: {
  range: HistoryRange;
  section?: OrgReportSection;
}) {
  const [report, setReport] = useState<OrganizationReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [breakdown, setBreakdown] = useState<'language' | 'service'>('language');
  const [focus, setFocus] = useState('all');
  const [recentPage, setRecentPage] = useState(1);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    setReport(null);
    setError(null);
    setRecentPage(1);
    api.getOrganizationReport(range).then(setReport).catch((err: unknown) => {
      setError(err instanceof Error ? err.message : 'Could not load the organization report.');
    });
  }, [range, attempt]);

  if (error) {
    return (
      <div role="alert" className="flex flex-col items-center rounded-2xl border border-red-200 bg-white px-6 py-12 text-center shadow-sm">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <AlertTriangle className="h-5 w-5" />
        </span>
        <p className="mt-4 max-w-md text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => setAttempt((n) => n + 1)}
          className="mt-5 inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-[#F6F7F4] cursor-pointer"
        >
          <RefreshCw className="h-4 w-4" />
          Retry
        </button>
      </div>
    );
  }

  if (!report) {
    return (
      <div className="space-y-5" aria-busy="true">
        <span className="sr-only">Preparing the organization report...</span>
        <div className="h-28 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-32 animate-pulse rounded-2xl bg-white ring-1 ring-slate-200" />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    { label: 'Minutes used', value: report.summary.totalMinutes, icon: Clock, tile: 'bg-[#0E9384]/10 text-[#0E9384]' },
    { label: 'Requests', value: report.summary.totalRequests, icon: Building2, tile: 'bg-slate-100 text-slate-600' },
    { label: 'Completed', value: report.summary.completedRequests, icon: CheckCircle2, tile: 'bg-emerald-50 text-emerald-600' },
    { label: 'Emergency', value: report.summary.emergencyRequests, icon: AlertTriangle, tile: 'bg-amber-50 text-amber-600' },
  ];

  const totalRecentPages = Math.max(1, Math.ceil(report.recent.length / RECENT_PAGE_SIZE));
  const safeRecentPage = Math.min(recentPage, totalRecentPages);
  const pagedRecent = report.recent.slice(
    (safeRecentPage - 1) * RECENT_PAGE_SIZE,
    safeRecentPage * RECENT_PAGE_SIZE,
  );

  return (
    <div className="space-y-5">
      {section === 'overview' && (
        <>
          <div className="relative overflow-hidden rounded-2xl bg-[#0A1B33] p-6 sm:p-7 text-white shadow-lg shadow-[#0A1B33]/20">
            <div aria-hidden className="pointer-events-none absolute inset-0 orzo-grid" />
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#0E9384]/60 blur-3xl" />
            <div className="relative flex items-start gap-4">
              <span className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-white/10 ring-1 ring-white/15">
                <BarChart3 className="h-5 w-5 text-[#E8C56A]" />
              </span>
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">Organization usage</h2>
                <p className="mt-1.5 max-w-2xl text-sm text-white/70">
                  Minutes and request activity for <span className="font-semibold text-white">{report.organizationName}</span> only. Other organizations are not included.
                </p>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {cards.map((card) => (
              <div key={card.label} className="group rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs sm:text-sm font-medium text-slate-500">{card.label}</span>
                  <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${card.tile}`}>
                    <card.icon className="w-4 h-4" />
                  </span>
                </div>
                <div className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight tabular-nums text-slate-900">{card.value}</div>
              </div>
            ))}
          </div>
        </>
      )}

      {section === 'usage' && (
        <UsageFilter
          breakdown={breakdown}
          focus={focus}
          onBreakdown={(next) => {
            setBreakdown(next);
            setFocus('all');
          }}
          onFocus={setFocus}
          rows={Object.entries(breakdown === 'language' ? report.byLanguage : report.byCategory)}
        />
      )}

      {section === 'accounts' && (
        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
          <div className="flex items-center gap-3 px-5 py-4 border-b border-slate-100">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E9384]/10 text-[#0E9384]">
              <Users className="h-4 w-4" />
            </span>
            <h3 className="text-sm font-semibold text-slate-900">Accounts in this organization</h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[520px] text-left text-sm">
              <thead className="bg-[#F6F7F4]/80 text-xs text-slate-500">
                <tr>
                  <th className="px-5 py-2.5 font-medium">Account</th>
                  <th className="px-5 py-2.5 font-medium">Role</th>
                  <th className="px-5 py-2.5 font-medium text-right">Requests</th>
                  <th className="px-5 py-2.5 font-medium text-right">Minutes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {report.byAccount.map((account) => {
                  const initials = account.fullName.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
                  const isAdmin = account.clientAccountType === 'organization_admin';
                  return (
                    <tr key={account.id} className="hover:bg-[#F6F7F4]/60">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0E9384]/10 text-xs font-semibold text-[#0E9384]">{initials}</span>
                          <div className="min-w-0">
                            <div className="font-semibold text-slate-900 truncate">{account.fullName}</div>
                            <div className="text-xs text-slate-500 truncate">{account.email}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${isAdmin ? 'bg-[#0E9384]/10 text-[#0C7A6E]' : 'bg-slate-100 text-slate-600'}`}>
                          {isAdmin ? 'Organization admin' : 'Triage desk'}
                        </span>
                      </td>
                      <td className="px-5 py-3 text-right tabular-nums text-slate-700">{account.requests}</td>
                      <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">{account.minutes}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {section === 'recent' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-semibold text-slate-900">Recent activity</h3>
            {report.recent.length > RECENT_PAGE_SIZE && (
              <span className="text-xs font-semibold text-slate-500">
                Page {safeRecentPage} of {totalRecentPages}
              </span>
            )}
          </div>
          {report.recent.length === 0 && (
            <div className="flex flex-col items-center rounded-2xl border border-dashed border-slate-300 bg-white px-5 py-12 text-center">
              <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                <Inbox className="h-5 w-5" />
              </span>
              <p className="mt-3 text-sm text-slate-500">No interpretation activity in this period.</p>
            </div>
          )}
          <div className="grid gap-3 md:grid-cols-2">
            {pagedRecent.map((item) => (
              <article key={item.reference} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 hover:shadow-md">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="font-mono text-xs font-medium text-slate-400">{item.reference}</div>
                    <div className="mt-1 truncate text-[15px] font-semibold text-slate-900">{item.requesterName}</div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 text-xs">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-medium capitalize text-slate-600">{item.serviceCategory.replaceAll('_', ' ')}</span>
                      <span className={`rounded-full px-2.5 py-0.5 font-medium capitalize ${item.status === 'completed' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}>{item.status.replaceAll('_', ' ')}</span>
                    </div>
                  </div>
                  <div className="shrink-0 rounded-xl bg-[#0E9384]/[0.07] px-3.5 py-2 text-right ring-1 ring-[#0E9384]/10">
                    <div className="text-xl font-bold tabular-nums text-[#0A1B33]">{item.minutes}</div>
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-[#0E9384]">min</div>
                  </div>
                </div>
              </article>
            ))}
          </div>
          {report.recent.length > RECENT_PAGE_SIZE && (
            <div className="flex items-center justify-between pt-2">
              <button
                type="button"
                disabled={safeRecentPage <= 1}
                onClick={() => setRecentPage((p) => Math.max(1, p - 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F4] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                Previous
              </button>
              <button
                type="button"
                disabled={safeRecentPage >= totalRecentPages}
                onClick={() => setRecentPage((p) => Math.min(totalRecentPages, p + 1))}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-[#F6F7F4] disabled:opacity-40 cursor-pointer"
              >
                Next
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function UsageFilter({
  breakdown,
  focus,
  onBreakdown,
  onFocus,
  rows,
}: {
  breakdown: 'language' | 'service';
  focus: string;
  onBreakdown: (next: 'language' | 'service') => void;
  onFocus: (next: string) => void;
  rows: Array<[string, { requests: number; minutes: number }]>;
}) {
  const label = (name: string) => name.replaceAll('_', ' ');
  const visible = focus === 'all' ? rows : rows.filter(([name]) => name === focus);
  const maxMinutes = Math.max(1, ...visible.map(([, stats]) => stats.minutes));

  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
      <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0E9384]/10 text-[#0E9384]">
            <BarChart3 className="h-4 w-4" />
          </span>
          <h3 className="text-sm font-semibold text-slate-900">Usage</h3>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={breakdown}
            onChange={(event) => onBreakdown(event.target.value as 'language' | 'service')}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15"
          >
            <option value="language">By language</option>
            <option value="service">By service</option>
          </select>
          <select
            value={focus}
            onChange={(event) => onFocus(event.target.value)}
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-800 focus:border-[#0E9384] focus:outline-none focus:ring-4 focus:ring-[#0E9384]/15"
          >
            <option value="all">All</option>
            {rows.map(([name]) => (
              <option key={name} value={name}>{label(name)}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="overflow-x-auto">
      <table className="w-full min-w-[420px] text-left text-sm">
        <thead className="bg-[#F6F7F4]/80 text-xs text-slate-500">
          <tr>
            <th className="px-5 py-2.5 font-medium">{breakdown === 'language' ? 'Language' : 'Service'}</th>
            <th className="px-5 py-2.5 font-medium text-right">Requests</th>
            <th className="px-5 py-2.5 font-medium text-right">Minutes</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {visible.length === 0 && (
            <tr>
              <td className="px-5 py-10 text-center text-slate-500" colSpan={3}>No activity yet.</td>
            </tr>
          )}
          {visible.map(([name, stats]) => (
            <tr key={name} className="hover:bg-[#F6F7F4]/60">
              <td className="px-5 py-3">
                <div className="font-medium capitalize text-slate-800">{label(name)}</div>
                <div className="mt-1.5 h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full rounded-full bg-[#0E9384]" style={{ width: `${Math.round((stats.minutes / maxMinutes) * 100)}%` }} />
                </div>
              </td>
              <td className="px-5 py-3 text-right tabular-nums text-slate-700">{stats.requests}</td>
              <td className="px-5 py-3 text-right tabular-nums font-semibold text-slate-900">{stats.minutes}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
