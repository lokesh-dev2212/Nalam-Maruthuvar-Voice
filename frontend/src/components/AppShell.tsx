import type { ReactNode } from 'react';
import {
  CalendarCheck,
  FileScan,
  HeartPulse,
  Home,
  Hospital,
  Languages,
  Pill,
} from 'lucide-react';
import { SUPPORTED_LANGUAGES, WELCOME_COPY, type SupportedLanguage } from '../types/language';
import { NAV_ITEMS, type ScreenId } from '../types/navigation';
import { BackendStatusBadge } from './BackendStatusBadge';

interface AppShellProps {
  activeScreen: ScreenId;
  language: SupportedLanguage;
  backendStatus: 'checking' | 'connected' | 'offline';
  onSelectScreen: (screen: ScreenId) => void;
  onSelectLanguage: (language: SupportedLanguage) => void;
  children: ReactNode;
}

const SCREEN_ICONS: Record<ScreenId, typeof Home> = {
  home: Home,
  appointments: Hospital,
  translation: Languages,
  prescription: FileScan,
  reminders: Pill,
  followups: CalendarCheck,
};

export function AppShell({
  activeScreen,
  language,
  backendStatus,
  onSelectScreen,
  onSelectLanguage,
  children,
}: AppShellProps) {
  const copy = WELCOME_COPY[language];

  return (
    <div className="flex min-h-screen w-full flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/70 lg:bg-white/65 lg:p-5 lg:backdrop-blur-xl">
        <div>
          <div className="mb-6 flex items-center gap-3 px-2">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-bold leading-tight text-slate-900">
                {copy.brandName}
              </p>
              <p className="text-xs text-teal-700">Voice Healthcare</p>
            </div>
          </div>

          <nav aria-label="Main navigation" className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = SCREEN_ICONS[item.id];
              const isActive = item.id === activeScreen;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectScreen(item.id)}
                  className={`flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold transition ${
                    isActive
                      ? 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white shadow-md'
                      : 'text-slate-700 hover:bg-teal-50/80'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label[language]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 border-t border-teal-100 pt-4">
          <div className="flex flex-wrap gap-1.5">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`rounded-xl px-2.5 py-1.5 text-xs font-semibold transition ${
                  lang.code === language
                    ? 'bg-teal-600 text-white'
                    : 'bg-white/80 text-slate-700 hover:bg-teal-50'
                }`}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
          <BackendStatusBadge
            status={backendStatus}
            labels={{
              checking: copy.apiChecking,
              connected: copy.apiConnected,
              offline: copy.apiUnavailable,
            }}
          />
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-6">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-white/60 bg-white/75 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="truncate text-sm font-bold text-slate-900">{copy.brandName}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                  lang.code === language
                    ? 'bg-teal-600 text-white'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 lg:px-8 lg:py-7">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-white/80 bg-white/90 px-1 py-1.5 backdrop-blur-xl lg:hidden"
      >
        {NAV_ITEMS.map((item) => {
          const Icon = SCREEN_ICONS[item.id];
          const isActive = item.id === activeScreen;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectScreen(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 rounded-xl py-1.5 text-[11px] font-medium transition ${
                isActive ? 'bg-teal-50 text-teal-700' : 'text-slate-600'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span className="max-w-full truncate px-0.5">{item.shortLabel[language]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}

