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

const HEADING_BY_LANG: Record<SupportedLanguage, string> = {
  ta: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
  en: 'Choose Your Language',
  hi: 'अपनी भाषा चुनें',
};

function LandmarkIcon({ code }: { code: SupportedLanguage }) {
  if (code === 'ta') {
    return (
      <svg
        viewBox="0 0 88 76"
        className="h-14 w-16 drop-shadow-[0_6px_10px_rgba(180,83,9,0.22)] sm:h-16 sm:w-20"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gopuramMain" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="45%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#b45309" />
          </linearGradient>
          <linearGradient id="gopuramSide" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#92400e" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="70" rx="30" ry="4" fill="#d97706" fillOpacity="0.18" />
        {/* Kalasam Finials */}
        <path d="M36 9 L36 14 M44 7 L44 14 M52 9 L52 14" stroke="#b45309" strokeWidth="2" strokeLinecap="round" />
        <circle cx="36" cy="8" r="1.5" fill="#fbbf24" />
        <circle cx="44" cy="6" r="1.8" fill="#fbbf24" />
        <circle cx="52" cy="8" r="1.5" fill="#fbbf24" />
        {/* Barrel Vault Roof */}
        <path d="M31 14 Q44 10 57 14 L59 21 H29 Z" fill="url(#gopuramMain)" stroke="#92400e" strokeWidth="1" />
        {/* Tier 1 */}
        <path d="M27 21 H61 L63 31 H25 Z" fill="url(#gopuramMain)" stroke="#92400e" strokeWidth="1" />
        <rect x="33" y="23" width="4" height="6" rx="1" fill="#fef3c7" fillOpacity="0.85" />
        <rect x="42" y="23" width="4" height="6" rx="1" fill="#fef3c7" fillOpacity="0.85" />
        <rect x="51" y="23" width="4" height="6" rx="1" fill="#fef3c7" fillOpacity="0.85" />
        {/* Tier 2 */}
        <path d="M23 31 H65 L68 42 H20 Z" fill="url(#gopuramMain)" stroke="#92400e" strokeWidth="1" />
        <rect x="29" y="33" width="5" height="7" rx="1" fill="#fef3c7" fillOpacity="0.85" />
        <rect x="41.5" y="33" width="5" height="7" rx="1" fill="#78350f" />
        <rect x="54" y="33" width="5" height="7" rx="1" fill="#fef3c7" fillOpacity="0.85" />
        {/* Tier 3 */}
        <path d="M18 42 H70 L73 54 H15 Z" fill="url(#gopuramMain)" stroke="#92400e" strokeWidth="1" />
        <rect x="24" y="44" width="6" height="8" rx="1" fill="#fef3c7" fillOpacity="0.8" />
        <rect x="40" y="44" width="8" height="8" rx="1.5" fill="#78350f" />
        <rect x="58" y="44" width="6" height="8" rx="1" fill="#fef3c7" fillOpacity="0.8" />
        {/* Base Mandapam & Shadowed Gateway */}
        <rect x="14" y="54" width="60" height="15" rx="2" fill="url(#gopuramSide)" />
        <rect x="16" y="54" width="52" height="15" rx="2" fill="url(#gopuramMain)" />
        <path d="M37 69 V58 C37 54, 51 54, 51 58 V69 Z" fill="#451a03" />
        <rect x="21" y="58" width="8" height="7" rx="1" fill="#92400e" fillOpacity="0.45" />
        <rect x="59" y="58" width="8" height="7" rx="1" fill="#92400e" fillOpacity="0.45" />
      </svg>
    );
  }
  if (code === 'en') {
    return (
      <svg
        viewBox="0 0 88 76"
        className="h-14 w-16 drop-shadow-[0_6px_10px_rgba(194,65,12,0.2)] sm:h-16 sm:w-20"
        fill="none"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="gateStone" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#fed7aa" />
            <stop offset="50%" stopColor="#fb923c" />
            <stop offset="100%" stopColor="#c2410c" />
          </linearGradient>
          <linearGradient id="gateDepth" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#9a3412" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
        </defs>
        <ellipse cx="44" cy="70" rx="28" ry="4" fill="#c2410c" fillOpacity="0.16" />
        {/* Upper Dome / Cupola */}
        <path d="M36 12 Q44 7 52 12 H36 Z" fill="#ea580c" />
        <rect x="20" y="12" width="48" height="6" rx="1.5" fill="url(#gateStone)" stroke="#9a3412" strokeWidth="1" />
        {/* Cornice */}
        <rect x="17" y="18" width="54" height="5" rx="1.5" fill="#ffedd5" stroke="#c2410c" strokeWidth="1" />
        {/* Main Piers + 3D Side Depth */}
        <rect x="20" y="23" width="48" height="45" rx="2" fill="url(#gateDepth)" />
        <rect x="20" y="23" width="44" height="45" rx="2" fill="url(#gateStone)" />
        {/* Recessed Central Arch */}
        <path d="M32 68 V42 C32 33, 52 33, 52 42 V68 Z" fill="#7c2d12" />
        <path d="M35 68 V43 C35 36, 49 36, 49 43 V68 Z" fill="#fff7ed" fillOpacity="0.9" />
        {/* Side Niches */}
        <rect x="24" y="34" width="5" height="12" rx="2.5" fill="#9a3412" fillOpacity="0.45" />
        <rect x="55" y="34" width="5" height="12" rx="2.5" fill="#9a3412" fillOpacity="0.45" />
        {/* Base Plinth */}
        <rect x="16" y="65" width="56" height="4" rx="1.5" fill="#ea580c" />
      </svg>
    );
  }
  return (
    <svg
      viewBox="0 0 88 76"
      className="h-14 w-16 drop-shadow-[0_6px_10px_rgba(148,163,184,0.3)] sm:h-16 sm:w-20"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="tajMarble" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="55%" stopColor="#fef3c7" />
          <stop offset="100%" stopColor="#e2d5c3" />
        </linearGradient>
        <linearGradient id="tajShade" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#d6c7b2" />
          <stop offset="100%" stopColor="#b8a58d" />
        </linearGradient>
      </defs>
      <ellipse cx="44" cy="70" rx="34" ry="4" fill="#94a3b8" fillOpacity="0.22" />
      {/* Minarets */}
      <rect x="11" y="28" width="4" height="36" rx="1.5" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="0.8" />
      <circle cx="13" cy="26" r="2.2" fill="url(#tajMarble)" />
      <rect x="73" y="28" width="4" height="36" rx="1.5" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="0.8" />
      <circle cx="75" cy="26" r="2.2" fill="url(#tajMarble)" />
      <rect x="20" y="34" width="3.5" height="30" rx="1" fill="url(#tajShade)" />
      <rect x="64.5" y="34" width="3.5" height="30" rx="1" fill="url(#tajShade)" />
      {/* Central Onion Dome & Finial */}
      <path d="M44 7 V12" stroke="#b45309" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M44 11 C34 15, 32 25, 34 30 H54 C56 25, 54 15, 44 11 Z" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="1" />
      {/* Side Chhatris */}
      <path d="M30 22 C26 24, 26 28, 27 31 H33 C34 28, 34 24, 30 22 Z" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="0.8" />
      <path d="M58 22 C54 24, 54 28, 55 31 H61 C62 28, 62 24, 58 22 Z" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="0.8" />
      {/* Main Mausoleum Facade */}
      <rect x="23" y="31" width="42" height="33" rx="2" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="1" />
      {/* Central Pishtaq Arch */}
      <rect x="35" y="29" width="18" height="35" rx="1.5" fill="#fffbeb" stroke="#d6c7b2" strokeWidth="1" />
      <path d="M38 64 V45 C38 39, 50 39, 50 45 V64 Z" fill="#94a3b8" fillOpacity="0.45" />
      {/* Side Arches */}
      <path d="M26 50 C26 47, 32 47, 32 50 V60 H26 Z" fill="#cbd5e1" fillOpacity="0.6" />
      <path d="M56 50 C56 47, 62 47, 62 50 V60 H56 Z" fill="#cbd5e1" fillOpacity="0.6" />
      {/* Marble Plinth */}
      <rect x="9" y="64" width="70" height="5" rx="2" fill="url(#tajMarble)" stroke="#cbd5e1" strokeWidth="0.8" />
    </svg>
  );
}

