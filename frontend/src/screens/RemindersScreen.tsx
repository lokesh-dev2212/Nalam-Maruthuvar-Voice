import { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Mic, Pill, ShieldAlert, SkipForward, Volume2 } from 'lucide-react';
import { SAMPLE_PRESCRIPTION_MEDICINES } from '../data/prototypeClinicalData';
import { SCREEN_COPY, type SupportedLanguage } from '../types/language';

interface RemindersScreenProps {
  language: SupportedLanguage;
  isVerified: boolean;
  onGoToPrescription: () => void;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

type MedStatus = 'pending' | 'taken' | 'skipped';

export function RemindersScreen({
  language,
  isVerified,
  onGoToPrescription,
  onRequestVoice,
  onSpeakAndListen,
}: RemindersScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const [statuses, setStatuses] = useState<Record<string, MedStatus>>({
    'paracetamol-500': 'taken',
    'amoxicillin-500': 'pending',
    'pantoprazole-40': 'pending',
  });
  const [voiceAnswer, setVoiceAnswer] = useState('');
  const hasGuidedRef = useRef(false);

  const handleStatusChange = (id: string, status: MedStatus) => {
    setStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const answerMedicationQuery = useCallback(
    (_queryText?: string) => {
      const nextMed =
        SAMPLE_PRESCRIPTION_MEDICINES.find((med) => statuses[med.id] === 'pending') ||
        SAMPLE_PRESCRIPTION_MEDICINES[0];

      const replyByLang: Record<SupportedLanguage, string> = {
        en: `From the ${isVerified ? 'verified' : 'demo'} schedule, next due (${nextMed.timing}): Take ${nextMed.name}, ${nextMed.dosage}, ${nextMed.mealInstruction.toLowerCase()}.`,
        ta: `${isVerified ? 'உறுதிப்படுத்தப்பட்ட' : 'மாதிரி'} அட்டவணைப்படி (${nextMed.timing}): ${nextMed.name}, ${nextMed.dosage}, ${nextMed.mealInstruction === 'After food' ? 'உணவுக்குப் பிறகு' : 'உணவுக்கு முன்'} எடுக்கவும்.`,
        hi: `${isVerified ? 'सत्यापित' : 'डेमो'} शेड्यूल के अनुसार (${nextMed.timing}): ${nextMed.name}, ${nextMed.dosage}, ${nextMed.mealInstruction === 'After food' ? 'खाने के बाद' : 'खाने से पहले'} लें।`,
      };

      const reply = replyByLang[language];
      setVoiceAnswer(reply);
      onSpeakAndListen(reply, language, answerMedicationQuery);
    },
    [isVerified, language, onSpeakAndListen, statuses]
  );

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    const introByLang: Record<SupportedLanguage, string> = {
      en: 'What medication information do you need? You can ask which tablet to take now.',
      ta: 'உங்களுக்கு எந்த மருந்து தகவல் வேண்டும்? இப்போது எந்த மாத்திரை போட வேண்டும் என்று கேட்கலாம்.',
      hi: 'आपको दवा के बारे में क्या जानकारी चाहिए? आप पूछ सकते हैं कि अभी कौन सी गोली लेनी है।',
    };

    onSpeakAndListen(introByLang[language], language, answerMedicationQuery);
  }, [answerMedicationQuery, language, onSpeakAndListen]);

  return (
    <div className="animate-page-in space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.remindersTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.remindersSub}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isVerified
                ? 'bg-emerald-100 text-emerald-800'
                : 'border border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {isVerified ? 'Schedule Verified' : 'Demo Schedule · Awaiting Verification'}
          </span>
        </div>

        {!isVerified && (
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
            <div className="flex items-center gap-2.5 text-sm text-amber-950">
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>Please verify the prescription before activating medication reminders.</span>
            </div>
            <button
              type="button"
              onClick={onGoToPrescription}
              className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              Verify in Prescription Scan
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => onRequestVoice(language, answerMedicationQuery)}
            className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
          >
            <Mic className="h-4 w-4" aria-hidden="true" />
            <span>Ask by Voice</span>
          </button>
          <button
            type="button"
            onClick={() => answerMedicationQuery('Ippo naan enna tablet podanum?')}
            className="rounded-2xl border border-teal-200 bg-white px-4 py-3 text-xs font-semibold text-teal-800 hover:bg-teal-50"
          >
            “Ippo naan enna tablet podanum?”
          </button>
        </div>

        {voiceAnswer && (
          <div className="mt-4 flex items-start gap-2.5 rounded-2xl border border-teal-200 bg-teal-50/80 p-3.5 text-sm font-medium text-teal-950">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span>{voiceAnswer}</span>
          </div>
        )}
      </div>

      <div className="space-y-3">
        {SAMPLE_PRESCRIPTION_MEDICINES.map((med, idx) => {
          const status = statuses[med.id] || 'pending';
          return (
            <div key={med.id} className="glass-card rounded-2xl p-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div
                    className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                      idx === 1 ? 'bg-rose-50 text-rose-600' : 'bg-teal-50 text-teal-700'
                    }`}
                  >
                    <Pill className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-bold text-slate-900">{med.name}</p>
                    <p className="text-xs font-medium text-slate-600">
                      {med.dosage} · {med.timing}
                    </p>
                    <span className="mt-1 inline-block rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-900">
                      {med.mealInstruction}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStatusChange(med.id, 'taken')}
                    className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      status === 'taken'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Taken</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStatusChange(med.id, 'skipped')}
                    className={`inline-flex items-center gap-1 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                      status === 'skipped'
                        ? 'bg-slate-700 text-white'
                        : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Skip</span>
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
