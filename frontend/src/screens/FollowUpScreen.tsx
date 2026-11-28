import { useState } from 'react';
import { Bell, CalendarCheck, Hospital, Mic, UserCheck, Volume2 } from 'lucide-react';
import { speakText } from '../modules/speech/voiceEngine';
import type { AppointmentRecord } from '../services/api';
import type { SupportedLanguage } from '../types/language';

interface FollowUpScreenProps {
  language: SupportedLanguage;
  latestBooking: AppointmentRecord | null;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
}

export function FollowUpScreen({
  language,
  latestBooking,
  onRequestVoice,
}: FollowUpScreenProps) {
  const [remindDayBefore, setRemindDayBefore] = useState(true);
  const [remindMorningOf, setRemindMorningOf] = useState(true);
  const [voiceReply, setVoiceReply] = useState('');

  const doctorName = latestBooking?.doctorName || 'Dr. R. Suresh';
  const specialty = latestBooking?.specialty || 'General Medicine';
  const hospitalName = latestBooking?.hospitalName || 'Chennai General Hospital';
  const dateLabel = latestBooking?.dateLabel || 'Jan 31, 2025 (Fri)';
  const slot = latestBooking?.slot || '10:30 AM';

  const answerFollowUpQuery = () => {
    const replyByLang: Record<SupportedLanguage, string> = {
      en: `Your next appointment is on ${dateLabel} at ${slot} with ${doctorName} (${hospitalName}).`,
      ta: `உங்கள் அடுத்த appointment ${dateLabel} அன்று ${slot} மணிக்கு ${doctorName} (${hospitalName}) உடன் உள்ளது.`,
      hi: `आपका अगला अपॉइंटमेंट ${dateLabel} को ${slot} बजे ${doctorName} (${hospitalName}) के साथ है।`,
    };
    const reply = replyByLang[language];
    setVoiceReply(reply);
    speakText(reply, language);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">Follow-Up Appointments</h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              Track your upcoming visit and manage reminder alerts.
            </p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            Confirmed {latestBooking ? `(${latestBooking.bookingReference})` : '(Sample)'}
          </span>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
                <UserCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="text-base font-bold text-slate-900">{doctorName}</p>
                <p className="text-xs font-medium text-slate-600">{specialty}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-teal-700">
                  <Hospital className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{hospitalName}</span>
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-teal-50 px-4 py-2.5 text-right">
              <p className="flex items-center justify-end gap-1.5 text-xs font-semibold text-teal-800">
                <CalendarCheck className="h-4 w-4" aria-hidden="true" />
                <span>{dateLabel}</span>
              </p>
              <p className="text-base font-bold text-slate-900">{slot}</p>
            </div>
          </div>
        </div>
      </div>

      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Bell className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <span>Reminder Preferences</span>
        </div>
        <div className="space-y-2.5">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={remindDayBefore}
              onChange={(e) => setRemindDayBefore(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Remind me 1 day before</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white/80 px-4 py-3 text-sm font-medium text-slate-800">
            <input
              type="checkbox"
              checked={remindMorningOf}
              onChange={(e) => setRemindMorningOf(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <span>Remind me on the day (Morning)</span>
          </label>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onRequestVoice(language, answerFollowUpQuery)}
            className="inline-flex items-center gap-2 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:bg-teal-700"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Ask Follow-Up by Voice</span>
          </button>
          <button
            type="button"
            onClick={answerFollowUpQuery}
            className="rounded-2xl border border-teal-200 bg-white px-4 py-3 text-xs font-semibold text-teal-800 hover:bg-teal-50"
          >
            “Enoda next appointment eppo?”
          </button>
        </div>

        {voiceReply && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/80 p-3.5 text-sm font-medium text-teal-950">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span>{voiceReply}</span>
          </div>
        )}
      </div>
    </div>
  );
}

