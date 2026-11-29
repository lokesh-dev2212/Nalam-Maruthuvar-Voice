import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Check, FileScan, Pill, ShieldAlert, SkipForward, Sparkles, Volume2 } from 'lucide-react';
import { VoiceWaveIndicator } from '../components/VoiceWaveIndicator';
import { isAffirmativeResponse } from '../modules/speech/voiceEngine';
import type { PrescriptionMedicine } from '../services/api';
import { SCREEN_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface RemindersScreenProps {
  language: SupportedLanguage;
  voiceState?: VoiceState;
  isVerified: boolean;
  savedReminders?: PrescriptionMedicine[];
  onGoToPrescription: () => void;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

type MedStatus = 'pending' | 'taken' | 'skipped';
type SchedulePeriod = 'morning' | 'afternoon' | 'night';

function getCurrentLocalPeriod(): SchedulePeriod {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  return 'night';
}

function detectSchedulePeriods(timing: string, frequency?: string | null): SchedulePeriod[] {
  const combined = `${timing} ${frequency || ''}`.toLowerCase();
  const periods: SchedulePeriod[] = [];

  if (
    combined.includes('morning') ||
    combined.includes('breakfast') ||
    combined.includes('காலை') ||
    combined.includes('सुबह') ||
    /\b(6|7|8|9|10|11)(?::\d{2})?\s*am\b/i.test(combined) ||
    /twice daily|three times|thrice|bd\b|tds\b/i.test(combined)
  ) {
    periods.push('morning');
  }

  if (
    combined.includes('afternoon') ||
    combined.includes('noon') ||
    combined.includes('lunch') ||
    combined.includes('மதியம்') ||
    combined.includes('दोपहर') ||
    /\b(12|1|2|3|4)(?::\d{2})?\s*pm\b/i.test(combined) ||
    /three times|thrice|tds\b/i.test(combined)
  ) {
    periods.push('afternoon');
  }

  if (
    combined.includes('night') ||
    combined.includes('evening') ||
    combined.includes('dinner') ||
    combined.includes('bed') ||
    combined.includes('இரவு') ||
    combined.includes('மாலை') ||
    combined.includes('रात') ||
    /\b(5|6|7|8|9|10|11)(?::\d{2})?\s*pm\b/i.test(combined) ||
    /twice daily|three times|thrice|bd\b|tds\b/i.test(combined)
  ) {
    periods.push('night');
  }

  return periods.length > 0 ? periods : ['morning'];
}

function SchedulePeriodBadge({
  period,
  language,
}: {
  period: SchedulePeriod;
  language: SupportedLanguage;
}) {
  const labels: Record<SchedulePeriod, Record<SupportedLanguage, string>> = {
    morning: { en: 'Morning', ta: 'காலை', hi: 'सुबह' },
    afternoon: { en: 'Afternoon', ta: 'மதியம்', hi: 'दोपहर' },
    night: { en: 'Night', ta: 'இரவு', hi: 'रात' },
  };

  if (period === 'morning') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-200/80 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path d="M4 18h16" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 18a5 5 0 0 1 10 0" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
          <path
            d="M12 6v3M6.5 9.5l2 2M17.5 9.5l-2 2"
            stroke="#f59e0b"
            strokeWidth="1.8"
            strokeLinecap="round"
          />
        </svg>
        <span>{labels.morning[language]}</span>
      </span>
    );
  }
  if (period === 'afternoon') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-orange-200/80 bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" fill="#fb923c" stroke="#ea580c" strokeWidth="1.5" />
          <path
            d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8"
            stroke="#f97316"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
        <span>{labels.afternoon[language]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200/80 bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <path
          d="M15.5 4.5a7.5 7.5 0 1 0 4 13.8A6.5 6.5 0 0 1 15.5 4.5Z"
          fill="#818cf8"
          stroke="#4f46e5"
          strokeWidth="1.5"
        />
        <circle cx="17.5" cy="7.5" r="1" fill="#6366f1" />
      </svg>
      <span>{labels.night[language]}</span>
    </span>
  );
}

