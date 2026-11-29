import { CalendarCheck, CheckCircle2, HeartPulse, Sparkles } from 'lucide-react';
import { VoiceOrbButton } from '../components/VoiceOrbButton';
import type { AppointmentRecord } from '../services/api';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface HomeScreenProps {
  language: SupportedLanguage;
  voiceState: VoiceState;
  transcript: string;
  assistantReply: string;
  isConversationActive: boolean;
  bookings: AppointmentRecord[];
  bookingsLoading: boolean;
  bookingsError: string;
  onMicClick: () => void;
  onPauseVoice: () => void;
  onStopVoice: () => void;
  onRestartVoice: () => void;
  onTextSubmit: (text: string) => void;
  onViewBookings: () => void;
}

export function HomeScreen({
  language,
  voiceState,
  transcript,
  assistantReply,
  isConversationActive,
  bookings,
  bookingsLoading,
  bookingsError,
  onMicClick,
  onPauseVoice,
  onStopVoice,
  onRestartVoice,
  onTextSubmit,
  onViewBookings,
}: HomeScreenProps) {
  const copy = WELCOME_COPY[language];
  const latestBooking = bookings[0] || null;

  const statusLabelMap: Record<VoiceState, string> = {
    idle: copy.micIdle,
    listening: copy.micListening,
    processing: copy.micProcessing,
    responding: copy.micResponding,
    confirming: copy.micIdle,
    error: copy.micError,
  };

  return (
    <div className="animate-page-in relative flex flex-col justify-between gap-3 lg:h-full">
      {/* Seamless Curved Background Waves */}
      <div className="pointer-events-none fixed inset-0 -z-0 overflow-hidden lg:left-72" aria-hidden="true">
        <div className="absolute -right-20 -top-20 h-80 w-80 rounded-full bg-cyan-200/35 blur-3xl" />
        <div className="absolute -bottom-24 -left-16 h-96 w-96 rounded-full bg-indigo-200/30 blur-3xl" />
        <svg
          viewBox="0 0 1200 420"
          preserveAspectRatio="none"
          className="absolute inset-x-0 top-1/3 h-64 w-full opacity-75"
        >
          <defs>
            <linearGradient id="dashWave1" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="#d9f9f3" stopOpacity="0.4" />
              <stop offset="50%" stopColor="#cff4fc" stopOpacity="0.85" />
              <stop offset="100%" stopColor="#e9e7ff" stopOpacity="0.7" />
            </linearGradient>
          </defs>
          <path
            d="M0 160 C280 260, 560 40, 920 120 C1060 150, 1140 120, 1200 95 V420 H0 Z"
            fill="url(#dashWave1)"
          />
        </svg>
      </div>

      {/* Seamless Hero: Greeting + Blended Doctor-Patient Visual */}
      <section className="relative z-10 grid grid-cols-1 items-center gap-3 pt-1 lg:grid-cols-12 lg:gap-6">
        <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
          <span className="mb-2.5 inline-flex items-center gap-2 rounded-full border border-white/95 bg-white/85 px-3.5 py-1 text-xs font-bold text-teal-800 shadow-xs backdrop-blur-md">
            <HeartPulse className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
            <span>Voice-First Healthcare Companion</span>
          </span>

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:text-[2.15rem] lg:leading-[1.18]">
            {copy.greeting}
          </h1>
          <p className="mt-1 text-xs font-medium text-slate-600 sm:text-sm">{copy.subtitle}</p>

          {assistantReply && (
            <div className="glass-card mt-3 flex max-h-20 w-full max-w-xl items-start gap-2.5 overflow-y-auto rounded-full px-4 py-2 text-left">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
              <p className="text-xs font-medium text-slate-800 sm:text-sm">{assistantReply}</p>
            </div>
          )}
        </div>

        {/* Blended Indian Female Doctor & Elderly Female Patient */}
        <div className="relative flex items-center justify-center lg:col-span-5">
          {/* Subtle Glowing Heartbeat Accent */}
          <svg
            viewBox="0 0 80 72"
            className="pointer-events-none absolute -left-2 bottom-4 z-10 hidden h-14 w-16 text-white/85 drop-shadow-sm lg:block"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M40 64 C40 64 10 46 10 24 C10 13 19 6 28 6 C34 6 38 10 40 14 C42 10 46 6 52 6 C61 6 70 13 70 24 C70 46 40 64 40 64 Z"
              stroke="currentColor"
              strokeWidth="2.5"
              fill="rgba(255,255,255,0.22)"
            />
            <path
              d="M18 30 H28 L33 21 L39 39 L44 26 L48 30 H60"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>

          <div
            className="relative w-full max-w-xs sm:max-w-sm lg:max-w-md"
            style={{
              WebkitMaskImage:
                'radial-gradient(ellipse 84% 82% at 54% 48%, #000 52%, transparent 98%)',
              maskImage:
                'radial-gradient(ellipse 84% 82% at 54% 48%, #000 52%, transparent 98%)',
            }}
          >
            <img
              src="/images/hero-doctor-patient.jpg"
              alt="Indian female doctor speaking warmly with an elderly female patient"
              className="h-40 w-full object-cover object-top sm:h-48 lg:h-52"
            />
          </div>
        </div>
      </section>

      {/* Central Prominent Voice Interface */}
      <section className="relative z-10 flex flex-col items-center gap-2.5 py-1">
        <VoiceOrbButton
          voiceState={voiceState}
          statusLabel={statusLabelMap[voiceState]}
          textPlaceholder={copy.textFallbackPlaceholder}
          sendLabel={copy.sendButton}
          pauseLabel={copy.pauseButton}
          stopLabel={copy.stopButton}
          restartLabel={copy.restartButton}
          transcript={transcript}
          isConversationActive={isConversationActive}
          onMicClick={onMicClick}
          onPause={onPauseVoice}
          onStop={onStopVoice}
          onRestart={onRestartVoice}
          onTextSubmit={onTextSubmit}
        />

        <p className="text-center text-[11px] font-medium text-slate-500">
          {copy.privacyNotice}
        </p>
      </section>

      {/* Compact Upcoming Appointment Card (shown only after a real booking exists in API) */}
      <div className="relative z-10">
        {bookingsLoading && (
          <div className="glass-card rounded-2xl px-4 py-2 text-center text-xs font-medium text-slate-600">
            Checking upcoming appointments...
          </div>
        )}

        {!bookingsLoading && bookingsError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50/90 px-4 py-2 text-center text-xs font-medium text-rose-800">
            {bookingsError}
          </div>
        )}

        {!bookingsLoading && latestBooking && (
          <button
            type="button"
            onClick={onViewBookings}
            className="glass-card flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-left transition hover:border-teal-300"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                <CalendarCheck className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-900">
                    {copy.upcomingAppointmentLabel} · {latestBooking.doctorName}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                    <span>{latestBooking.status}</span>
                  </span>
                </div>
                <p className="text-xs text-slate-600">
                  {latestBooking.hospitalName} · {latestBooking.dateLabel} at {latestBooking.slot} ·{' '}
                  Ref: {latestBooking.bookingReference}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {bookings.length > 1 && (
                <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-bold text-teal-800">
                  +{bookings.length - 1} more
                </span>
              )}
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                {copy.prototypeSampleBadge}
              </span>
            </div>
          </button>
        )}
      </div>
    </div>
  );
}
