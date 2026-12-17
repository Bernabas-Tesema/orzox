import React, { useState, useEffect } from 'react';
import { api } from '../shared/api';
import { HistoryRange } from '../shared/historyRange';
import { HistoryRangeControl } from '../shared/components/HistoryRangeControl';
import {
  BarChart3,
  TrendingUp,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Globe,
  Users,
  Building
} from 'lucide-react';

export const OperationalReports: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dateRange, setDateRange] = useState<HistoryRange>('month');

  useEffect(() => {
    loadReports();
  }, [dateRange]);

  const loadReports = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.getReports(dateRange);
      setData(res);
    } catch (err) {
      console.error(err);
      setData(null);
      setError(err instanceof Error ? err.message : 'Could not load operational statistics');
    } finally {
      setLoading(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <span className="sr-only">Compiling operational statistics...</span>
        {!compact && <div className="h-24 rounded-2xl border border-slate-200 bg-white animate-pulse" />}
        <div className={`grid grid-cols-2 gap-3 ${compact ? '' : 'lg:grid-cols-4'}`}>
          {[0, 1, 2, 3].map((item) => (
            <div key={item} className="h-32 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="h-3 w-24 rounded bg-slate-100 animate-pulse" />
              <div className="mt-4 h-6 w-12 rounded bg-slate-100 animate-pulse" />
              <div className="mt-3 h-3 w-32 max-w-full rounded bg-slate-100 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white px-6 py-12 rounded-2xl border border-slate-200 text-center space-y-3">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-amber-50">
          <AlertTriangle className="w-6 h-6 text-amber-600" />
        </div>
        <p className="text-sm text-slate-700 max-w-md mx-auto">{error || 'No operational statistics available yet.'}</p>
        <button
          type="button"
          onClick={loadReports}
          className="h-9 px-4 rounded-lg border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:bg-[#F6F7F4] cursor-pointer"
        >
          Retry
        </button>
      </div>
    );
  }

  const summary = data.summary || {};
  const languageDemand = data.languageDemand || {};
  const categoryDemand = data.categoryDemand || {};

  return (
    <div className={`space-y-6 transition-opacity ${loading ? 'opacity-60' : ''}`} aria-busy={loading}>
      {/* Header */}
      {!compact && (
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center space-x-2">
            <BarChart3 className="w-5 h-5 text-blue-600" />
            <h2 className="text-lg font-bold text-slate-900">
              Operational statistics
            </h2>
          </div>
          <p className="text-sm text-slate-500 mt-1">
            Counted from live requests, sessions, and interpreter availability.
          </p>
        </div>

        <HistoryRangeControl value={dateRange} onChange={setDateRange} />
      </div>
      )}

      {/* KPI Cards */}
      <div className={`grid grid-cols-2 gap-3 ${compact ? '' : 'lg:grid-cols-4'}`}>
        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Total Requests</span>
            <TrendingUp className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.totalRequests ?? 0}
          </div>
          <div className="text-xs text-slate-500 mt-1 leading-5">
            {summary.completedRequests ?? 0} completed · {summary.unmatchedRequests ?? 0} still open
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Completion Rate</span>
            <CheckCircle2 className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.completionRatePercent ?? 0}%
          </div>
          <div className="text-xs text-slate-500 mt-1 leading-5">
            Completed calls divided by requests in this range
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Avg Dispatch Response</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {summary.avgResponseTimeSeconds == null ? '—' : `${summary.avgResponseTimeSeconds}s`}
          </div>
          <div className="text-xs text-slate-500 mt-1 leading-5">
            {summary.avgResponseTimeSeconds == null ? 'No accepted call in this range' : 'Average time to accept'}
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Active Interpreters</span>
            <Users className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-bold text-slate-900 mt-2 tabular-nums">
            {(summary.availableInterpreters ?? 0) + (summary.busyInterpreters ?? 0)}
          </div>
          <div className="text-xs text-slate-500 mt-1 leading-5">
            {summary.availableInterpreters ?? 0} available · {summary.busyInterpreters ?? 0} on a call · {summary.offlineInterpreters ?? 0} offline
          </div>
        </div>
      </div>

      {/* Breakdowns: Language Demand & Sector Distribution */}
      {!compact && <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Language Demand */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center">
            <Globe className="w-4 h-4 mr-2 text-blue-600" />
            Language Intake Distribution
          </h3>
          <div className="space-y-3">
            {Object.keys(languageDemand).length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">No requests in this range.</p>
            )}
            {Object.entries(languageDemand).map(([lang, row]: [string, any]) => {
              const count = typeof row === 'number' ? row : row.count;
              const label = typeof row === 'number' ? lang : row.name;
              const percentage = Math.round((count / Math.max(summary.totalRequests || 1, 1)) * 100) || 0;
              return (
                <div key={lang}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800">
                      {lang === 'unknown' ? 'Unknown language' : label}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {count} requests ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className={`h-2 rounded-full ${
                        lang === 'unknown' ? 'bg-amber-500' : 'bg-blue-600'
                      }`}
                      style={{ width: `${percentage}%`, minWidth: count > 0 ? 8 : 0 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Sector Distribution */}
        <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4 flex items-center">
            <Building className="w-4 h-4 mr-2 text-blue-600" />
            Service Category Distribution
          </h3>
          <div className="space-y-3">
            {Object.keys(categoryDemand).length === 0 && (
              <p className="rounded-xl border border-dashed border-slate-200 py-8 text-center text-sm text-slate-500">No requests in this range.</p>
            )}
            {Object.entries(categoryDemand).map(([cat, count]: [string, any]) => {
              const percentage = Math.round((count / Math.max(summary.totalRequests || 1, 1)) * 100) || 0;
              return (
                <div key={cat}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-semibold text-slate-800 capitalize">
                      {cat.replace('_', ' ')}
                    </span>
                    <span className="text-slate-500 tabular-nums">
                      {count} ({percentage}%)
                    </span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{ width: `${percentage}%`, minWidth: count > 0 ? 8 : 0 }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>}

    </div>
  );
};
