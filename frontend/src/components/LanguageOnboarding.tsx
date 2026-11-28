import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Check,
  HeartPulse,
  Languages,
  Mic,
  MicOff,
  Play,
  RotateCcw,
  ShieldCheck,
  Users,
  Volume2,
} from 'lucide-react';
import {
  detectSpokenLanguage,
  isBrowserSpeechSupported,
  speakSequence,
  speakText,
  startVoiceCapture,
  stopSpeaking,
  stopVoiceCapture,
  type SpeechSequenceStep,
} from '../modules/speech/voiceEngine';
import type { SupportedLanguage } from '../types/language';
import { MedicalKitIllustration } from './MedicalKitIllustration';

interface LanguageOnboardingProps {
  onGrantVoiceAuthorization: () => void;
  onLanguageSelected: (language: SupportedLanguage) => void;
}

type OnboardingVoiceState = 'speaking' | 'listening' | 'processing' | 'error' | 'idle';

const GREETING_STEPS: SpeechSequenceStep[] = [
  {
    language: 'ta',
    text: 'வணக்கம்! நீங்கள் எந்த மொழியில் பேச விரும்புகிறீர்கள்?',
  },
  {
    language: 'en',
    text: 'Hi! Welcome to Nalam Maruthuvar Voice. Which language would you like to speak?',
  },
  {
    language: 'hi',
    text: 'नमस्ते! आप किस भाषा में बात करना चाहते हैं?',
  },
];

const CONFIRMATION_BY_LANG: Record<SupportedLanguage, string> = {
  ta: 'சரி! இனி நாம் தமிழில் பேசலாம்.',
  en: "Great! Let's continue in English.",
  hi: 'ठीक है! अब हम हिंदी में बात करेंगे।',
};

