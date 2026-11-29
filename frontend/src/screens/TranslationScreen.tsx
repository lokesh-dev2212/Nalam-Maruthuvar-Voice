import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  MessageSquare,
  Mic,
  RotateCcw,
  ShieldCheck,
  Volume2,
} from 'lucide-react';
import { speakText } from '../modules/speech/voiceEngine';
import { translateMedicalSpeech, TranslationApiError } from '../services/api';
import { SCREEN_COPY, SUPPORTED_LANGUAGES, type SupportedLanguage } from '../types/language';

interface TranslationScreenProps {
  language: SupportedLanguage;
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

interface TranslationTurn {
  id: string;
  role: 'patient' | 'doctor';
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  original: string;
  translated: string;
  bypassed: boolean;
  confirmed: boolean;
}

type TranslationUiState = 'idle' | 'listening' | 'translating' | 'speaking' | 'error';

interface FailedTranslationAttempt {
  role: 'patient' | 'doctor';
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  originalText: string;
  errorMessage: string;
}

const UI_COPY: Record<
  SupportedLanguage,
  {
    patientLabel: string;
    doctorLabel: string;
    patientSpeak: string;
    doctorSpeak: string;
    listening: string;
    translating: string;
    speaking: string;
    errorStatus: string;
    emptyTitle: string;
    emptyBody: string;
    play: string;
    confirm: string;
    confirmed: string;
    retry: string;
    missingCredsError: string;
    genericError: string;
    disclosure: string;
    greeting: string;
  }
> = {
  en: {
    patientLabel: 'Patient',
    doctorLabel: 'Doctor',
    patientSpeak: 'Patient Speak',
    doctorSpeak: 'Doctor Speak',
    listening: 'Listening...',
    translating: 'Translating...',
    speaking: 'Speaking translation...',
    errorStatus: 'Translation error',
    emptyTitle: 'No conversation yet',
    emptyBody:
      'Tap Patient Speak or Doctor Speak to start a real-time translated consultation.',
    play: 'Play',
    confirm: 'Confirm',
    confirmed: 'Confirmed',
    retry: 'Retry',
    missingCredsError:
      'Translation service is not configured on the server (SARVAM_API_KEY missing).',
    genericError: 'Unable to translate right now. Please retry.',
    disclosure:
      'Non-English speech is translated via Sarvam AI. Machine translation is not clinically verified—please confirm important medical instructions.',
    greeting:
      'Doctor-patient translation is ready. Tap Patient Speak or Doctor Speak to begin.',
  },
  ta: {
    patientLabel: 'நோயாளி',
    doctorLabel: 'மருத்துவர்',
    patientSpeak: 'நோயாளி பேச',
    doctorSpeak: 'மருத்துவர் பேச',
    listening: 'கேட்கிறது...',
    translating: 'மொழிபெயர்க்கிறது...',
    speaking: 'மொழிபெயர்ப்பு பேசுகிறது...',
    errorStatus: 'மொழிபெயர்ப்பு பிழை',
    emptyTitle: 'உரையாடல் இன்னும் இல்லை',
    emptyBody:
      'நேரடி மொழிபெயர்ப்புடன் பேச "நோயாளி பேச" அல்லது "மருத்துவர் பேச" பொத்தானை அழுத்தவும்.',
    play: 'கேள்',
    confirm: 'உறுதிப்படுத்து',
    confirmed: 'உறுதிப்படுத்தப்பட்டது',
    retry: 'மீண்டும் முயற்சி',
    missingCredsError:
      'சர்வரில் மொழிபெயர்ப்பு சேவை அமைக்கப்படவில்லை (SARVAM_API_KEY இல்லை).',
    genericError: 'இப்போது மொழிபெயர்க்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    disclosure:
      'தமிழ்-ஆங்கிலம் மொழிபெயர்ப்பு Sarvam AI மூலம் செய்யப்படுகிறது. முக்கிய மருத்துவ வழிமுறைகளை உறுதிப்படுத்தவும்.',
    greeting:
      'மருத்துவர்-நோயாளி மொழிபெயர்ப்பு தயார். பேச நோயாளி அல்லது மருத்துவர் பொத்தானை அழுத்தவும்.',
  },
  hi: {
    patientLabel: 'मरीज़',
    doctorLabel: 'डॉक्टर',
    patientSpeak: 'मरीज़ बोलें',
    doctorSpeak: 'डॉक्टर बोलें',
    listening: 'सुन रहा है...',
    translating: 'अनुवाद हो रहा है...',
    speaking: 'अनुवाद बोला जा रहा है...',
    errorStatus: 'अनुवाद त्रुटि',
    emptyTitle: 'अभी कोई बातचीत नहीं हुई है',
    emptyBody:
      'लाइव अनुवाद शुरू करने के लिए "मरीज़ बोलें" या "डॉक्टर बोलें" दबाएं।',
    play: 'सुनें',
    confirm: 'पुष्टि करें',
    confirmed: 'पुष्ट किया गया',
    retry: 'पुनः प्रयास करें',
    missingCredsError:
      'सर्वर पर अनुवाद सेवा कॉन्फ़िगर नहीं है (SARVAM_API_KEY उपलब्ध नहीं है)।',
    genericError: 'अभी अनुवाद नहीं हो सका। कृपया पुनः प्रयास करें।',
    disclosure:
      'गैर-अंग्रेज़ी संवाद Sarvam AI द्वारा अनूदित होता है। महत्वपूर्ण चिकित्सीय निर्देशों की पुष्टि अवश्य करें।',
    greeting:
      'डॉक्टर-मरीज़ अनुवाद तैयार है। शुरू करने के लिए मरीज़ बोलें या डॉक्टर बोलें दबाएं।',
  },
};

function getLanguageDisplay(code: SupportedLanguage): string {
  const found = SUPPORTED_LANGUAGES.find((item) => item.code === code);
  return found ? `${found.nativeLabel} (${found.label})` : code.toUpperCase();
}

export function TranslationScreen({
  language,
  onRequestVoice,
  onSpeakAndListen,
}: TranslationScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const copy = UI_COPY[language];
  const patientLang: SupportedLanguage = language;
  const doctorLang: SupportedLanguage = 'en';

  const [turns, setTurns] = useState<TranslationTurn[]>([]);
  const [uiState, setUiState] = useState<TranslationUiState>('idle');
  const [activeRole, setActiveRole] = useState<'patient' | 'doctor' | null>(null);
  const [failedAttempt, setFailedAttempt] = useState<FailedTranslationAttempt | null>(null);

  const hasGuidedRef = useRef(false);
  const isTranslatingRef = useRef(false);

  const processCapturedSpeech = useCallback(
    async (role: 'patient' | 'doctor', spokenText: string) => {
      const trimmed = spokenText.trim();
      if (!trimmed || isTranslatingRef.current) {
        setUiState('idle');
        return;
      }

      const sourceLang = role === 'patient' ? patientLang : doctorLang;
      const targetLang = role === 'patient' ? doctorLang : patientLang;

      isTranslatingRef.current = true;
      setFailedAttempt(null);
      setUiState('translating');

      try {
        const result = await translateMedicalSpeech({
          text: trimmed,
          sourceLang,
          targetLang,
        });

        const turn: TranslationTurn = {
          id: `turn-${Date.now()}`,
          role,
          sourceLang,
          targetLang,
          original: trimmed,
          translated: result.translatedText,
          bypassed: result.bypassed,
          confirmed: false,
        };
        setTurns((prev) => [turn, ...prev]);

        // Automatically play translated speech in target language
        speakText(
          result.translatedText,
          targetLang,
          () => setUiState('speaking'),
          () => setUiState('idle'),
          {
            onBlocked: () => setUiState('idle'),
            onError: () => setUiState('idle'),
          }
        );
      } catch (error) {
        const localizedError =
          error instanceof TranslationApiError && error.code === 'MISSING_CREDENTIALS'
            ? copy.missingCredsError
            : copy.genericError;

        setFailedAttempt({
          role,
          sourceLang,
          targetLang,
          originalText: trimmed,
          errorMessage: localizedError,
        });
        setUiState('error');
      } finally {
        isTranslatingRef.current = false;
      }
    },
    [copy.genericError, copy.missingCredsError, doctorLang, patientLang]
  );

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    onSpeakAndListen(copy.greeting, language, (spokenText) => {
      void processCapturedSpeech('patient', spokenText);
    });
  }, [copy.greeting, language, onSpeakAndListen, processCapturedSpeech]);

  const handleStartRoleSpeak = (role: 'patient' | 'doctor') => {
    if (uiState === 'translating') return;
    const captureLang = role === 'patient' ? patientLang : doctorLang;
    setActiveRole(role);
    setFailedAttempt(null);
    setUiState('listening');
    onRequestVoice(captureLang, (spokenText) => {
      void processCapturedSpeech(role, spokenText);
    });
  };

  const handleRetryFailed = () => {
    if (!failedAttempt || isTranslatingRef.current) return;
    void processCapturedSpeech(failedAttempt.role, failedAttempt.originalText);
  };

  const toggleConfirm = (id: string) => {
    setTurns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, confirmed: !item.confirmed } : item))
    );
  };

  return (
    <div className="animate-page-in space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.translationTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.translationSub}</p>
          </div>

          {uiState !== 'idle' && (
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
                uiState === 'listening'
                  ? 'bg-emerald-100 text-emerald-800'
                  : uiState === 'translating'
                    ? 'bg-sky-100 text-sky-800'
                    : uiState === 'speaking'
                      ? 'bg-indigo-100 text-indigo-800'
                      : 'bg-rose-100 text-rose-800'
              }`}
            >
              {uiState === 'translating' && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              {uiState === 'listening' && <Mic className="h-3.5 w-3.5" aria-hidden="true" />}
              {uiState === 'speaking' && <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />}
              {uiState === 'error' && (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {uiState === 'listening'
                  ? copy.listening
                  : uiState === 'translating'
                    ? copy.translating
                    : uiState === 'speaking'
                      ? copy.speaking
                      : copy.errorStatus}
              </span>
            </span>
          )}
        </div>

        {/* Dynamic Patient Language <-> Fixed English Doctor */}
        <div className="grid grid-cols-1 items-center gap-2.5 sm:grid-cols-[1fr_auto_1fr] sm:gap-4">
          <div className="glass-card flex items-center gap-3 rounded-2xl p-3">
            <img
              src="/images/patient-avatar.jpg"
              alt={copy.patientLabel}
              className="h-10 w-10 shrink-0 rounded-full border border-teal-200 object-cover"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {copy.patientLabel}
              </p>
              <p className="truncate text-sm font-bold text-slate-900">
                {getLanguageDisplay(patientLang)}
              </p>
            </div>
          </div>

          <div
            className="hidden h-9 w-9 items-center justify-center rounded-full border border-teal-200 bg-white/85 text-teal-700 shadow-xs sm:flex"
            aria-hidden="true"
          >
            <ArrowRight className="h-4 w-4" />
          </div>

          <div className="glass-card flex items-center gap-3 rounded-2xl p-3">
            <img
              src="/images/doctor-avatar.jpg"
              alt={copy.doctorLabel}
              className="h-10 w-10 shrink-0 rounded-full border border-cyan-200 object-cover"
            />
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                {copy.doctorLabel}
              </p>
              <p className="truncate text-sm font-bold text-slate-900">
                {getLanguageDisplay(doctorLang)}
              </p>
            </div>
          </div>
        </div>

        {/* Independent Speaking Controls */}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={uiState === 'translating'}
            onClick={() => handleStartRoleSpeak('patient')}
            className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 ${
              uiState === 'listening' && activeRole === 'patient'
                ? 'bg-gradient-to-r from-emerald-500 to-teal-600 ring-2 ring-emerald-300'
                : 'bg-gradient-to-r from-teal-600 to-teal-500'
            }`}
          >
            <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {copy.patientSpeak} ({patientLang.toUpperCase()} → {doctorLang.toUpperCase()})
            </span>
          </button>

          <button
            type="button"
            disabled={uiState === 'translating'}
            onClick={() => handleStartRoleSpeak('doctor')}
            className={`flex items-center justify-center gap-2 rounded-2xl px-4 py-3.5 text-sm font-bold text-white shadow-sm transition hover:opacity-95 disabled:opacity-60 ${
              uiState === 'listening' && activeRole === 'doctor'
                ? 'bg-gradient-to-r from-emerald-500 to-cyan-600 ring-2 ring-emerald-300'
                : 'bg-gradient-to-r from-cyan-600 to-sky-500'
            }`}
          >
            <Mic className="h-5 w-5 shrink-0" aria-hidden="true" />
            <span>
              {copy.doctorSpeak} ({doctorLang.toUpperCase()} → {patientLang.toUpperCase()})
            </span>
          </button>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-[11px] font-medium text-slate-600">
          <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-teal-600" aria-hidden="true" />
          <span>{copy.disclosure}</span>
        </p>
      </div>

      {/* Error Banner with Retry (never displays fake translations) */}
      {failedAttempt && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50/90 p-4 shadow-xs">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <p className="flex items-center gap-1.5 text-sm font-bold text-rose-800">
                <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{failedAttempt.errorMessage}</span>
              </p>
              <p className="text-xs text-rose-700">
                {failedAttempt.role === 'patient' ? copy.patientLabel : copy.doctorLabel} (
                {failedAttempt.sourceLang.toUpperCase()}): “{failedAttempt.originalText}”
              </p>
            </div>
            <button
              type="button"
              onClick={handleRetryFailed}
              className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-rose-700"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.retry}</span>
            </button>
          </div>
        </div>
      )}

      {/* Conversation Turns or Empty State */}
      {turns.length === 0 ? (
        <div className="glass-card flex flex-col items-center justify-center rounded-3xl px-6 py-10 text-center">
          <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <MessageSquare className="h-6 w-6" aria-hidden="true" />
          </div>
          <p className="text-base font-bold text-slate-900">{copy.emptyTitle}</p>
          <p className="mt-1 max-w-md text-xs text-slate-600 sm:text-sm">{copy.emptyBody}</p>
        </div>
      ) : (
        <div className="space-y-3">
          {turns.map((turn) => (
            <div key={turn.id} className="glass-card rounded-2xl p-4">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <img
                    src={
                      turn.role === 'patient'
                        ? '/images/patient-avatar.jpg'
                        : '/images/doctor-avatar.jpg'
                    }
                    alt={turn.role === 'patient' ? copy.patientLabel : copy.doctorLabel}
                    className="h-7 w-7 rounded-full object-cover"
                  />
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                      turn.role === 'patient'
                        ? 'bg-teal-100 text-teal-800'
                        : 'bg-cyan-100 text-cyan-800'
                    }`}
                  >
                    {turn.role === 'patient' ? copy.patientLabel : copy.doctorLabel} (
                    {turn.sourceLang.toUpperCase()} → {turn.targetLang.toUpperCase()})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        turn.translated,
                        turn.targetLang,
                        () => setUiState('speaking'),
                        () => setUiState('idle'),
                        { onBlocked: () => setUiState('idle'), onError: () => setUiState('idle') }
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{copy.play}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleConfirm(turn.id)}
                    className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold ${
                      turn.confirmed
                        ? 'bg-emerald-600 text-white'
                        : 'border border-slate-200 bg-white text-slate-700'
                    }`}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{turn.confirmed ? copy.confirmed : copy.confirm}</span>
                  </button>
                </div>
              </div>
              <p className="text-sm font-medium text-slate-900">{turn.original}</p>
              <p className="mt-1.5 rounded-xl bg-slate-50/90 px-3 py-2 text-sm text-slate-700">
                {turn.translated}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
