import { useCallback, useEffect, useRef, useState } from 'react';
import { Calendar, CheckCircle2, Hospital, MapPin } from 'lucide-react';
import { VoiceOrbButton } from '../components/VoiceOrbButton';
import {
  isAffirmativeResponse,
  isNegativeResponse,
} from '../modules/speech/voiceEngine';
import {
  bookAppointment,
  searchHospitals,
  type AppointmentRecord,
  type HospitalRecord,
} from '../services/api';
import {
  SCREEN_COPY,
  WELCOME_COPY,
  type SupportedLanguage,
  type VoiceState,
} from '../types/language';

interface AppointmentsScreenProps {
  language: SupportedLanguage;
  initialQuery?: string;
  voiceState: VoiceState;
  isConversationActive: boolean;
  onRequestMic: (onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
  onPauseVoice: () => void;
  onStopVoice: () => void;
  onBookingConfirmed: (booking: AppointmentRecord) => void;
  onReturnHome: () => void;
}

const SAMPLE_VOICE_PROMPTS = [
  'Chennai-la naalaikku doctor appointment irukka?',
  'Apollo Hospitals Cardiology',
  'Book 10:30 AM',
];

export function AppointmentsScreen({
  language,
  initialQuery = '',
  voiceState,
  isConversationActive,
  onRequestMic,
  onSpeakAndListen,
  onPauseVoice,
  onStopVoice,
  onBookingConfirmed,
  onReturnHome,
}: AppointmentsScreenProps) {
  const copy = WELCOME_COPY[language];
  const screenCopy = SCREEN_COPY[language];
  const [query, setQuery] = useState(initialQuery);
  const [dateLabel, setDateLabel] = useState('Tomorrow');
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([]);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('cgh-chennai');
  const [selectedSlot, setSelectedSlot] = useState('10:30 AM');
  const [awaitingVoiceConfirm, setAwaitingVoiceConfirm] = useState(false);
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const hasGuidedInitialRef = useRef(false);

  const selectedHospital =
    hospitals.find((item) => item.id === selectedHospitalId) || hospitals[0] || null;
  const selectedDoctor = selectedHospital?.doctors[0] || null;

  const handleConfirmBooking = useCallback(
    async (hospitalOverride?: HospitalRecord, slotOverride?: string) => {
      const targetHospital = hospitalOverride || selectedHospital;
      const targetDoctor = targetHospital?.doctors[0];
      if (!targetHospital || !targetDoctor) return;

      const slotToBook = slotOverride || selectedSlot;
      setLoading(true);
      setErrorMessage('');
      setAwaitingVoiceConfirm(false);

      try {
        const response = await bookAppointment({
          hospitalId: targetHospital.id,
          doctorId: targetDoctor.id,
          slot: slotToBook,
          dateLabel,
          language,
          consentGiven: true,
        });
        setConfirmedBooking(response.booking);
        setAssistantMessage(response.confirmationMessage);
        onBookingConfirmed(response.booking);
        onSpeakAndListen(
          `${response.confirmationMessage} Say go home to return to the dashboard.`,
          language,
          (nextSpoken) => {
            const lower = nextSpoken.toLowerCase();
            if (lower.includes('home') || lower.includes('dashboard') || lower.includes('back')) {
              onReturnHome();
            }
          }
        );
      } catch (error) {
        setErrorMessage(error instanceof Error ? error.message : 'Unable to confirm booking.');
      } finally {
        setLoading(false);
      }
    },
    [
      dateLabel,
      language,
      onBookingConfirmed,
      onReturnHome,
      onSpeakAndListen,
      selectedHospital,
      selectedSlot,
    ]
  );

  const handleVoiceOrTextQuery = useCallback(
    async (spokenText: string) => {
      setQuery(spokenText);
      const lower = spokenText.toLowerCase();

      if (lower.includes('today') || lower.includes('இன்று') || lower.includes('आज')) {
        setDateLabel('Today');
      } else if (
        lower.includes('tomorrow') ||
        lower.includes('naalaikku') ||
        lower.includes('நாளை') ||
        lower.includes('कल')
      ) {
        setDateLabel('Tomorrow');
      }

      if (awaitingVoiceConfirm) {
        if (isNegativeResponse(spokenText)) {
          setAwaitingVoiceConfirm(false);
          const cancelMsgByLang: Record<SupportedLanguage, string> = {
            en: 'Okay, booking cancelled. Which hospital or time slot would you like instead?',
            ta: 'சரி, பதிவு நிறுத்தப்பட்டது. வேறு எந்த மருத்துவமனை அல்லது நேரம் வேண்டும்?',
            hi: 'ठीक है, बुकिंग रद्द कर दी गई। आप कौन सा अस्पताल या समय चुनना चाहेंगे?',
          };
          const msg = cancelMsgByLang[language];
          setAssistantMessage(msg);
          onSpeakAndListen(msg, language, handleVoiceOrTextQuery);
          return;
        }
        if (isAffirmativeResponse(spokenText)) {
          await handleConfirmBooking();
          return;
        }
        const clarifyConfirmByLang: Record<SupportedLanguage, string> = {
          en: 'Please say yes to confirm this appointment, or say no to choose another slot.',
          ta: 'இந்த பதிவை உறுதிப்படுத்த "சரி" என்று சொல்லுங்கள், அல்லது மாற்ற "வேண்டாம்" என்று சொல்லுங்கள்.',
          hi: 'कृपया इस अपॉइंटमेंट को कन्फर्म करने के लिए "हाँ" बोलें, या बदलने के लिए "नहीं" बोलें।',
        };
        const clarifyMsg = clarifyConfirmByLang[language];
        setAssistantMessage(clarifyMsg);
        onSpeakAndListen(clarifyMsg, language, handleVoiceOrTextQuery);
        return;
      }

      // Check if user named a specific slot
      const slotMatch = spokenText.match(/\b(0?\d{1,2}:\d{2}\s?(?:am|pm))\b/i);
      if (slotMatch) {
        const normalizedSlot = slotMatch[1].toUpperCase().replace(/^(\d):/, '0$1:');
        setSelectedSlot(normalizedSlot);
        if (selectedHospital && selectedDoctor) {
          setAwaitingVoiceConfirm(true);
          const confirmPromptByLang: Record<SupportedLanguage, string> = {
            en: `Shall I confirm ${selectedDoctor.name} at ${selectedHospital.name} tomorrow at ${normalizedSlot}? Say yes to confirm.`,
            ta: `${selectedHospital.name}-ல் ${selectedDoctor.name} உடன் நாளை ${normalizedSlot} மணிக்கு பதிவு செய்யலாமா? "சரி" என்று சொல்லுங்கள்.`,
            hi: `क्या मैं कल ${normalizedSlot} बजे ${selectedHospital.name} में ${selectedDoctor.name} के साथ बुकिंग कन्फर्म करूँ? "हाँ" बोलें।`,
          };
          const prompt = confirmPromptByLang[language];
          setAssistantMessage(prompt);
          onSpeakAndListen(prompt, language, handleVoiceOrTextQuery);
          return;
        }
      }

      // Search prototype hospitals by city/department/doctor
      setLoading(true);
      setErrorMessage('');
      try {
        const result = await searchHospitals(spokenText, language);
        setHospitals(result.hospitals);
        const top = result.hospitals[0];
        if (top) {
          setSelectedHospitalId(top.id);
          const topDoc = top.doctors[0];
          const firstSlot = topDoc?.availableSlots[0] || '10:30 AM';
          setSelectedSlot(firstSlot);

          const guidedPromptByLang: Record<SupportedLanguage, string> = {
            en: `${result.assistantMessage} Top match: ${top.name} with ${topDoc?.name} (${topDoc?.specialty}). Available slots: ${topDoc?.availableSlots.join(', ')}. Which slot would you like?`,
            ta: `${result.assistantMessage} ${top.name}-ல் ${topDoc?.name} உள்ளார். நேரங்கள்: ${topDoc?.availableSlots.join(', ')}. எந்த நேரம் வேண்டும்?`,
            hi: `${result.assistantMessage} ${top.name} में ${topDoc?.name} उपलब्ध हैं। स्लॉट: ${topDoc?.availableSlots.join(', ')}। कौन सा समय चुनें?`,
          };
          const reply = guidedPromptByLang[language];
          setAssistantMessage(reply);
          onSpeakAndListen(reply, language, handleVoiceOrTextQuery);
        } else if (lower.trim()) {
          setAssistantMessage(result.assistantMessage);
          onSpeakAndListen(result.assistantMessage, language, handleVoiceOrTextQuery);
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Unable to reach hospital search API.'
        );
      } finally {
        setLoading(false);
      }
    },
      [
      awaitingVoiceConfirm,
      handleConfirmBooking,
      language,
      onReturnHome,
      onSpeakAndListen,
      selectedDoctor,
      selectedHospital,
    ]
  );

  useEffect(() => {
    let active = true;
    searchHospitals(initialQuery, language)
      .then((result) => {
        if (!active) return;
        setHospitals(result.hospitals);
        setAssistantMessage(result.assistantMessage);
        const first = result.hospitals[0];
        if (first) {
          setSelectedHospitalId(first.id);
          const firstSlot = first.doctors[0]?.availableSlots[0];
          if (firstSlot) setSelectedSlot(firstSlot);
        }

        if (!hasGuidedInitialRef.current) {
          hasGuidedInitialRef.current = true;
          const introPrompt: Record<SupportedLanguage, string> = {
            en: initialQuery
              ? `${result.assistantMessage} Which time slot would you like to book?`
              : 'Which city, hospital, or department are you looking for? We have sample hospitals in Chennai.',
            ta: initialQuery
              ? `${result.assistantMessage} எந்த நேரத்தில் appointment பதிவு செய்ய வேண்டும்?`
              : 'எந்த நகரம், மருத்துவமனை அல்லது பிரிவு வேண்டும்? சென்னையில் மாதிரி மருத்துவமனைகள் உள்ளன.',
            hi: initialQuery
              ? `${result.assistantMessage} आप किस समय का स्लॉट बुक करना चाहते हैं?`
              : 'आपको किस शहर, अस्पताल या विभाग में अपॉइंटमेंट चाहिए? चेन्नई के सैंपल अस्पताल उपलब्ध हैं।',
          };
          onSpeakAndListen(introPrompt[language], language, handleVoiceOrTextQuery);
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load hospitals.');
        }
      });

    return () => {
      active = false;
    };
  }, [initialQuery, language]);

  if (confirmedBooking) {
    return (
      <div className="animate-page-in mx-auto max-w-2xl space-y-5">
        <div className="glass-panel rounded-3xl p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{confirmedBooking.status}</span>
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              {screenCopy.prototypeBadge}
            </span>
          </div>

          <div className="mt-5 flex items-center gap-4">
            <img
              src="/images/doctor-avatar.jpg"
              alt={confirmedBooking.doctorName}
              className="h-16 w-16 rounded-2xl border border-teal-200 object-cover"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {confirmedBooking.doctorName}
              </h1>
              <p className="text-sm font-medium text-teal-800">
                {confirmedBooking.specialty} · {confirmedBooking.hospitalName}
              </p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Date</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{confirmedBooking.dateLabel}</p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Time Slot</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{confirmedBooking.slot}</p>
            </div>
            <div className="glass-card rounded-2xl p-3.5">
              <p className="text-[11px] font-semibold uppercase text-slate-500">Reference</p>
              <p className="mt-0.5 text-sm font-bold text-teal-800">
                {confirmedBooking.bookingReference}
              </p>
            </div>
          </div>

          {assistantMessage && (
            <div className="mt-5 rounded-2xl border border-teal-200 bg-teal-50/85 px-4 py-3 text-sm font-medium text-teal-950">
              {assistantMessage}
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onReturnHome}
              className="flex-1 rounded-2xl bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-500 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95"
            >
              Return to Dashboard
            </button>
            <button
              type="button"
              onClick={() => setConfirmedBooking(null)}
              className="flex-1 rounded-2xl border border-teal-200 bg-white/85 px-5 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-white"
            >
              Book Another Appointment
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="animate-page-in space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.appointmentsTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.appointmentsSub}</p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            {screenCopy.prototypeBadge}
          </span>
        </div>

        <VoiceOrbButton
          compact
          voiceState={voiceState}
          statusLabel={voiceState === 'listening' ? copy.micListening : copy.micIdle}
          textPlaceholder="Ask e.g. 'Chennai-la naalaikku doctor appointment irukka?'"
          sendLabel={copy.sendButton}
          transcript={query}
          isConversationActive={isConversationActive}
          onMicClick={() => onRequestMic(handleVoiceOrTextQuery)}
          onPause={onPauseVoice}
          onStop={onStopVoice}
          onTextSubmit={handleVoiceOrTextQuery}
        />

        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {SAMPLE_VOICE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => handleVoiceOrTextQuery(sample)}
              className="rounded-full border border-teal-200 bg-white/85 px-3 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50"
            >
              “{sample}”
            </button>
          ))}
        </div>

        {assistantMessage && (
          <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50/85 px-4 py-3 text-sm font-medium text-teal-950">
            {assistantMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {errorMessage}
          </div>
        )}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {hospitals.map((hospital) => {
          const doc = hospital.doctors[0];
          const isSelected = hospital.id === selectedHospitalId;
          return (
            <button
              key={hospital.id}
              type="button"
              onClick={() => {
                setSelectedHospitalId(hospital.id);
                if (doc?.availableSlots[0]) {
                  setSelectedSlot(doc.availableSlots[0]);
                }
              }}
              className={`glass-card overflow-hidden rounded-2xl text-left transition ${
                isSelected ? 'ring-2 ring-teal-500' : 'hover:border-teal-300'
              }`}
            >
              <div className="relative h-24 w-full overflow-hidden">
                <img
                  src="/images/hospital-sample.jpg"
                  alt={hospital.name}
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-2 top-2 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white backdrop-blur-sm">
                  Available
                </span>
              </div>
              <div className="p-3.5">
                <div className="flex items-center gap-1.5 text-teal-700">
                  <Hospital className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <p className="truncate font-bold text-slate-900">{hospital.name}</p>
                </div>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span className="truncate">{hospital.area}</span>
                </p>
                {doc && (
                  <p className="mt-2 text-xs font-semibold text-teal-800">
                    {doc.name} · {doc.specialty}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {selectedHospital && selectedDoctor && (
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <img
                src="/images/doctor-avatar.jpg"
                alt={selectedDoctor.name}
                className="h-12 w-12 rounded-2xl border border-teal-200 object-cover"
              />
              <div>
                <p className="font-bold text-slate-900">{selectedHospital.name}</p>
                <p className="text-sm text-slate-600">
                  {selectedDoctor.specialty} – {selectedDoctor.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-teal-800">
              <Calendar className="h-4 w-4 text-teal-600" aria-hidden="true" />
              <span>Tomorrow</span>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            {selectedDoctor.availableSlots.map((slot) => (
              <button
                key={slot}
                type="button"
                onClick={() => setSelectedSlot(slot)}
                className={`rounded-xl border px-4 py-2 text-sm font-semibold transition ${
                  selectedSlot === slot
                    ? 'border-teal-600 bg-teal-600 text-white'
                    : 'border-teal-200 bg-white text-slate-700 hover:bg-teal-50'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>

          <button
            type="button"
            disabled={loading}
            onClick={() => handleConfirmBooking()}
            className="mt-4 w-full rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-3.5 text-sm font-bold text-white shadow-md transition hover:opacity-95 disabled:opacity-60"
          >
            {loading ? 'Processing...' : `Book ${selectedSlot} Appointment`}
          </button>
        </div>
      )}
    </div>
  );
}