const LANGUAGE_CARDS: Array<{
  code: SupportedLanguage;
  primary: string;
  secondary?: string;
  waveColor: string;
  selectedBorder: string;
}> = [
  {
    code: 'ta',
    primary: 'தமிழ்',
    secondary: 'Tamil',
    waveColor: 'bg-teal-500',
    selectedBorder: 'border-teal-400 bg-gradient-to-b from-teal-50/90 to-cyan-50/85 ring-2 ring-teal-400/70',
  },
  {
    code: 'en',
    primary: 'English',
    waveColor: 'bg-cyan-500',
    selectedBorder: 'border-cyan-400 bg-gradient-to-b from-cyan-50/90 to-sky-50/85 ring-2 ring-cyan-400/70',
  },
  {
    code: 'hi',
    primary: 'हिन्दी',
    secondary: 'Hindi',
    waveColor: 'bg-indigo-500',
    selectedBorder: 'border-indigo-400 bg-gradient-to-b from-indigo-50/90 to-purple-50/85 ring-2 ring-indigo-400/70',
  },
];

const CARD_WAVE_BARS = [0.45, 0.8, 1, 0.65, 0.9, 0.5];
const SIDE_WAVE_BARS = [0.35, 0.7, 1, 0.6, 0.85, 0.45, 0.75, 0.4];