function localizeMeal(
  meal: PrescriptionMedicine['mealInstruction'],
  language: SupportedLanguage
): string {
  const map: Record<PrescriptionMedicine['mealInstruction'], Record<SupportedLanguage, string>> = {
    'Before food': { en: 'Before food', ta: 'உணவுக்கு முன்', hi: 'खाने से पहले' },
    'After food': { en: 'After food', ta: 'உணவுக்குப் பிறகு', hi: 'खाने के बाद' },
    'With food': { en: 'With food', ta: 'உணவுடன்', hi: 'भोजन के साथ' },
    Uncertain: {
      en: 'Meal timing unverified',
      ta: 'உணவு நேரம் உறுதிப்படுத்தப்படவில்லை',
      hi: 'भोजन का समय अनिश्चित',
    },
  };
  return map[meal][language];
}

const UI_COPY: Record<
  SupportedLanguage,
  {
    verifiedBadge: string;
    demoBadge: string;
    verifyBanner: string;
    verifyButton: string;
    askByVoice: string;
    samplePromptBtn: string;
    dueNowBadge: string;
    takenBadge: string;
    skippedBadge: string;
    emptyTitle: string;
    emptyBody: string;
    scanBtn: string;
  }
> = {
  en: {
    verifiedBadge: 'Schedule Verified',
    demoBadge: 'No Active Schedule',
    verifyBanner: 'Please verify the prescription before activating medication reminders.',
    verifyButton: 'Verify in Prescription Scan',
    askByVoice: 'Ask by Voice',
    samplePromptBtn: '“What medicine should I take now?”',
    dueNowBadge: 'Scheduled',
    takenBadge: 'Taken',
    skippedBadge: 'Skipped',
    emptyTitle: 'No Medication Reminders Yet',
    emptyBody:
      'Scan and verify your doctor’s prescription to activate personalized medication reminders.',
    scanBtn: 'Scan Prescription',
  },
  ta: {
    verifiedBadge: 'உறுதிப்படுத்தப்பட்ட அட்டவணை',
    demoBadge: 'செயலில் அட்டவணை இல்லை',
    verifyBanner: 'மருந்து நினைவூட்டல்களை இயக்கும் முன் மருந்து சீட்டைச் சரிபார்க்கவும்.',
    verifyButton: 'மருந்து சீட்டில் சரிபார்க்கவும்',
    askByVoice: 'குரலில் கேளுங்கள்',
    samplePromptBtn: '“இப்போது எந்த மாத்திரை எடுக்க வேண்டும்?”',
    dueNowBadge: 'பரிந்துரைக்கப்பட்டது',
    takenBadge: 'எடுத்தேன்',
    skippedBadge: 'தவிர்க்கப்பட்டது',
    emptyTitle: 'மருந்து நினைவூட்டல்கள் இன்னும் இல்லை',
    emptyBody:
      'உங்கள் மருந்து நினைவூட்டல்களை இயக்க மருந்து சீட்டை ஸ்கேன் செய்து சரிபார்க்கவும்.',
    scanBtn: 'மருந்து சீட்டை ஸ்கேன் செய்',
  },
  hi: {
    verifiedBadge: 'सत्यापित अनुसूची',
    demoBadge: 'कोई सक्रिय अनुसूची नहीं',
    verifyBanner: 'दवा रिमाइंडर सक्रिय करने से पहले कृपया पर्चे को सत्यापित करें।',
    verifyButton: 'पर्चा स्कैन में सत्यापित करें',
    askByVoice: 'आवाज़ से पूछें',
    samplePromptBtn: '“मुझे अभी कौन सी दवा लेनी है?”',
    dueNowBadge: 'निर्धारित',
    takenBadge: 'ली गई',
    skippedBadge: 'छोड़ी गई',
    emptyTitle: 'अभी कोई दवा रिमाइंडर नहीं है',
    emptyBody:
      'अपनी दवा रिमाइंडर सक्रिय करने के लिए डॉक्टर का पर्चा स्कैन और सत्यापित करें।',
    scanBtn: 'पर्चा स्कैन करें',
  },
};

