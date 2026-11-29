import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, CalendarCheck, CheckCircle2, Hospital, Volume2 } from 'lucide-react';
import { VoiceWaveIndicator } from '../components/VoiceWaveIndicator';
import { isAffirmativeResponse } from '../modules/speech/voiceEngine';
import type { AppointmentRecord } from '../services/api';
import { SCREEN_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface FollowUpScreenProps {
  language: SupportedLanguage;
  voiceState?: VoiceState;
  bookings: AppointmentRecord[];
  onGoToAppointments: () => void;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

const UI_COPY: Record<
  SupportedLanguage,
  {
    emptyTitle: string;
    emptyBody: string;
    bookNowBtn: string;
    reminderPrefs: string;
    remindDayBefore: string;
    remindMorningOf: string;
    askByVoice: string;
    samplePrompt: string;
    referenceLabel: string;
    confirmedLabel: string;
  }
> = {
  en: {
    emptyTitle: 'No confirmed appointments yet',
    emptyBody:
      'Book a hospital appointment first. Confirmed bookings will appear here automatically.',
    bookNowBtn: 'Book Appointment',
    reminderPrefs: 'Reminder Preferences',
    remindDayBefore: 'Remind me 1 day before',
    remindMorningOf: 'Remind me on the day (Morning)',
    askByVoice: 'Ask Follow-Up by Voice',
    samplePrompt: '“When is my next appointment?”',
    referenceLabel: 'Ref',
    confirmedLabel: 'Confirmed',
  },
  ta: {
    emptyTitle: 'உறுதிப்படுத்தப்பட்ட சந்திப்புகள் இல்லை',
    emptyBody:
      'முதலில் மருத்துவமனை நேரத்தைப் பதிவு செய்யவும். உறுதிப்படுத்தப்பட்ட பதிவுகள் இங்கே தானாகத் தோன்றும்.',
    bookNowBtn: 'மருத்துவமனை பதிவு செய்',
    reminderPrefs: 'நினைவூட்டல் விருப்பங்கள்',
    remindDayBefore: '1 நாள் முன்பு நினைவூட்டு',
    remindMorningOf: 'சந்திப்பு நாளன்று காலை நினைவூட்டு',
    askByVoice: 'குரலில் தொடர் சிகிச்சை கேளுங்கள்',
    samplePrompt: '“என்னுடைய அடுத்த சந்திப்பு எப்போது?”',
    referenceLabel: 'குறிப்பு',
    confirmedLabel: 'உறுதிப்படுத்தப்பட்டது',
  },
  hi: {
    emptyTitle: 'अभी कोई पुष्ट अपॉइंटमेंट नहीं है',
    emptyBody:
      'पहले अस्पताल अपॉइंटमेंट बुक करें। पुष्ट बुकिंग यहाँ स्वतः दिखाई देंगी।',
    bookNowBtn: 'अपॉइंटमेंट बुक करें',
    reminderPrefs: 'रिमाइंडर प्राथमिकताएँ',
    remindDayBefore: '1 दिन पहले याद दिलाएँ',
    remindMorningOf: 'उसी दिन सुबह याद दिलाएँ',
    askByVoice: 'आवाज़ से फॉलो-अप पूछें',
    samplePrompt: '“मेरा अगला अपॉइंटमेंट कब है?”',
    referenceLabel: 'रेफरेंस',
    confirmedLabel: 'पुष्ट',
  },
};

export function FollowUpScreen({
  language,
  voiceState = 'idle',
  bookings,
  onGoToAppointments,
  onRequestVoice,
  onSpeakAndListen,
}: FollowUpScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const ui = UI_COPY[language];
  const [remindDayBefore, setRemindDayBefore] = useState(true);
  const [remindMorningOf, setRemindMorningOf] = useState(true);
  const [voiceReply, setVoiceReply] = useState('');
  const hasGuidedRef = useRef(false);

  const latestBooking = bookings[0] || null;

  const handleFollowUpVoiceResponse = useCallback(
    (spokenText: string) => {
      if (!latestBooking) {
        const noBookingMsg: Record<SupportedLanguage, string> = {
          en: 'You do not have any confirmed appointments yet. Would you like to book one?',
          ta: 'உங்களுக்கு உறுதிப்படுத்தப்பட்ட மருத்துவ சந்திப்பு இன்னும் இல்லை. பதிவு செய்ய வேண்டுமா?',
          hi: 'आपका अभी कोई पुष्ट अपॉइंटमेंट नहीं है। क्या आप बुकिंग करना चाहेंगे?',
        };
        setVoiceReply(noBookingMsg[language]);
        onSpeakAndListen(noBookingMsg[language], language, (s) => {
          if (isAffirmativeResponse(s)) onGoToAppointments();
        });
        return;
      }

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
        en: `Your next appointment is on ${latestBooking.dateLabel} at ${latestBooking.slot} with ${latestBooking.doctorName} (${latestBooking.hospitalName}), reference ${latestBooking.bookingReference}.`,
        ta: `உங்கள் அடுத்த சந்திப்பு ${latestBooking.dateLabel} அன்று ${latestBooking.slot} மணிக்கு ${latestBooking.doctorName} (${latestBooking.hospitalName}) உடன் உள்ளது. குறிப்பு எண் ${latestBooking.bookingReference}.`,
        hi: `आपका अगला अपॉइंटमेंट ${latestBooking.dateLabel} को ${latestBooking.slot} बजे ${latestBooking.doctorName} (${latestBooking.hospitalName}) के साथ है। रेफरेंस नंबर ${latestBooking.bookingReference}।`,
      };
      const reply = replyByLang[language];
      setVoiceReply(reply);
      onSpeakAndListen(reply, language, handleFollowUpVoiceResponse);
    },
    [language, latestBooking, onGoToAppointments, onSpeakAndListen]
  );

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    if (!latestBooking) {
      const emptyIntro: Record<SupportedLanguage, string> = {
        en: 'No confirmed appointments found yet. Tap Book Appointment to schedule a visit.',
        ta: 'உறுதிப்படுத்தப்பட்ட சந்திப்புகள் இன்னும் இல்லை. பதிவு செய்ய பொத்தானை அழுத்தவும்.',
        hi: 'अभी कोई पुष्ट अपॉइंटमेंट नहीं मिला है। बुक करने के लिए बटन दबाएँ।',
      };
      setVoiceReply(emptyIntro[language]);
      onSpeakAndListen(emptyIntro[language], language, handleFollowUpVoiceResponse);
      return;
    }

    const introByLang: Record<SupportedLanguage, string> = {
      en: `Your confirmed appointment is with ${latestBooking.doctorName} at ${latestBooking.hospitalName} on ${latestBooking.dateLabel} at ${latestBooking.slot}. Would you like reminders enabled?`,
      ta: `உங்கள் உறுதிப்படுத்தப்பட்ட சந்திப்பு ${latestBooking.doctorName} (${latestBooking.hospitalName}) உடன் ${latestBooking.dateLabel}, ${latestBooking.slot} மணிக்கு உள்ளது. நினைவூட்டல்களை இயக்கலாமா?`,
      hi: `आपका पुष्ट अपॉइंटमेंट ${latestBooking.doctorName} (${latestBooking.hospitalName}) के साथ ${latestBooking.dateLabel} को ${latestBooking.slot} बजे है। क्या आप रिमाइंडर चालू करना चाहते हैं?`,
    };
    const msg = introByLang[language];
    setVoiceReply(msg);
    onSpeakAndListen(msg, language, handleFollowUpVoiceResponse);
  }, [handleFollowUpVoiceResponse, language, latestBooking, onSpeakAndListen]);

  return (
    <div className="animate-page-in space-y-3.5">
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.followupsTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.followupsSub}</p>
          </div>
          {latestBooking && (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>
                  {ui.confirmedLabel} ({latestBooking.bookingReference})
                </span>
              </span>
              <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
                {screenCopy.prototypeBadge}
              </span>
            </div>
          )}
        </div>

        {!latestBooking ? (
          <div className="glass-card flex flex-col items-center justify-center rounded-2xl px-5 py-7 text-center">
            <CalendarCheck className="mb-2.5 h-9 w-9 text-teal-600" aria-hidden="true" />
            <p className="text-base font-bold text-slate-900">{ui.emptyTitle}</p>
            <p className="mt-1 max-w-md text-xs text-slate-600 sm:text-sm">{ui.emptyBody}</p>
            <button
              type="button"
              onClick={onGoToAppointments}
              className="mt-4 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:opacity-95"
            >
              {ui.bookNowBtn}
            </button>
          </div>
        ) : (
          <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1">
            {bookings.map((booking) => (
              <div key={booking.bookingReference} className="glass-card rounded-2xl p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <img
                      src="/images/doctor-avatar.jpg"
                      alt={booking.doctorName}
                      className="h-12 w-12 rounded-2xl border border-teal-200 object-cover"
                    />
                    <div>
                      <p className="text-sm font-bold text-slate-900 sm:text-base">
                        {booking.doctorName}
                      </p>
                      <p className="text-xs font-medium text-slate-600">{booking.specialty}</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xs text-teal-700">
                        <Hospital className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span>{booking.hospitalName}</span>
                      </p>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-teal-50 px-3.5 py-2 text-right">
                    <p className="flex items-center justify-end gap-1.5 text-xs font-semibold text-teal-800">
                      <CalendarCheck className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{booking.dateLabel}</span>
                    </p>
                    <p className="text-sm font-bold text-slate-900 sm:text-base">{booking.slot}</p>
                    <p className="text-[11px] font-semibold text-teal-700">
                      {ui.referenceLabel}: {booking.bookingReference}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-2.5 flex items-center gap-2 text-sm font-bold text-slate-900">
          <Bell className="h-4 w-4 text-teal-600" aria-hidden="true" />
          <span>{ui.reminderPrefs}</span>
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-medium text-slate-800 sm:text-sm">
            <input
              type="checkbox"
              checked={remindDayBefore}
              onChange={(e) => setRemindDayBefore(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <span>{ui.remindDayBefore}</span>
          </label>
          <label className="flex cursor-pointer items-center gap-3 rounded-2xl bg-white/80 px-4 py-2.5 text-xs font-medium text-slate-800 sm:text-sm">
            <input
              type="checkbox"
              checked={remindMorningOf}
              onChange={(e) => setRemindMorningOf(e.target.checked)}
              className="h-4 w-4 accent-teal-600"
            />
            <span>{ui.remindMorningOf}</span>
          </label>
        </div>

        <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
          <VoiceWaveIndicator
            language={language}
            voiceState={voiceState}
            buttonLabel={ui.askByVoice}
            onMicClick={() => onRequestVoice(language, handleFollowUpVoiceResponse)}
          />
          <button
            type="button"
            onClick={() => handleFollowUpVoiceResponse('next appointment')}
            className="rounded-full border border-teal-200 bg-white/85 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
          >
            {ui.samplePrompt}
          </button>
        </div>

        {voiceReply && (
          <div className="mt-3 flex max-h-20 items-start gap-2.5 overflow-y-auto rounded-2xl border border-teal-200 bg-teal-50/80 p-3 text-xs font-medium text-teal-950 sm:text-sm">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span>{voiceReply}</span>
          </div>
        )}
      </div>
    </div>
  );
}