export function LanguageOnboarding({
  onGrantVoiceAuthorization,
  onLanguageSelected,
}: LanguageOnboardingProps) {
  const [voiceState, setVoiceState] = useState<OnboardingVoiceState>('idle');
  const [selectedPreview, setSelectedPreview] = useState<SupportedLanguage | null>(null);
  const [activeGreetingLang, setActiveGreetingLang] = useState<SupportedLanguage>('ta');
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
    setActiveGreetingLang(GREETING_STEPS[0].language);
    setActiveGreeting(GREETING_STEPS[0].text);
    setVoiceState('speaking');
    setStatusMessage('Playing multilingual welcome greeting...');
    console.info('[LanguageOnboarding] Initiating sequential Tamil/English/Hindi greetings');

    cancelSequenceRef.current = speakSequence(GREETING_STEPS, {
      onStepStart: (step) => {
        if (isMountedRef.current) {
          setActiveGreetingLang(step.language);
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
            {HEADING_BY_LANG[activeGreetingLang]}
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
          <div className="mt-6 grid w-full max-w-xl grid-cols-1 gap-3.5 sm:grid-cols-3">
            {LANGUAGE_CARDS.map((card) => {
              const isSelected = selectedPreview === card.code;
              const isActiveCard = isSpeaking && activeGreetingLang === card.code;
              return (
                <button
                  key={card.code}
                  type="button"
                  disabled={isConfirming}
                  onClick={() => confirmAndContinue(card.code)}
                  className={`relative flex flex-row items-center justify-between gap-3 rounded-3xl border px-4 py-4 text-left shadow-[0_14px_30px_-14px_rgba(15,23,42,0.16)] backdrop-blur-xl transition-all hover:-translate-y-0.5 hover:shadow-[0_18px_36px_-12px_rgba(13,148,136,0.28)] sm:flex-col sm:py-5 sm:text-center ${
                    isSelected
                      ? card.selectedBorder
                      : isActiveCard
                        ? 'border-teal-300/90 bg-white/85 ring-2 ring-teal-300/60'
                        : 'border-white/90 bg-white/70 hover:border-teal-200 hover:bg-white/85'
                  }`}
                >
                  {isSelected && (
                    <span className="absolute right-3 top-3 flex h-6 w-6 items-center justify-center rounded-full bg-teal-600 text-white shadow-sm">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" aria-hidden="true" />
                    </span>
                  )}
                  <LandmarkIcon code={card.code} />
                  <div>
                    <span className="block text-lg font-extrabold text-slate-900">
                      {card.primary}
                    </span>
                    {card.secondary && (
                      <span className="block text-xs font-semibold text-slate-500">
                        {card.secondary}
                      </span>
                    )}
                  </div>
                  <div className="flex h-5 items-center gap-1" aria-hidden="true">
                    {CARD_WAVE_BARS.map((height, idx) => (
                      <span
                        key={idx}
                        className={`w-1 rounded-full ${card.waveColor} ${
                          isSelected || isActiveCard ? 'animate-wave-bar opacity-95' : 'opacity-80'
                        }`}
                        style={{
                          height: `${Math.round(height * 16)}px`,
                          animationDelay: `${idx * 80}ms`,
                        }}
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
