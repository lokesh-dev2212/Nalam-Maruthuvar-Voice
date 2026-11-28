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
    <div className="animate-page-in flex flex-col justify-center gap-3 lg:h-full">
      <section className="glass-panel relative overflow-hidden rounded-[2rem] p-5 lg:p-6">
        <div
          className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-cyan-200/35 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-16 -left-16 h-64 w-64 rounded-full bg-indigo-200/30 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 grid grid-cols-1 items-center gap-4 lg:grid-cols-12">
          <div className="flex flex-col items-center text-center lg:col-span-7 lg:items-start lg:text-left">
            <span className="mb-2 inline-flex items-center gap-2 rounded-full border border-white/90 bg-white/85 px-3.5 py-1 text-xs font-bold text-teal-800 shadow-xs">
              <HeartPulse className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              <span>Voice-First Healthcare Companion</span>
            </span>

            <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl lg:leading-tight">
              {copy.greeting}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-600">{copy.subtitle}</p>

            {assistantReply && (
              <div className="glass-card mt-3 flex w-full items-start gap-2.5 rounded-full px-4 py-2 text-left">
                <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                <p className="text-xs font-medium text-slate-800 sm:text-sm">{assistantReply}</p>
              </div>
            )}
          </div>

          <div className="relative flex items-center justify-center lg:col-span-5">
            <div
              className="pointer-events-none absolute -inset-3 rounded-full bg-gradient-to-tr from-teal-200/45 via-cyan-100/35 to-indigo-200/40 blur-2xl"
              aria-hidden="true"
            />
            <div
              className="relative w-full max-w-sm overflow-hidden"
              style={{
                WebkitMaskImage:
                  'radial-gradient(ellipse 88% 86% at 52% 48%, #000 58%, transparent 100%)',
                maskImage:
                  'radial-gradient(ellipse 88% 86% at 52% 48%, #000 58%, transparent 100%)',
              }}
            >
              <img
                src="/images/hero-doctor-patient.jpg"
                alt="Indian female doctor speaking warmly with an elderly patient"
                className="h-44 w-full object-cover object-top lg:h-44"
              />
            </div>
          </div>
        </div>

        <div className="relative z-10 mt-3 flex flex-col items-center gap-3 border-t border-white/75 pt-3.5">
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
        </div>
      </section>

      {/* Compact Upcoming Appointment Card (shown only after a real booking exists in API) */}
      {bookingsLoading && (
        <div className="glass-card rounded-2xl px-4 py-2.5 text-center text-xs font-medium text-slate-600">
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
          className="glass-card flex w-full flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-left transition hover:border-teal-300"
        >
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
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
  );
}