export function RemindersScreen({
  language,
  voiceState = 'idle',
  isVerified,
  savedReminders = [],
  onGoToPrescription,
  onRequestVoice,
  onSpeakAndListen,
}: RemindersScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const ui = UI_COPY[language];
  const [statuses, setStatuses] = useState<Record<string, MedStatus>>({});
  const [voiceAnswer, setVoiceAnswer] = useState('');
  const [highlightedIds, setHighlightedIds] = useState<string[]>([]);
  const hasGuidedRef = useRef(false);
  const handleQueryRef = useRef<(query?: string) => void>(() => {});

  const activeMedicines = useMemo(() => {
    return savedReminders.map((med) => ({
      id: med.id,
      name: med.strength ? `${med.name} ${med.strength}` : med.name,
      dosage: med.dosage || 'As advised',
      timing: med.timing || 'As advised',
      frequency: med.frequency,
      duration: med.duration,
      mealInstruction: med.mealInstruction,
      periods: detectSchedulePeriods(med.timing, med.frequency),
    }));
  }, [savedReminders]);

  const handleStatusChange = (id: string, status: MedStatus) => {
    setStatuses((prev) => ({ ...prev, [id]: status }));
  };

  const answerMedicationQuery = useCallback(
    (queryText?: string) => {
      if (activeMedicines.length === 0) {
        const emptyVoiceMsg: Record<SupportedLanguage, string> = {
          en: 'You have no verified medication reminders yet. Please scan and verify a prescription first.',
          ta: 'உங்களுக்கு இன்னும் சரிபார்க்கப்பட்ட மருந்து நினைவூட்டல்கள் இல்லை. முதலில் மருந்து சீட்டை ஸ்கேன் செய்து சரிபார்க்கவும்.',
          hi: 'आपके पास अभी कोई सत्यापित दवा रिमाइंडर नहीं है। कृपया पहले पर्चा स्कैन और सत्यापित करें।',
        };
        setHighlightedIds([]);
        setVoiceAnswer(emptyVoiceMsg[language]);
        onSpeakAndListen(emptyVoiceMsg[language], language, (s) => {
          if (isAffirmativeResponse(s) || s.toLowerCase().includes('scan')) {
            onGoToPrescription();
          }
        });
        return;
      }

      const lower = (queryText || '').trim().toLowerCase();
      const currentPeriod = getCurrentLocalPeriod();

      const requestedPeriod: SchedulePeriod | null =
        lower.includes('morning') || lower.includes('காலை') || lower.includes('सुबह')
          ? 'morning'
          : lower.includes('afternoon') || lower.includes('மதியம்') || lower.includes('दोपहर')
            ? 'afternoon'
            : lower.includes('night') ||
                lower.includes('evening') ||
                lower.includes('இரவு') ||
                lower.includes('மாலை') ||
                lower.includes('रात')
              ? 'night'
              : null;

      const isStatusQuestion =
        lower.includes('have i taken') ||
        lower.includes('did i take') ||
        lower.includes('already') ||
        lower.includes('எடுத்தேனா') ||
        lower.includes('சாப்பிட்டேனா') ||
        lower.includes('ली क्या') ||
        lower.includes('खाई क्या');

      const targetPeriod = requestedPeriod || currentPeriod;
      const periodMeds = activeMedicines.filter((m) => m.periods.includes(targetPeriod));
      const pendingMeds = periodMeds.filter((m) => (statuses[m.id] || 'pending') === 'pending');

      if (isStatusQuestion) {
        if (periodMeds.length === 0) {
          const noneMsg: Record<SupportedLanguage, string> = {
            en: `No medicines are scheduled for ${targetPeriod}.`,
            ta: `இந்த நேரத்திற்கு மருந்துகள் எதுவும் இல்லை.`,
            hi: `इस समय के लिए कोई दवा निर्धारित नहीं है।`,
          };
          setHighlightedIds([]);
          setVoiceAnswer(noneMsg[language]);
          onSpeakAndListen(noneMsg[language], language, (q) => handleQueryRef.current(q));
          return;
        }
        setHighlightedIds(periodMeds.map((m) => m.id));
        const summary = periodMeds
          .map((m) => {
            const st = statuses[m.id] || 'pending';
            const stText =
              st === 'taken'
                ? ui.takenBadge
                : st === 'skipped'
                  ? ui.skippedBadge
                  : language === 'ta'
                    ? 'இன்னும் எடுக்கவில்லை'
                    : language === 'hi'
                      ? 'अभी बाकी है'
                      : 'Pending';
            return `${m.name}: ${stText}`;
          })
          .join('. ');
        setVoiceAnswer(summary);
        onSpeakAndListen(summary, language, (q) => handleQueryRef.current(q));
        return;
      }

      const targetList = requestedPeriod ? periodMeds : pendingMeds;
      if (targetList.length === 0) {
        setHighlightedIds([]);
        const noneDue: Record<SupportedLanguage, string> = {
          en: 'No medicine is currently due right now based on your schedule.',
          ta: 'உங்கள் அட்டவணைப்படி இப்போது எடுக்க வேண்டிய மருந்துகள் எதுவும் இல்லை.',
          hi: 'आपकी अनुसूची के अनुसार अभी कोई दवा देय नहीं है।',
        };
        setVoiceAnswer(noneDue[language]);
        onSpeakAndListen(noneDue[language], language, (q) => handleQueryRef.current(q));
        return;
      }

      setHighlightedIds(targetList.map((m) => m.id));
      const spokenItems = targetList
        .map(
          (m) =>
            `${m.name}, ${m.dosage}, ${m.timing}, ${localizeMeal(m.mealInstruction, language)}`
        )
        .join('. ');

      const prefix: Record<SupportedLanguage, string> = {
        en: requestedPeriod ? `Scheduled ${requestedPeriod} medicines: ` : 'Currently due: ',
        ta: requestedPeriod ? 'அட்டவணை மருந்துகள்: ' : 'இப்போது எடுக்க வேண்டியது: ',
        hi: requestedPeriod ? 'निर्धारित दवाइयाँ: ' : 'अभी लेने योग्य दवा: ',
      };
      const reply = `${prefix[language]}${spokenItems}.`;
      setVoiceAnswer(reply);
      onSpeakAndListen(reply, language, (q) => handleQueryRef.current(q));
    },
    [activeMedicines, language, onGoToPrescription, onSpeakAndListen, statuses, ui.skippedBadge, ui.takenBadge]
  );

  useEffect(() => {
    handleQueryRef.current = answerMedicationQuery;
  }, [answerMedicationQuery]);

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    if (activeMedicines.length === 0) {
      const emptyGreeting: Record<SupportedLanguage, string> = {
        en: 'No medication reminders yet. Please scan and verify your prescription to activate reminders.',
        ta: 'மருந்து நினைவூட்டல்கள் இன்னும் இல்லை. நினைவூட்டல்களை இயக்க மருந்து சீட்டை ஸ்கேன் செய்யவும்.',
        hi: 'अभी कोई दवा रिमाइंडर नहीं है। रिमाइंडर सक्रिय करने के लिए कृपया पर्चा स्कैन करें।',
      };
      onSpeakAndListen(emptyGreeting[language], language, (s) => {
        if (isAffirmativeResponse(s) || s.toLowerCase().includes('scan')) {
          onGoToPrescription();
        }
      });
      return;
    }

    const period = getCurrentLocalPeriod();
    const greetingByPeriod: Record<SchedulePeriod, Record<SupportedLanguage, string>> = {
      morning: {
        en: 'Good morning! Would you like to know which medicines are scheduled now?',
        ta: 'காலை வணக்கம்! இப்போது எடுக்க வேண்டிய மருந்துகளைப் பற்றி அறிய விரும்புகிறீர்களா?',
        hi: 'सुप्रभात! क्या आप जानना चाहते हैं कि अभी कौन सी दवाइयाँ निर्धारित हैं?',
      },
      afternoon: {
        en: 'Good afternoon! Would you like to know which medicines are scheduled now?',
        ta: 'மதிய வணக்கம்! இப்போது எடுக்க வேண்டிய மருந்துகளைப் பற்றி அறிய விரும்புகிறீர்களா?',
        hi: 'नमस्कार! क्या आप जानना चाहते हैं कि अभी कौन सी दवाइयाँ निर्धारित हैं?',
      },
      night: {
        en: 'Good evening! Would you like to know which medicines are scheduled now?',
        ta: 'மாலை வணக்கம்! இப்போது எடுக்க வேண்டிய மருந்துகளைப் பற்றி அறிய விரும்புகிறீர்களா?',
        hi: 'शुभ संध्या! क्या आप जानना चाहते हैं कि अभी कौन सी दवाइयाँ निर्धारित हैं?',
      },
    };

    onSpeakAndListen(greetingByPeriod[period][language], language, (spoken) => {
      if (isAffirmativeResponse(spoken)) {
        handleQueryRef.current('now');
      } else {
        handleQueryRef.current(spoken);
      }
    });
  }, [language, onSpeakAndListen]);

  return (
    <div className="animate-page-in space-y-4">
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.remindersTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.remindersSub}</p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              isVerified || savedReminders.length > 0
                ? 'bg-emerald-100 text-emerald-800'
                : 'border border-amber-200 bg-amber-50 text-amber-800'
            }`}
          >
            {isVerified || savedReminders.length > 0 ? ui.verifiedBadge : ui.demoBadge}
          </span>
        </div>

        {!isVerified && savedReminders.length === 0 && (
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50/80 p-3.5">
            <div className="flex items-center gap-2.5 text-xs font-medium text-amber-950 sm:text-sm">
              <ShieldAlert className="h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
              <span>{ui.verifyBanner}</span>
            </div>
            <button
              type="button"
              onClick={onGoToPrescription}
              className="rounded-xl bg-amber-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-amber-700"
            >
              {ui.verifyButton}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2.5">
          <VoiceWaveIndicator
            language={language}
            voiceState={voiceState}
            buttonLabel={ui.askByVoice}
            onMicClick={() => onRequestVoice(language, (q) => handleQueryRef.current(q))}
          />
          <button
            type="button"
            onClick={() => answerMedicationQuery('now')}
            className="rounded-full border border-teal-200 bg-white/85 px-4 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-50"
          >
            {ui.samplePromptBtn}
          </button>
        </div>

        {voiceAnswer && (
          <div className="mt-3 flex max-h-24 items-start gap-2.5 overflow-y-auto rounded-2xl border border-teal-200 bg-teal-50/80 p-3 text-xs font-medium text-teal-950 sm:text-sm">
            <Volume2 className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" aria-hidden="true" />
            <span>{voiceAnswer}</span>
          </div>
        )}
      </div>

      {activeMedicines.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-12 text-center">
          <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <Pill className="h-7 w-7" aria-hidden="true" />
          </div>
          <h2 className="text-lg font-bold text-slate-900">{ui.emptyTitle}</h2>
          <p className="mt-1.5 max-w-md text-xs text-slate-600 sm:text-sm">{ui.emptyBody}</p>
          <button
            type="button"
            onClick={onGoToPrescription}
            className="mt-5 inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:opacity-95"
          >
            <FileScan className="h-4 w-4" aria-hidden="true" />
            <span>{ui.scanBtn}</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
        {activeMedicines.map((med, idx) => {
          const status = statuses[med.id] || 'pending';
          const isHighlighted = highlightedIds.includes(med.id);
          return (
            <div
              key={med.id}
              className={`glass-card flex flex-col justify-between gap-3 rounded-2xl p-4 transition ${
                isHighlighted
                  ? 'ring-2 ring-teal-500 shadow-[0_12px_28px_-10px_rgba(13,148,136,0.35)]'
                  : ''
              }`}
            >
              <div className="flex items-start gap-3">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                    idx % 2 === 1 ? 'bg-rose-50 text-rose-600' : 'bg-teal-50 text-teal-700'
                  }`}
                >
                  <Pill className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-base font-bold text-slate-900">{med.name}</p>
                    {isHighlighted && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-teal-100 px-2 py-0.5 text-[10px] font-bold text-teal-800">
                        <Sparkles className="h-3 w-3" aria-hidden="true" />
                        <span>{ui.dueNowBadge}</span>
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    {med.dosage} · {med.timing}
                    {med.duration ? ` · ${med.duration}` : ''}
                  </p>
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {med.periods.map((period) => (
                      <SchedulePeriodBadge key={period} period={period} language={language} />
                    ))}
                    <span className="inline-block rounded-full bg-cyan-100 px-2.5 py-0.5 text-[11px] font-semibold text-cyan-900">
                      {localizeMeal(med.mealInstruction, language)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Separate Bottom Action Row */}
              <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100/90 pt-3">
                <button
                  type="button"
                  onClick={() => handleStatusChange(med.id, 'taken')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    status === 'taken'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'border border-emerald-200 bg-white text-emerald-700 hover:bg-emerald-50'
                  }`}
                >
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{screenCopy.takenBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleStatusChange(med.id, 'skipped')}
                  className={`inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                    status === 'skipped'
                      ? 'bg-slate-700 text-white shadow-xs'
                      : 'border border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <SkipForward className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{screenCopy.skipBtn}</span>
                </button>
              </div>
            </div>
          );
        })}
        </div>
      )}
    </div>
  );
}