function LandmarkIcon({ code }: { code: SupportedLanguage }) {
  if (code === 'ta') {
    return (
      <svg viewBox="0 0 64 56" className="h-12 w-13 drop-shadow-sm" fill="none">
        <path d="M24 8 L40 8 L44 20 L20 20 Z" fill="#f59e0b" stroke="#b45309" strokeWidth="1.5" />
        <path d="M18 20 L46 20 L50 34 L14 34 Z" fill="#fbbf24" stroke="#b45309" strokeWidth="1.5" />
        <path d="M12 34 L52 34 L56 50 L8 50 Z" fill="#fcd34d" stroke="#b45309" strokeWidth="1.5" />
        <rect x="27" y="38" width="10" height="12" rx="2" fill="#92400e" />
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg viewBox="0 0 64 56" className="h-12 w-13 drop-shadow-sm" fill="none">
        <rect x="14" y="10" width="36" height="8" rx="2" fill="#fb923c" stroke="#c2410c" strokeWidth="1.5" />
        <path
          d="M16 18 H48 V50 H39 V34 C39 29, 25 29, 25 34 V50 H16 Z"
          fill="#fdba74"
          stroke="#c2410c"
          strokeWidth="1.5"
        />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 64 56" className="h-12 w-13 drop-shadow-sm" fill="none">
      <path d="M32 8 C24 14, 24 24, 24 26 H40 C40 24, 40 14, 32 8 Z" fill="#fef3c7" stroke="#d97706" strokeWidth="1.5" />
      <rect x="18" y="26" width="28" height="24" rx="2" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
      <path d="M27 50 V38 C27 34, 37 34, 37 38 V50" fill="#fde68a" stroke="#d97706" strokeWidth="1.2" />
      <rect x="10" y="22" width="4" height="28" rx="1" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
      <rect x="50" y="22" width="4" height="28" rx="1" fill="#fef3c7" stroke="#d97706" strokeWidth="1.2" />
    </svg>
  );
}

const LANGUAGE_CARDS: Array<{
  code: SupportedLanguage;
  primary: string;
  secondary?: string;
  waveColor: string;
}> = [
  { code: 'ta', primary: 'தமிழ்', secondary: 'Tamil', waveColor: 'bg-teal-500' },
  { code: 'en', primary: 'English', waveColor: 'bg-cyan-500' },
  { code: 'hi', primary: 'हिन्दी', secondary: 'Hindi', waveColor: 'bg-indigo-500' },
];

const CARD_WAVE_BARS = [0.45, 0.8, 1, 0.65, 0.9, 0.5];
const SIDE_WAVE_BARS = [0.35, 0.7, 1, 0.6, 0.85, 0.45, 0.75, 0.4];

export function LanguageOnboarding({
  onGrantVoiceAuthorization,
  onLanguageSelected,
}: LanguageOnboardingProps) {
  const [voiceState, setVoiceState] = useState<OnboardingVoiceState>('idle');
  const [selectedPreview, setSelectedPreview] = useState<SupportedLanguage | null>(null);
  const [activeGreeting, setActiveGreeting] = useState(GREETING_STEPS[0].text);
  const [statusMessage, setStatusMessage] = useState(
    'Select or speak your preferred language to continue'
  );
  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [heardText, setHeardText] = useState('');
  const [isConfirming, setIsConfirming] = useState(false);

  const cancelSequenceRef = useRef<(() => void) | null>(null);
  const isMountedRef = useRef(true);
  const isConfirmingRef = useRef(false);

  const confirmAndContinue = useCallback(
    (lang: SupportedLanguage) => {
      if (isConfirmingRef.current) return;
      isConfirmingRef.current = true;
      setIsConfirming(true);
      setSelectedPreview(lang);
      cancelSequenceRef.current?.();
      stopVoiceCapture();
      setVoiceState('speaking');
      const confirmation = CONFIRMATION_BY_LANG[lang];
      setStatusMessage(confirmation);

      let navigated = false;
      const finish = () => {
        if (!navigated && isMountedRef.current) {
          navigated = true;
          onLanguageSelected(lang);
        }
      };

      const fallbackTimer = window.setTimeout(finish, 2600);
      speakText(
        confirmation,
        lang,
        undefined,
        () => {
          window.clearTimeout(fallbackTimer);
          finish();
        },
        {
          onBlocked: () => {
            window.clearTimeout(fallbackTimer);
            finish();
          },
          onError: () => {
            window.clearTimeout(fallbackTimer);
            finish();
          },
        }
      );
    },
    [onLanguageSelected]
  );

  const beginListening = useCallback(() => {
    if (!isMountedRef.current || isConfirmingRef.current) return;

    if (!isBrowserSpeechSupported()) {
      setVoiceState('error');
      setStatusMessage('Speech recognition is unavailable here. Please tap a language card.');
      return;
    }

    stopSpeaking();
    setVoiceState('listening');
    setStatusMessage('Listening... Say Tamil, English, or Hindi.');

    startVoiceCapture(
      'en',
      (transcript) => {
        if (!isMountedRef.current || isConfirmingRef.current) return;
        setHeardText(transcript);
        setVoiceState('processing');
        const detected = detectSpokenLanguage(transcript);
        if (detected) {
          confirmAndContinue(detected);
        } else {
          setVoiceState('error');
          const retryMsg =
            "I didn't catch that. Please say Tamil, English, or Hindi, or tap a language card.";
          setStatusMessage(retryMsg);
          speakText(retryMsg, 'en');
        }
      },
      (errMessage) => {
        if (!isMountedRef.current) return;
        setVoiceState('error');
        setStatusMessage(errMessage);
      },
      () => {
        if (!isMountedRef.current) return;
        setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
      },
      {
        silenceTimeoutMs: 8000,
        onInterimTranscript: (interim) => {
          if (isMountedRef.current) {
            setHeardText(interim);
          }
        },
        onTimeout: () => {
          if (!isMountedRef.current) return;
          setVoiceState('idle');
          setStatusMessage('Tap "Speak Your Language" or select a language card.');
        },
      }
    );
  }, [confirmAndContinue]);

  const handleListenWithConsent = useCallback(() => {
    cancelSequenceRef.current?.();
    stopSpeaking();

    if (voiceState === 'listening') {
      stopVoiceCapture();
      setVoiceState('idle');
      setStatusMessage('Select or speak your preferred language to continue');
      return;
    }

    onGrantVoiceAuthorization();
    beginListening();
  }, [beginListening, onGrantVoiceAuthorization, voiceState]);

  const beginListeningRef = useRef(beginListening);
  useEffect(() => {
    beginListeningRef.current = beginListening;
  }, [beginListening]);

  const playGreetingSequence = useCallback(() => {
    if (!isMountedRef.current || isConfirmingRef.current) return;
    cancelSequenceRef.current?.();
    stopVoiceCapture();
    setAutoplayBlocked(false);
    setVoiceState('speaking');
    setStatusMessage('Playing multilingual welcome greeting...');
    console.info('[LanguageOnboarding] Initiating sequential Tamil/English/Hindi greetings');

    cancelSequenceRef.current = speakSequence(GREETING_STEPS, {
      onStepStart: (step) => {
        if (isMountedRef.current) {
          setActiveGreeting(step.text);
        }
      },
      onComplete: () => {
        if (!isMountedRef.current || isConfirmingRef.current) return;
        setVoiceState('idle');
        beginListeningRef.current();
      },
      onBlocked: () => {
        if (!isMountedRef.current) return;
        setAutoplayBlocked(true);
        setVoiceState('idle');
        setStatusMessage('Tap "Tap to Start" for voice greeting, or select a language card.');
      },
    });
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    if (!isConfirmingRef.current) {
      playGreetingSequence();
    }

    return () => {
      isMountedRef.current = false;
      cancelSequenceRef.current?.();
      stopVoiceCapture();
      if (!isConfirmingRef.current) {
        stopSpeaking();
      }
    };
  }, [playGreetingSequence]);

  const isListening = voiceState === 'listening';
  const isSpeaking = voiceState === 'speaking';

  return (
    <div className="flex min-h-screen w-full flex-col justify-between bg-gradient-to-br from-[#eafcf8] via-[#dff4fc] to-[#efeaff] px-4 py-5 sm:px-8 sm:py-7">
      {/* Top Brand Header */}
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br from-teal-500 to-cyan-600 text-white shadow-md">
            <HeartPulse className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <p className="text-base font-extrabold text-slate-900 sm:text-lg">
              Nalam Maruthuvar Voice
            </p>
            <p className="text-xs font-medium text-teal-800">
              Multilingual Voice-First Healthcare Companion
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={playGreetingSequence}
          disabled={isConfirming}
          className="inline-flex items-center gap-1.5 rounded-2xl border border-white/85 bg-white/80 px-3.5 py-2 text-xs font-semibold text-teal-800 shadow-xs backdrop-blur-md hover:bg-white"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Replay Greeting</span>
        </button>
      </header>

      {/* Main Two-Column Desktop / Stacked Mobile Content */}
      <main className="mx-auto my-4 grid w-full max-w-6xl grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-10">
        <div className="flex flex-col items-center justify-center lg:col-span-5">
          <MedicalKitIllustration stage="open" compact />
        </div>

        <div className="flex flex-col items-center text-center lg:col-span-7">
          <div className="mb-3 flex h-6 items-center gap-1.5" aria-hidden="true">
            {CARD_WAVE_BARS.map((height, idx) => (
              <span
                key={idx}
                className={`w-1.5 rounded-full bg-gradient-to-t from-teal-500 to-indigo-500 ${
                  isListening || isSpeaking ? 'animate-wave-bar' : 'opacity-75'
                }`}
                style={{
                  height: `${Math.round(height * 22)}px`,
                  animationDelay: `${idx * 90}ms`,
                }}
              />
            ))}
          </div>

          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
            Choose Your Language
          </h1>
          <div className="glass-card mt-2.5 w-full max-w-xl rounded-2xl px-4 py-2.5">
            <p className="text-sm font-semibold text-teal-900">{activeGreeting}</p>
          </div>
          <p className="mt-1.5 text-xs font-medium text-slate-600 sm:text-sm">{statusMessage}</p>

          {heardText && (
            <p className="mt-2 rounded-xl bg-teal-50 px-3 py-1 text-xs font-semibold text-teal-900">
              Heard: “{heardText}”
            </p>
          )}

          {/* 3 Glassmorphism Language Cards */}
          <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3 sm:grid-cols-3">
            {LANGUAGE_CARDS.map((card) => {
              const isSelected = selectedPreview === card.code;
              return (
                <button
                  key={card.code}
                  type="button"
                  disabled={isConfirming}
                  onClick={() => confirmAndContinue(card.code)}
                  className={`glass-card relative flex flex-row items-center justify-between gap-3 rounded-2xl p-4 text-left transition hover:-translate-y-0.5 hover:border-teal-400 sm:flex-col sm:text-center ${
                    isSelected ? 'ring-2 ring-teal-500' : ''
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-2.5 top-2.5 flex h-5 w-5 items-center justify-center rounded-full bg-teal-600 text-white">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    </span>
                  )}
                  <LandmarkIcon code={card.code} />
                  <div>
                    <span className="block text-base font-extrabold text-slate-900">
                      {card.primary}
                    </span>
                    {card.secondary && (
                      <span className="block text-xs font-medium text-slate-500">
                        {card.secondary}
                      </span>
                    )}
                  </div>
                  <div className="flex h-4 items-center gap-1" aria-hidden="true">
                    {CARD_WAVE_BARS.map((height, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full ${card.waveColor} opacity-75`}
                        style={{ height: `${Math.round(height * 14)}px` }}
                      />
                    ))}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Prominent Gradient Microphone CTA flanked by dual waveforms */}
          <div className="mt-6 flex flex-col items-center gap-3">
            <div className="flex items-center gap-3 sm:gap-4">
              <div className="hidden h-6 items-center gap-1 sm:flex" aria-hidden="true">
                {SIDE_WAVE_BARS.map((height, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full bg-teal-400/80 ${
                      isListening || isSpeaking ? 'animate-wave-bar' : ''
                    }`}
                    style={{
                      height: `${Math.round(height * 20)}px`,
                      animationDelay: `${idx * 80}ms`,
                    }}
                  />
                ))}
              </div>

              <button
                type="button"
                onClick={handleListenWithConsent}
                disabled={isConfirming}
                aria-pressed={isListening}
                className={`inline-flex items-center gap-3 rounded-full px-7 py-3.5 text-sm font-bold text-white shadow-[0_14px_30px_-6px_rgba(13,148,136,0.48)] transition hover:scale-[1.02] focus:outline-none focus:ring-4 focus:ring-teal-400/40 sm:text-base ${
                  isListening
                    ? 'bg-gradient-to-r from-emerald-500 to-teal-600 ring-4 ring-emerald-200'
                    : voiceState === 'error'
                      ? 'bg-gradient-to-r from-rose-500 to-rose-600'
                      : 'bg-gradient-to-r from-teal-500 via-cyan-600 to-indigo-500'
                }`}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/20">
                  {isSpeaking ? (
                    <Volume2 className="h-4 w-4" aria-hidden="true" />
                  ) : voiceState === 'error' ? (
                    <MicOff className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Mic className="h-4 w-4" aria-hidden="true" />
                  )}
                </span>
                <span>
                  {isListening
                    ? 'Listening...'
                    : isSpeaking
                      ? 'Speaking Greeting...'
                      : 'Speak Your Language'}
                </span>
              </button>

              <div className="hidden h-6 items-center gap-1 sm:flex" aria-hidden="true">
                {SIDE_WAVE_BARS.map((height, idx) => (
                  <span
                    key={idx}
                    className={`w-1 rounded-full bg-indigo-400/80 ${
                      isListening || isSpeaking ? 'animate-wave-bar' : ''
                    }`}
                    style={{
                      height: `${Math.round(height * 20)}px`,
                      animationDelay: `${idx * 80}ms`,
                    }}
                  />
                ))}
              </div>
            </div>

            {autoplayBlocked && (
              <button
                type="button"
                onClick={playGreetingSequence}
                className="inline-flex items-center gap-1.5 rounded-full border border-teal-300 bg-white/90 px-4 py-1.5 text-xs font-bold text-teal-800 shadow-xs hover:bg-teal-50"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tap to Start Voice Greeting</span>
              </button>
            )}
          </div>
        </div>
      </main>

      {/* Bottom 4-Pill Trust Bar */}
      <footer className="mx-auto grid w-full max-w-5xl grid-cols-2 gap-2.5 rounded-2xl border border-white/85 bg-white/70 p-3 backdrop-blur-xl sm:grid-cols-4">
        <div className="flex items-center gap-2.5 px-2 py-1">
          <Mic className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
          <div className="text-left">
            <p className="text-xs font-bold text-slate-900">Voice First</p>
            <p className="text-[11px] text-slate-500">Talk, don&apos;t type</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-2 py-1">
          <Languages className="h-4 w-4 shrink-0 text-cyan-600" aria-hidden="true" />
          <div className="text-left">
            <p className="text-xs font-bold text-slate-900">Multilingual</p>
            <p className="text-[11px] text-slate-500">Tamil · English · Hindi</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-2 py-1">
          <Users className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
          <div className="text-left">
            <p className="text-xs font-bold text-slate-900">For Everyone</p>
            <p className="text-[11px] text-slate-500">All age groups</p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 px-2 py-1">
          <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" aria-hidden="true" />
          <div className="text-left">
            <p className="text-xs font-bold text-slate-900">Safe &amp; Private</p>
            <p className="text-[11px] text-slate-500">Consent-based voice</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
