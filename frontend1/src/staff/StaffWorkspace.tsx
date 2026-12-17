import { useState } from 'react';
import { BarChart3, LayoutDashboard, Video } from 'lucide-react';
import type { PortalState } from '../shared/usePortal';
import { InterpreterPortal } from './InterpreterPortal';
import { OperationalReports } from './OperationalReports';
import { PlatformAdminPortal } from './PlatformAdminPortal';
import { SupervisorWorkspace } from './SupervisorWorkspace';

type StaffView = 'main' | 'reports';

export function StaffWorkspace({
  portal,
  onOpenCreateMeeting,
}: {
  portal: PortalState;
  onOpenCreateMeeting?: () => void;
}) {
  const [view, setView] = useState<StaffView>('main');
  const user = portal.currentUser;
  if (!user) return null;

  const showReports = user.role === 'supervisor';

  if (user.role === 'interpreter') {
    return (
      <main className="flex-1 w-full max-w-[1380px] mx-auto px-3 sm:px-6 lg:px-8 py-4 sm:py-6 flex flex-col">
        <InterpreterPortal
          currentUser={user}
          profile={portal.interpreterProfile}
          assignments={portal.assignments}
          requests={portal.requests}
          languages={portal.languages}
          onToggleAvailability={portal.handleToggleAvailability}
          onRespondAssignment={portal.handleRespondAssignment}
          onJoinSession={(sessionId) => portal.setActiveSessionRoomId(sessionId)}
          onTakeWaitingCall={portal.handleTakeWaitingCall}
        />
      </main>
    );
  }

  return (
    <>
      {showReports && (
        <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8 pt-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div role="tablist" aria-label="Workspace view" className="inline-flex rounded-xl border border-slate-200 bg-white p-1 shadow-sm">
              <button
                onClick={() => setView('main')}
                role="tab"
                aria-selected={view === 'main'}
                className={`px-3.5 sm:px-4 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  view === 'main' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-900 hover:bg-[#F6F7F4]'
                }`}
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{user.role === 'supervisor' ? 'Coordinator Hub' : 'System Administration'}</span>
              </button>
              <button
                onClick={() => setView('reports')}
                role="tab"
                aria-selected={view === 'reports'}
                className={`px-3.5 sm:px-4 py-2 rounded-lg text-[13px] font-semibold flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
                  view === 'reports' ? 'bg-blue-50 text-blue-700' : 'text-slate-500 hover:text-slate-900 hover:bg-[#F6F7F4]'
                }`}
              >
                <BarChart3 className="w-4 h-4" />
                <span>Operational statistics</span>
              </button>
            </div>

            {/* Start Meeting button — platform_admin only */}
            {user.role === 'platform_admin' && onOpenCreateMeeting && (
              <button
                onClick={onOpenCreateMeeting}
                className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow cursor-pointer transition-all"
              >
                <Video className="w-4 h-4" />
                Start Meeting
              </button>
            )}
          </div>
        </div>
      )}

      <main className={`flex-1 w-full ${user.role === 'platform_admin' ? '' : 'max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8 py-6'}`}>
        {view === 'reports' && showReports ? (
          <OperationalReports />
        ) : (
          <>
            {user.role === 'supervisor' && (
              <SupervisorWorkspace
                currentUser={user}
                requests={portal.requests}
                sessions={portal.sessions}
                completions={portal.completions}
                interpreters={portal.interpreters}
                languages={portal.languages}
                onManualAssign={portal.handleManualAssign}
                onResolveUnknownLanguage={portal.handleResolveUnknownLanguage}
                onResolveIssue={portal.handleResolveIssue}
                onJoinSession={(sessionId) => portal.setActiveSessionRoomId(sessionId)}
                onAccountsCreated={portal.refreshData}
              />
            )}
            {user.role === 'platform_admin' && portal.settings && (
              <PlatformAdminPortal
                currentUser={user}
                languages={portal.languages}
                interpreters={portal.interpreters}
                auditLogs={portal.auditLogs}
                settings={portal.settings}
                onUpdateLanguage={portal.handleUpdateLanguage}
                onAddLanguage={portal.handleAddLanguage}
                onVerifyInterpreter={portal.handleVerifyInterpreter}
                onUpdateSettings={portal.handleUpdateSettings}
                onAccountsCreated={portal.refreshData}
                onOpenCreateMeeting={onOpenCreateMeeting}
              />
            )}
          </>
        )}
      </main>
    </>
  );
}
