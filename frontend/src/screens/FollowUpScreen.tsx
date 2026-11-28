import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CalendarCheck, Hospital, Mic, Volume2 } from 'lucide-react';
import { isAffirmativeResponse } from '../modules/speech/voiceEngine';
import type { AppointmentRecord } from '../services/api';
import { SCREEN_COPY, type SupportedLanguage } from '../types/language';

interface FollowUpScreenProps {
  language: SupportedLanguage;
  latestBooking: AppointmentRecord | null;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

export function FollowUpScreen({
  language,
  latestBooking,
  onRequestVoice,
  onSpeakAndListen,
}: FollowUpScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const [remindDayBefore, setRemindDayBefore] = useState(true);
  const [remindMorningOf, setRemindMorningOf] = useState(true);
  const [voiceReply, setVoiceReply] = useState('');
  const hasGuidedRef = useRef(false);

  const doctorName = latestBooking?.doctorName || 'Dr. R. Suresh';
  const specialty = latestBooking?.specialty || 'General Medicine';
  const hospitalName = latestBooking?.hospitalName || 'Chennai General Hospital';
  const dateLabel = latestBooking?.dateLabel || 'Jan 31, 2025 (Fri)';
  const slot = latestBooking?.slot || '10:30 AM';

  const handleFollowUpVoiceResponse = useCallback(
    (spokenText: string) => {
      if (isAffirmativeResponse(spokenText)) {
        setRemindDayBefore(true);
        setRemindMorningOf(true);
        const enabledByLang: Record<SupportedLanguage, string> = {
          en: 'Follow-up reminders are enabled for 1 day before and the morning of your visit.',
          ta: 'உங்கள் தொடர் சிகிச்சை நினைவூட்டல்கள் 1 நாள் முன்பும் அன்றைய காலையும் இயக்கப்பட்டுள்ளன.',
          hi: 'आपके फॉलो-अप रिमाइंडर 1 दिन पहले और अपॉइंटमेंट की सुबह के लिए चालू कर दिए गए हैं।',
        };
        const msg = enabledByLang[language];
        setVoiceReply(msg);
        onSpeakAndListen(msg, language, handleFollowUpVoiceResponse);
        return;
      }

      const replyByLang: Record<SupportedLanguage, string> = {
        en: `Your next appointment is on ${dateLabel} at ${slot} with ${doctorName} (${hospitalName}).`,
        ta: `உங்கள் அடுத்த appointment ${dateLabel} அன்று ${slot} மணிக்கு ${doctorName} (${hospitalName}) உடன் உள்ளது.`,
        hi: `आपका अगला अपॉइंटमेंट ${dateLabel} को ${slot} बजे ${doctorName} (${hospitalName}) के साथ है।`,
      };
      const reply = replyByLang[language];
      setVoiceReply(reply);
      onSpeakAndListen(reply, language, handleFollowUpVoiceResponse);
    },
    [dateLabel, doctorName, hospitalName, language, onSpeakAndListen, slot]
  );

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    const introByLang: Record<SupportedLanguage, string> = {
      en: `Your upcoming appointment is with ${doctorName} at ${hospitalName} on ${dateLabel} at ${slot}. Would you like reminders enabled?`,
      ta: `உங்கள் அடுத்த appointment ${doctorName} (${hospitalName}) உடன் ${dateLabel}, ${slot} மணிக்கு உள்ளது. நினைவூட்டல்களை இயக்கலாமா?`,
      hi: `आपका अगला अपॉइंटमेंट ${doctorName} (${hospitalName}) के साथ ${dateLabel} को ${slot} बजे है। क्या आप रिमाइंडर चालू करना चाहते हैं?`,
    };
    const msg = introByLang[language];
    setVoiceReply(msg);
    onSpeakAndListen(msg, language, handleFollowUpVoiceResponse);
  }, [dateLabel, doctorName, handleFollowUpVoiceResponse, hospitalName, language, onSpeakAndListen, slot]);

  return (
    <div className="animate-page-in space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.followupsTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.followupsSub}</p>
          </div>
          <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
            Confirmed {latestBooking ? `(${latestBooking.bookingReference})` : '(Sample)'}
          </span>
        </div>

        <div className="glass-card rounded-2xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <img
                src="/images/doctor-avatar.jpg"
                alt={doctorName}
                className="h-14 w-14 rounded-2xl border border-teal-200 object-cover"
              />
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
            onClick={() => onRequestVoice(language, handleFollowUpVoiceResponse)}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Ask Follow-Up by Voice</span>
          </button>
          <button
            type="button"
            onClick={() => handleFollowUpVoiceResponse('Enoda next appointment eppo?')}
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
