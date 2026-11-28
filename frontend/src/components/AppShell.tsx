import type { ReactNode } from 'react';
import {
  CalendarCheck,
  FileScan,
  Globe,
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
  const isHome = activeScreen === 'home';

  return (
    <div
      className={`flex min-h-screen w-full flex-col bg-gradient-to-br from-[#e8fcf7] via-[#e1f3fc] to-[#efeaff] lg:flex-row ${
        isHome ? 'lg:h-dvh lg:overflow-hidden' : ''
      }`}
    >
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-72 lg:shrink-0 lg:flex-col lg:justify-between lg:border-r lg:border-white/80 lg:bg-white/65 lg:p-5 lg:backdrop-blur-2xl">
        <div>
          <div className="mb-6 flex items-center gap-3 px-1">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md">
              <HeartPulse className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-base font-extrabold leading-tight text-slate-900">
                {copy.brandName}
              </p>
              <p className="text-xs font-medium text-teal-700">Voice Healthcare</p>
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
                      ? 'bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-500 text-white shadow-[0_10px_24px_-8px_rgba(20,184,166,0.55)]'
                      : 'text-slate-700 hover:bg-white/80'
                  }`}
                >
                  <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{item.label[language]}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Sidebar 3D Hospital Illustration & Status */}
        <div className="space-y-3 pt-4">
          <div className="relative overflow-hidden rounded-3xl border border-white/85 bg-gradient-to-b from-[#eefbf9] via-[#e2f5fb] to-[#cff0f4] p-2.5 shadow-[0_14px_30px_-14px_rgba(13,148,136,0.28)]">
            <svg
              viewBox="0 0 240 130"
              className="h-28 w-full drop-shadow-sm"
              role="img"
              aria-label="3D hospital care illustration"
            >
              <defs>
                <linearGradient id="hospGround" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.65" />
                  <stop offset="100%" stopColor="#67e8f9" stopOpacity="0.85" />
                </linearGradient>
                <linearGradient id="hospWall" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="100%" stopColor="#e0f2fe" />
                </linearGradient>
                <linearGradient id="hospBadge" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#14b8a6" />
                  <stop offset="100%" stopColor="#06b6d4" />
                </linearGradient>
              </defs>
              {/* Curved ground layers */}
              <path d="M0 105 Q60 88 125 100 T240 94 V130 H0 Z" fill="url(#hospGround)" />
              <ellipse cx="120" cy="108" rx="68" ry="8" fill="#0f766e" fillOpacity="0.14" />
              {/* Left & Right Wings */}
              <rect x="48" y="58" width="36" height="48" rx="5" fill="#f0fdfa" stroke="#bae6fd" strokeWidth="1.2" />
              <rect x="156" y="58" width="36" height="48" rx="5" fill="#f0fdfa" stroke="#bae6fd" strokeWidth="1.2" />
              {/* Windows on wings */}
              <rect x="56" y="68" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="69" y="68" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="56" y="84" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="69" y="84" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="163" y="68" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="176" y="68" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="163" y="84" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              <rect x="176" y="84" width="8" height="10" rx="2" fill="#38bdf8" fillOpacity="0.6" />
              {/* Main Central Building */}
              <rect x="80" y="40" width="80" height="68" rx="7" fill="url(#hospWall)" stroke="#ffffff" strokeWidth="2" />
              <rect x="76" y="36" width="88" height="8" rx="4" fill="#ccfbf1" stroke="#99f6e4" strokeWidth="1" />
              {/* Entrance & Canopy */}
              <rect x="108" y="82" width="24" height="26" rx="4" fill="#0d9488" fillOpacity="0.85" />
              <rect x="103" y="79" width="34" height="5" rx="2.5" fill="#5eead4" />
              {/* Upper Windows */}
              <rect x="92" y="54" width="12" height="14" rx="3" fill="#2dd4bf" fillOpacity="0.45" />
              <rect x="114" y="54" width="12" height="14" rx="3" fill="#2dd4bf" fillOpacity="0.45" />
              <rect x="136" y="54" width="12" height="14" rx="3" fill="#2dd4bf" fillOpacity="0.45" />
              {/* Glowing 3D Medical Cross Emblem */}
              <circle cx="120" cy="24" r="15" fill="url(#hospBadge)" stroke="#ffffff" strokeWidth="2.5" />
              <path d="M120 17 V31 M113 24 H127" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
              {/* Trees */}
              <rect x="30" y="88" width="4" height="16" rx="2" fill="#0f766e" fillOpacity="0.45" />
              <circle cx="32" cy="80" r="11" fill="#34d399" fillOpacity="0.85" />
              <circle cx="27" cy="84" r="7" fill="#10b981" fillOpacity="0.75" />
              <rect x="206" y="88" width="4" height="16" rx="2" fill="#0f766e" fillOpacity="0.45" />
              <circle cx="208" cy="80" r="11" fill="#34d399" fillOpacity="0.85" />
              <circle cx="213" cy="84" r="7" fill="#10b981" fillOpacity="0.75" />
            </svg>
            <div className="mt-1 flex justify-center">
              <BackendStatusBadge
                status={backendStatus}
                labels={{
                  checking: copy.apiChecking,
                  connected: copy.apiConnected,
                  offline: copy.apiUnavailable,
                }}
              />
            </div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div
        className={`flex min-w-0 flex-1 flex-col pb-24 lg:pb-4 ${
          isHome ? 'lg:h-dvh lg:overflow-hidden' : ''
        }`}
      >
        {/* Desktop Top Bar (Language selector only) */}
        <div className="hidden items-center justify-end gap-2.5 px-8 pt-3.5 lg:flex">
          <div className="glass-card flex items-center gap-2 rounded-full px-3.5 py-1.5">
            <Globe className="h-4 w-4 text-teal-600" aria-hidden="true" />
            <select
              aria-label="Select language"
              value={language}
              onChange={(e) => onSelectLanguage(e.target.value as SupportedLanguage)}
              className="bg-transparent text-xs font-bold text-slate-800 focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex items-center justify-between gap-2 border-b border-white/75 bg-white/75 px-4 py-3 backdrop-blur-xl lg:hidden">
          <div className="flex min-w-0 items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white">
              <HeartPulse className="h-5 w-5" aria-hidden="true" />
            </div>
            <span className="truncate text-sm font-extrabold text-slate-900">{copy.brandName}</span>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            {SUPPORTED_LANGUAGES.map((lang) => (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`rounded-lg px-2 py-1 text-xs font-semibold ${
                  lang.code === language
                    ? 'bg-gradient-to-r from-teal-500 to-indigo-500 text-white'
                    : 'bg-white/80 text-slate-700'
                }`}
              >
                {lang.nativeLabel}
              </button>
            ))}
          </div>
        </header>

        <main
          className={`mx-auto w-full max-w-5xl flex-1 px-4 py-4 sm:px-6 lg:px-8 ${
            isHome ? 'lg:flex lg:min-h-0 lg:flex-col lg:justify-between lg:py-2.5' : 'lg:py-4'
          }`}
        >
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-6 border-t border-white/85 bg-white/90 px-1 py-1.5 backdrop-blur-xl lg:hidden"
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
