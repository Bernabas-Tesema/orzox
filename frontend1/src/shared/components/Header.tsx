import React from 'react';
import { User, PlatformNotification } from '../types';
import {
  Bell,
  ShieldCheck,
  UserCheck,
  Headphones,
  Building2,
  Activity,
  PhoneCall,
  LogOut,
  Monitor,
  FileCheck,
  ChevronDown,
  Globe,
} from 'lucide-react';

interface HeaderProps {
  currentUser: User;
  users: User[];
  onSwitchUser: (userId: string) => void;
  notifications: PlatformNotification[];
  onOpenNotifications: () => void;
  currentLocale: string;
  onChangeLocale: (locale: string) => void;
  activeSessionId?: string;
  onJoinActiveSession?: (sessionId: string) => void;
  pendingCompletionSessionIds?: string[];
  onOpenPendingCompletion?: (sessionId: string) => void;
  onLogout?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  currentUser,
  users,
  onSwitchUser,
  notifications,
  onOpenNotifications,
  currentLocale,
  onChangeLocale,
  activeSessionId,
  onJoinActiveSession,
  pendingCompletionSessionIds = [],
  onOpenPendingCompletion,
  onLogout,
}) => {
  const unreadCount = notifications.filter((n) => !n.read).length;

  const getRoleBadge = (role: string, user: User) => {
    switch (role) {
      case 'client':
        if (user.clientAccountType === 'organization_admin') {
          return {
            label: 'Org Admin',
            color: 'bg-blue-100 text-blue-800 border-blue-200',
            icon: <Building2 className="w-3.5 h-3.5 mr-1" />,
          };
        }
        return {
          label: 'Common Terminal',
          color: 'bg-slate-100 text-slate-800 border-slate-200',
          icon: <Monitor className="w-3.5 h-3.5 mr-1" />,
        };
      case 'interpreter':
        return {
          label: 'Interpreter',
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: <Headphones className="w-3.5 h-3.5 mr-1" />,
        };
      case 'supervisor':
        return {
          label: 'Supervisor',
          color: 'bg-amber-100 text-amber-800 border-amber-200',
          icon: <Activity className="w-3.5 h-3.5 mr-1" />,
        };
      case 'platform_admin':
        return {
          label: 'Admin',
          color: 'bg-blue-50 text-blue-700 border-blue-200',
          icon: <ShieldCheck className="w-3.5 h-3.5 mr-1" />,
        };
      default:
        return {
          label: role,
          color: 'bg-slate-100 text-slate-800 border-slate-200',
          icon: <UserCheck className="w-3.5 h-3.5 mr-1" />,
        };
    }
  };

  const badge = getRoleBadge(currentUser.role, currentUser);

  return (
    <header className="sticky top-0 z-40 safe-top border-b border-white/10 bg-[#0A1B33]/95 text-white backdrop-blur-xl">
      
      {/* Pending First-Session Completion Report Banner */}
      {currentUser.role === 'interpreter' && pendingCompletionSessionIds.length > 0 && onOpenPendingCompletion && (
        <div className="bg-amber-500 text-slate-950 px-4 py-2 text-xs md:text-sm font-semibold flex items-center justify-between shadow-inner">
          <div className="flex items-center space-x-2">
            <FileCheck className="w-4 h-4 shrink-0" />
            <span>
              <strong>Session Report Pending:</strong> Complete the report for session {pendingCompletionSessionIds[0]}
              {pendingCompletionSessionIds.length > 1 ? ` (+${pendingCompletionSessionIds.length - 1} more)` : ''}.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onOpenPendingCompletion(pendingCompletionSessionIds[0])}
            className="bg-slate-950 text-amber-300 px-3 py-1 rounded-md text-xs font-bold hover:bg-slate-900 transition-colors flex items-center shadow-xs cursor-pointer"
          >
            <FileCheck className="w-3.5 h-3.5 mr-1.5" />
            Complete Report
          </button>
        </div>
      )}

      {/* Active Session Global Alert Banner */}
      {activeSessionId && (
        <div className="bg-blue-800 text-white px-4 py-2 text-xs md:text-sm font-medium flex items-center justify-between shadow-inner">
          <div className="flex items-center space-x-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-blue-300 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-white"></span>
            </span>
            <span>
              <strong>Active Session:</strong> Room {activeSessionId} is ready to connect.
            </span>
          </div>
          {onJoinActiveSession && (
            <button
              onClick={() => onJoinActiveSession(activeSessionId)}
              className="bg-white text-blue-900 px-3 py-1 rounded-md text-xs font-bold hover:bg-blue-50 transition-colors flex items-center shadow-xs cursor-pointer"
            >
              <PhoneCall className="w-3.5 h-3.5 mr-1.5" />
              Join Room
            </button>
          )}
        </div>
      )}

      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo & Platform Name */}
          <div className="flex items-center space-x-3">
            <img src="/orzo-logo.png" alt="ORZO" className="w-10 h-10 rounded-full" />
            <span className="text-lg font-bold tracking-tight text-white">
              ORZO <span className="text-[#D9A23B]">Ethiopia</span>
            </span>
          </div>

          <div className="flex items-center space-x-2 sm:space-x-3">
            {/* Language Locale Preview */}
            <div className="relative hidden md:block">
              <select
                value={currentLocale}
                onChange={(e) => onChangeLocale(e.target.value)}
                aria-label="Interface language"
                className="h-9 appearance-none cursor-pointer rounded-lg border border-white/15 bg-white/10 pl-2.5 pr-8 text-xs font-semibold text-white hover:border-white/30 focus:outline-none focus:ring-2 focus:ring-[#D9A23B]/40"
              >
                <option value="en">English (EN)</option>
                <option value="am">አማርኛ (Amharic)</option>
                <option value="om">Afaan Oromoo</option>
                <option value="ti">ትግርኛ (Tigrinya)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-white/70" />
            </div>

            {/* Notifications Button */}
            <button
              onClick={onOpenNotifications}
              className="relative p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Notifications"
              aria-label="Notifications"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-[#D9A23B] text-[11px] font-bold text-[#0A1B33] ring-2 ring-[#0A1B33]">
                  {unreadCount}
                </span>
              )}
            </button>

            {/* Current Active User Profile Badge */}
            <div className="flex items-center gap-2.5 pl-3 border-l border-white/15">
              {currentUser.avatarUrl ? (
                <img src={currentUser.avatarUrl} alt="" className="w-8 h-8 rounded-full object-cover shrink-0" />
              ) : (
              <div className="w-9 h-9 rounded-full bg-blue-600 text-white font-semibold flex items-center justify-center text-xs shrink-0">
                {currentUser.fullName
                  ? currentUser.fullName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
                  : 'OR'}
              </div>
              )}
              <div className="hidden lg:block text-left">
                <div className="text-xs font-bold text-white leading-tight">
                  {currentUser.fullName}
                </div>
                <div className="flex items-center mt-0.5">
                  <span
                    className={`inline-flex items-center px-1.5 py-0.5 rounded-md text-[11px] font-semibold border ${badge.color}`}
                  >
                    {badge.icon}
                    {badge.label}
                  </span>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            {onLogout && (
              <button
                onClick={onLogout}
                className="p-2 rounded-lg text-white/70 hover:text-red-200 hover:bg-white/10 transition-colors cursor-pointer"
                title="Sign out / Switch Role"
                aria-label="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Phone: language choice sits on its own row so it stays readable */}
        <div className="border-t border-white/10 pb-3 pt-2.5 md:hidden">
          <label className="flex items-center gap-2.5">
            <Globe className="h-4 w-4 shrink-0 text-[#D9A23B]" />
            <span className="shrink-0 text-xs font-bold uppercase tracking-wide text-white/70">Language</span>
            <span className="relative min-w-0 flex-1">
              <select
                value={currentLocale}
                onChange={(e) => onChangeLocale(e.target.value)}
                aria-label="Interface language"
                className="h-11 w-full appearance-none cursor-pointer rounded-xl border-2 border-[#D9A23B] bg-white/10 pl-3 pr-10 text-sm font-semibold text-white shadow-sm focus:outline-none focus:ring-4 focus:ring-[#D9A23B]/25"
              >
                <option value="en">English (EN)</option>
                <option value="am">አማርኛ (Amharic)</option>
                <option value="om">Afaan Oromoo</option>
                <option value="ti">ትግርኛ (Tigrinya)</option>
              </select>
              <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#D9A23B]" />
            </span>
          </label>
        </div>
      </div>
    </header>
  );
};
