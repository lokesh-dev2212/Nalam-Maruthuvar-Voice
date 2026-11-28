import { CalendarCheck, FileScan, Hospital, Languages, Pill, Sparkles } from 'lucide-react';
import { LanguageSelector } from '../components/LanguageSelector';
import { VoiceOrbButton } from '../components/VoiceOrbButton';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from '../types/language';
import type { ScreenId } from '../types/navigation';

interface HomeScreenProps {
  language: SupportedLanguage;
  voiceState: VoiceState;
  transcript: string;
  assistantReply: string;
  onSelectLanguage: (lang: SupportedLanguage) => void;
  onMicClick: () => void;
  onTextSubmit: (text: string) => void;
  onNavigate: (screen: ScreenId) => void;
}

const QUICK_ACTIONS: Array<{
  id: ScreenId;
  icon: typeof Hospital;
  color: string;
  label: Record<SupportedLanguage, string>;
}> = [
  {
    id: 'appointments',
    icon: Hospital,
    color: 'bg-teal-50 text-teal-700',
    label: { en: 'Book Appointment', ta: 'மருத்துவமனை பதிவு', hi: 'अपॉइंटमेंट बुक' },
  },
  {
    id: 'translation',
    icon: Languages,
    color: 'bg-cyan-50 text-cyan-700',
    label: { en: 'Doctor Consultation', ta: 'மருத்துவர் உரையாடல்', hi: 'डॉक्टर अनुवाद' },
  },
  {
    id: 'prescription',
    icon: FileScan,
    color: 'bg-sky-50 text-sky-700',
    label: { en: 'Prescription Scan', ta: 'மருந்து சீட்டு', hi: 'पर्चा स्कैन' },
  },
  {
    id: 'reminders',
    icon: Pill,
    color: 'bg-emerald-50 text-emerald-700',
    label: { en: 'My Reminders', ta: 'மருந்து நினைவூட்டல்', hi: 'दवा रिमाइंडर' },
  },
  {
    id: 'followups',
    icon: CalendarCheck,
    color: 'bg-indigo-50 text-indigo-700',
    label: { en: 'Follow-up Care', ta: 'தொடர் சிகிச்சை', hi: 'फॉलो-अप' },
  },
];

export function HomeScreen({
  language,
  voiceState,
  transcript,
  assistantReply,
  onSelectLanguage,
  onMicClick,
  onTextSubmit,
  onNavigate,
}: HomeScreenProps) {
  const copy = WELCOME_COPY[language];

  const statusLabelMap: Record<VoiceState, string> = {
    idle: copy.micIdle,
    listening: copy.micListening,
    processing: copy.micProcessing,
    responding: copy.micResponding,
    confirming: copy.micIdle,
    error: copy.micError,
  };

  return (
    <div className="space-y-6">
      <section className="glass-panel rounded-3xl p-6 sm:p-8">
        <div className="mx-auto flex max-w-2xl flex-col items-center gap-6 text-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {copy.greeting}
            </h1>
            <p className="mt-1.5 text-sm text-slate-600 sm:text-base">{copy.subtitle}</p>
          </div>

          <VoiceOrbButton
            voiceState={voiceState}
            statusLabel={statusLabelMap[voiceState]}
            textPlaceholder={copy.textFallbackPlaceholder}
            sendLabel={copy.sendButton}
            transcript={transcript}
            onMicClick={onMicClick}
            onTextSubmit={onTextSubmit}
          />

          {assistantReply && (
            <div className="glass-card flex w-full max-w-lg items-start gap-3 rounded-2xl p-4 text-left">
              <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-teal-600" aria-hidden="true" />
              <p className="text-sm leading-relaxed text-slate-800">{assistantReply}</p>
            </div>
          )}

          <LanguageSelector
            selectedLanguage={language}
            label={copy.selectLanguage}
            onSelect={onSelectLanguage}
          />
        </div>
      </section>

      <section aria-label="Healthcare features">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {QUICK_ACTIONS.map((action) => {
            const Icon = action.icon;
            return (
              <button
                key={action.id}
                type="button"
                onClick={() => onNavigate(action.id)}
                className="glass-card flex flex-col items-center justify-center gap-2.5 rounded-2xl p-4 text-center transition hover:-translate-y-0.5 hover:border-teal-300"
              >
                <div
                  className={`flex h-11 w-11 items-center justify-center rounded-2xl ${action.color}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </div>
                <span className="text-xs font-semibold text-slate-800 sm:text-sm">
                  {action.label[language]}
                </span>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

