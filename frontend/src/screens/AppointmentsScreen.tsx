import { useEffect, useState } from 'react';
import { Calendar, CheckCircle2, Hospital, MapPin, UserCheck } from 'lucide-react';
import { VoiceOrbButton } from '../components/VoiceOrbButton';
import { speakText } from '../modules/speech/voiceEngine';
import {
  bookAppointment,
  searchHospitals,
  type AppointmentRecord,
  type HospitalRecord,
} from '../services/api';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface AppointmentsScreenProps {
  language: SupportedLanguage;
  initialQuery?: string;
  voiceState: VoiceState;
  hasConsent: boolean;
  onRequestMic: (onTranscript: (text: string) => void) => void;
  onBookingConfirmed: (booking: AppointmentRecord) => void;
}

const SAMPLE_VOICE_PROMPTS = [
  'Chennai-la naalaikku doctor appointment irukka?',
  'General medicine appointment tomorrow',
  'Book 10:30 AM',
];

export function AppointmentsScreen({
  language,
  initialQuery = '',
  voiceState,
  hasConsent,
  onRequestMic,
  onBookingConfirmed,
}: AppointmentsScreenProps) {
  const copy = WELCOME_COPY[language];
  const [query, setQuery] = useState(initialQuery);
  const [hospitals, setHospitals] = useState<HospitalRecord[]>([]);
  const [assistantMessage, setAssistantMessage] = useState('');
  const [selectedHospitalId, setSelectedHospitalId] = useState('cgh-chennai');
  const [selectedSlot, setSelectedSlot] = useState('10:30 AM');
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const runSearch = async (searchText: string, speakReply = false) => {
    setLoading(true);
    setErrorMessage('');
    try {
      const result = await searchHospitals(searchText, language);
      setHospitals(result.hospitals);
      setAssistantMessage(result.assistantMessage);
      if (result.hospitals.length > 0) {
        setSelectedHospitalId(result.hospitals[0].id);
        const firstSlot = result.hospitals[0].doctors[0]?.availableSlots[0];
        if (firstSlot) {
          setSelectedSlot(firstSlot);
        }
      }
      if (speakReply) {
        speakText(result.assistantMessage, language);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Unable to reach hospital search API.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    runSearch(initialQuery, false);
  }, [initialQuery, language]);

  const selectedHospital =
    hospitals.find((item) => item.id === selectedHospitalId) || hospitals[0] || null;
  const selectedDoctor = selectedHospital?.doctors[0] || null;

  const handleConfirmBooking = async (slotOverride?: string) => {
    if (!selectedHospital || !selectedDoctor) return;
    const slotToBook = slotOverride || selectedSlot;
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await bookAppointment({
        hospitalId: selectedHospital.id,
        doctorId: selectedDoctor.id,
        slot: slotToBook,
        dateLabel: 'Tomorrow',
        language,
        consentGiven: hasConsent || true,
      });
      setConfirmedBooking(response.booking);
      setAssistantMessage(response.confirmationMessage);
      onBookingConfirmed(response.booking);
      speakText(response.confirmationMessage, language);
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : 'Unable to confirm booking.');
    } finally {
      setLoading(false);
    }
  };

  const handleVoiceOrTextQuery = async (spokenText: string) => {
    setQuery(spokenText);
    const lower = spokenText.toLowerCase();

    // Support voice-based slot selection and confirmation
    const slotMatch = spokenText.match(/\b(0?\d{1,2}:\d{2}\s?(?:am|pm))\b/i);
    if (slotMatch && (lower.includes('book') || lower.includes('confirm') || lower.includes('பதிவு'))) {
      const normalizedSlot = slotMatch[1].toUpperCase().replace(/^(\d):/, '0$1:');
      setSelectedSlot(normalizedSlot);
      await handleConfirmBooking(normalizedSlot);
      return;
    }

    await runSearch(spokenText, true);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Hospital & Appointment Booking
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              Speak or type to search doctors and confirm an appointment slot.
            </p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Prototype Sample Data
          </span>
        </div>

        <VoiceOrbButton
          compact
          voiceState={voiceState}
          statusLabel={voiceState === 'listening' ? copy.micListening : copy.micIdle}
          textPlaceholder="Ask e.g. 'Chennai-la naalaikku doctor appointment irukka?'"
          sendLabel={copy.sendButton}
          transcript={query}
          onMicClick={() => onRequestMic(handleVoiceOrTextQuery)}
          onTextSubmit={handleVoiceOrTextQuery}
        />

        <div className="mt-3 flex flex-wrap justify-center gap-2">
          {SAMPLE_VOICE_PROMPTS.map((sample) => (
            <button
              key={sample}
              type="button"
              onClick={() => handleVoiceOrTextQuery(sample)}
              className="rounded-full border border-teal-200 bg-white/80 px-3 py-1 text-xs font-medium text-teal-800 hover:bg-teal-50"
            >
              “{sample}”
            </button>
          ))}
        </div>

        {assistantMessage && (
          <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50/80 px-4 py-3 text-sm font-medium text-teal-950">
            {assistantMessage}
          </div>
        )}

        {errorMessage && (
          <div className="mt-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
            {errorMessage}
          </div>
        )}
      </div>

      {confirmedBooking && (
        <div className="glass-card rounded-3xl border-emerald-300 bg-emerald-50/80 p-5">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-emerald-600" aria-hidden="true" />
            <div className="space-y-1">
              <p className="text-base font-bold text-emerald-950">
                Appointment Confirmed ({confirmedBooking.bookingReference})
              </p>
              <p className="text-sm text-emerald-900">
                {confirmedBooking.doctorName} ({confirmedBooking.specialty}) ·{' '}
                {confirmedBooking.hospitalName}
              </p>
              <p className="text-xs font-semibold text-emerald-800">
                {confirmedBooking.dateLabel} at {confirmedBooking.slot} · Sample Prototype Booking
              </p>
            </div>
          </div>
        </div>
      )}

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
              className={`glass-card flex flex-col justify-between rounded-2xl p-4 text-left transition ${
                isSelected ? 'ring-2 ring-teal-500' : 'hover:border-teal-300'
              }`}
            >
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <Hospital className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    Available
                  </span>
                </div>
                <p className="font-bold text-slate-900">{hospital.name}</p>
                <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{hospital.area}</span>
                </p>
              </div>
              {doc && (
                <p className="mt-3 text-xs font-medium text-teal-800">
                  {doc.name} · {doc.specialty}
                </p>
              )}
            </button>
          );
        })}
      </div>

      {selectedHospital && selectedDoctor && (
        <div className="glass-panel rounded-3xl p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
                <UserCheck className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <p className="font-bold text-slate-900">{selectedHospital.name}</p>
                <p className="text-sm text-slate-600">
                  {selectedDoctor.specialty} – {selectedDoctor.name}
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-xs font-medium text-slate-600">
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

