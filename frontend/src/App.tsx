import { useCallback, useEffect, useRef, useState } from 'react';
import { AppShell } from './components/AppShell';
import { LanguageOnboarding } from './components/LanguageOnboarding';
import { WelcomeSplash } from './components/WelcomeSplash';
import {
  detectGlobalVoiceCommand,
  detectNavigationIntent,
  isBrowserSpeechSupported,
  speakText,
  startVoiceCapture,
  stopSpeaking,
  stopVoiceCapture,
} from './modules/speech/voiceEngine';
import { AppointmentsScreen } from './screens/AppointmentsScreen';
import { FollowUpScreen } from './screens/FollowUpScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PrescriptionScreen } from './screens/PrescriptionScreen';
import { RemindersScreen } from './screens/RemindersScreen';
import { TranslationScreen } from './screens/TranslationScreen';
import {
  checkBackendHealth,
  fetchSessionBookings,
  type AppointmentRecord,
  type PrescriptionMedicine,
} from './services/api';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from './types/language';
import type { ScreenId } from './types/navigation';

const LANGUAGE_STORAGE_KEY = 'nalam_preferred_language';
const VOICE_AUTH_STORAGE_KEY = 'nalam_voice_authorized';
const REMINDERS_STORAGE_KEY = 'nalam_saved_reminders';
const ARCHIVED_REMINDERS_STORAGE_KEY = 'nalam_archived_reminders';

function getSavedReminders(): PrescriptionMedicine[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as PrescriptionMedicine[]) : [];
  } catch {
    return [];
  }
}

const DASHBOARD_GREETING: Record<SupportedLanguage, string> = {
  ta: 'வணக்கம்! இன்று நான் உங்களுக்கு எப்படி உதவலாம்?',
  en: 'Welcome! How can I help you today?',
  hi: 'नमस्ते! आज मैं आपकी कैसे मदद कर सकता हूँ?',
};

function getSavedLanguage(): SupportedLanguage | null {
  if (typeof window === 'undefined') return null;
  const stored = window.localStorage.getItem(LANGUAGE_STORAGE_KEY);
  if (stored === 'ta' || stored === 'en' || stored === 'hi') {
    return stored;
  }
  return null;
}

function getSavedVoiceAuth(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(VOICE_AUTH_STORAGE_KEY) === 'true';
}

export function App() {
  const [savedLanguage] = useState<SupportedLanguage | null>(() => getSavedLanguage());
  const [appPhase, setAppPhase] = useState<'splash' | 'onboarding' | 'dashboard'>('splash');
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [language, setLanguage] = useState<SupportedLanguage>(() => savedLanguage || 'en');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>(
    'checking'
  );
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [isConversationActive, setIsConversationActive] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [appointmentQuery, setAppointmentQuery] = useState('');
  const [bookings, setBookings] = useState<AppointmentRecord[]>([]);
  const [bookingsLoading, setBookingsLoading] = useState(false);
  const [bookingsError, setBookingsError] = useState('');
  const [isPrescriptionVerified, setIsPrescriptionVerified] = useState(
    () => getSavedReminders().length > 0
  );
  const [savedReminders, setSavedReminders] = useState<PrescriptionMedicine[]>(() =>
    getSavedReminders()
  );

  const handleSaveVerifiedReminders = useCallback(
    (medicines: PrescriptionMedicine[]): { addedCount: number; totalCount: number } => {
      if (medicines.length === 0) {
        return { addedCount: 0, totalCount: savedReminders.length };
      }

      // Deduplicate the new verified prescription schedule
      const seenKeys = new Set<string>();
      const nextSchedule: PrescriptionMedicine[] = [];
      for (const med of medicines) {
        const key = `${med.name.trim().toLowerCase()}|${(med.strength || '').trim().toLowerCase()}|${med.timing.trim().toLowerCase()}`;
        if (!seenKeys.has(key)) {
          seenKeys.add(key);
          nextSchedule.push(med);
        }
      }

      try {
        if (typeof window !== 'undefined') {
          const prevRaw = window.localStorage.getItem(REMINDERS_STORAGE_KEY);
          const prevList = prevRaw ? (JSON.parse(prevRaw) as PrescriptionMedicine[]) : [];
          if (Array.isArray(prevList) && prevList.length > 0) {
            const rawArchive = window.localStorage.getItem(ARCHIVED_REMINDERS_STORAGE_KEY);
            const existingArchive = rawArchive ? (JSON.parse(rawArchive) as unknown[]) : [];
            const nextArchive = [
              { archivedAt: new Date().toISOString(), medicines: prevList },
              ...(Array.isArray(existingArchive) ? existingArchive.slice(0, 9) : []),
            ];
            window.localStorage.setItem(
              ARCHIVED_REMINDERS_STORAGE_KEY,
              JSON.stringify(nextArchive)
            );
          }
          window.localStorage.setItem(REMINDERS_STORAGE_KEY, JSON.stringify(nextSchedule));
        }
        setIsPrescriptionVerified(true);
        setSavedReminders(nextSchedule);
        return { addedCount: nextSchedule.length, totalCount: nextSchedule.length };
      } catch {
        // Preserve previous active schedule if saving fails
        return { addedCount: 0, totalCount: savedReminders.length };
      }
    },
    [savedReminders.length]
  );

  const hasGreetedDashboardRef = useRef(false);
  const isConversationActiveRef = useRef(false);
  const isVoiceAuthorizedRef = useRef(getSavedVoiceAuth());
  const previousScreenRef = useRef<ScreenId>('home');
  const speakAndListenRef = useRef<
    (text: string, speakLang: SupportedLanguage, onNextTranscript?: (spokenText: string) => void) => void
  >(() => {});
  const routeHomeIntentRef = useRef<(spokenText: string) => void>(() => {});
  const lastSpokenRef = useRef<{
    text: string;
    lang: SupportedLanguage;
    onNext?: (spokenText: string) => void;
  } | null>(null);

  useEffect(() => {
    isConversationActiveRef.current = isConversationActive;
  }, [isConversationActive]);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !navigator.permissions?.query) return;
    navigator.permissions
      .query({ name: 'microphone' as PermissionName })
      .then((status) => {
        if (status.state === 'granted') {
          isVoiceAuthorizedRef.current = true;
          window.localStorage.setItem(VOICE_AUTH_STORAGE_KEY, 'true');
        }
      })
      .catch(() => {
        // Permissions API not supported for microphone in this browser
      });
  }, []);

  useEffect(() => {
    let mounted = true;
    checkBackendHealth()
      .then(() => {
        if (mounted) setBackendStatus('connected');
      })
      .catch(() => {
        if (mounted) setBackendStatus('offline');
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadBookings = useCallback(async () => {
    setBookingsLoading(true);
    setBookingsError('');
    try {
      const list = await fetchSessionBookings();
      setBookings(list);
    } catch (error) {
      setBookingsError(error instanceof Error ? error.message : 'Unable to load appointments.');
    } finally {
      setBookingsLoading(false);
    }
  }, []);

  useEffect(() => {
    if (appPhase === 'dashboard') {
      void loadBookings();
    }
  }, [appPhase, loadBookings]);

  const grantVoiceAuthorization = useCallback(() => {
    isVoiceAuthorizedRef.current = true;
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(VOICE_AUTH_STORAGE_KEY, 'true');
    }
  }, []);

  const navigateToScreen = useCallback(
    (nextScreen: ScreenId) => {
      if (nextScreen !== activeScreen) {
        previousScreenRef.current = activeScreen;
        setActiveScreen(nextScreen);
      }
    },
    [activeScreen]
  );

  const handleGlobalCommand = useCallback(
    (spokenText: string, onFallback?: (text: string) => void): boolean => {
      const cmd = detectGlobalVoiceCommand(spokenText);
      if (!cmd) return false;

      if (cmd.type === 'stop') {
        stopVoiceCapture();
        stopSpeaking();
        isConversationActiveRef.current = false;
        setIsConversationActive(false);
        setVoiceState('idle');
        return true;
      }

      if (cmd.type === 'go_home') {
        navigateToScreen('home');
        const homeMsg: Record<SupportedLanguage, string> = {
          en: 'Back on the home dashboard. How can I help you?',
          ta: 'முகப்புக்கு வந்துவிட்டோம். இன்று எப்படி உதவலாம்?',
          hi: 'होम डैशबोर्ड पर वापस आ गए हैं। मैं आपकी क्या मदद कर सकता हूँ?',
        };
        speakAndListenRef.current(homeMsg[language], language, routeHomeIntentRef.current);
        return true;
      }

      if (cmd.type === 'go_back') {
        const prev = previousScreenRef.current || 'home';
        navigateToScreen(prev);
        if (prev === 'home') {
          speakAndListenRef.current(
            DASHBOARD_GREETING[language],
            language,
            routeHomeIntentRef.current
          );
        }
        return true;
      }

      if (cmd.type === 'change_language') {
        if (cmd.language) {
          setLanguage(cmd.language);
          window.localStorage.setItem(LANGUAGE_STORAGE_KEY, cmd.language);
          const switchedByLang: Record<SupportedLanguage, string> = {
            ta: 'தமிழ் மொழி தேர்ந்தெடுக்கப்பட்டது. எப்படி உதவலாம்?',
            en: 'Language switched to English. How can I help you?',
            hi: 'हिंदी भाषा चुनी गई है। मैं आपकी क्या मदद कर सकता हूँ?',
          };
          speakAndListenRef.current(
            switchedByLang[cmd.language],
            cmd.language,
            routeHomeIntentRef.current
          );
        } else {
          setAppPhase('onboarding');
        }
        return true;
      }

      if (cmd.type === 'repeat' && lastSpokenRef.current) {
        const { text, lang, onNext } = lastSpokenRef.current;
        speakText(
          text,
          lang,
          () => setVoiceState('responding'),
          () => {
            setVoiceState('idle');
            if (onNext && isVoiceAuthorizedRef.current && isConversationActiveRef.current) {
              window.setTimeout(() => {
                if (!isConversationActiveRef.current || !isVoiceAuthorizedRef.current) return;
                setVoiceState('listening');
                startVoiceCapture(
                  lang,
                  (nextText) => {
                    setTranscript(nextText);
                    if (!handleGlobalCommand(nextText, onNext)) {
                      onNext(nextText);
                    }
                  },
                  (err) => {
                    setAssistantReply(err);
                    setVoiceState('error');
                  },
                  () => setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev)),
                  {
                    silenceTimeoutMs: 8000,
                    onInterimTranscript: (interim) => setTranscript(interim),
                    onTimeout: () => setVoiceState('idle'),
                  }
                );
              }, 80);
            }
          },
          {
            onBlocked: () => setVoiceState('idle'),
            onError: () => setVoiceState('idle'),
          }
        );
        return true;
      }

      if (cmd.type === 'help') {
        const helpByLang: Record<SupportedLanguage, string> = {
          en: 'I can help you book a hospital appointment, translate between doctor and patient, explain prescriptions, check medication reminders, or check follow-up visits.',
          ta: 'மருத்துவமனை பதிவு, மருத்துவர்-நோயாளி மொழிபெயர்ப்பு, மருந்து சீட்டு விளக்கம், மருந்து நினைவூட்டல் மற்றும் தொடர் சிகிச்சை ஆகியவற்றில் உதவ முடியும்.',
          hi: 'मैं अस्पताल अपॉइंटमेंट बुक करने, डॉक्टर-मरीज़ अनुवाद, पर्चा समझाने, दवा रिमाइंडर और फॉलो-अप में मदद कर सकता हूँ।',
        };
        setAssistantReply(helpByLang[language]);
        speakText(
          helpByLang[language],
          language,
          () => setVoiceState('responding'),
          () => {
            setVoiceState('idle');
            if (onFallback && isVoiceAuthorizedRef.current && isConversationActiveRef.current) {
              window.setTimeout(() => {
                if (!isConversationActiveRef.current || !isVoiceAuthorizedRef.current) return;
                setVoiceState('listening');
                startVoiceCapture(
                  language,
                  (nextText) => {
                    setTranscript(nextText);
                    if (!handleGlobalCommand(nextText, onFallback)) {
                      onFallback(nextText);
                    }
                  },
                  (err) => {
                    setAssistantReply(err);
                    setVoiceState('error');
                  },
                  () => setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev)),
                  {
                    silenceTimeoutMs: 8000,
                    onInterimTranscript: (interim) => setTranscript(interim),
                    onTimeout: () => setVoiceState('idle'),
                  }
                );
              }, 80);
            }
          },
          {
            onBlocked: () => setVoiceState('idle'),
            onError: () => setVoiceState('idle'),
          }
        );
        return true;
      }

      return false;
    },
    [language, navigateToScreen]
  );

  const triggerVoiceCapture = useCallback(
    (captureLang: SupportedLanguage, onResult: (text: string) => void) => {
      if (voiceState === 'listening') {
        stopVoiceCapture();
        setVoiceState('idle');
        return;
      }

      grantVoiceAuthorization();
      stopSpeaking();
      isConversationActiveRef.current = true;
      setIsConversationActive(true);
      setVoiceState('listening');
      startVoiceCapture(
        captureLang,
        (text) => {
          setTranscript(text);
          if (!handleGlobalCommand(text, onResult)) {
            onResult(text);
          }
        },
        (errMessage) => {
          setAssistantReply(errMessage);
          setVoiceState('error');
        },
        () => {
          setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
        },
        {
          silenceTimeoutMs: 8000,
          onInterimTranscript: (interim) => setTranscript(interim),
          onTimeout: () => setVoiceState('idle'),
        }
      );
    },
    [grantVoiceAuthorization, handleGlobalCommand, voiceState]
  );

  const speakAndListen = useCallback(
    (
      text: string,
      speakLang: SupportedLanguage,
      onNextTranscript?: (spokenText: string) => void
    ) => {
      stopVoiceCapture();
      lastSpokenRef.current = { text, lang: speakLang, onNext: onNextTranscript };
      setAssistantReply(text);
      setVoiceState('responding');

      speakText(
        text,
        speakLang,
        () => setVoiceState('responding'),
        () => {
          setVoiceState('idle');
          if (!onNextTranscript || !isConversationActiveRef.current || !isBrowserSpeechSupported()) {
            return;
          }

          // Auto-start recognition only if user/browser already authorized mic
          if (!isVoiceAuthorizedRef.current) {
            return;
          }

          window.setTimeout(() => {
            if (!isConversationActiveRef.current || !isVoiceAuthorizedRef.current) return;
            setVoiceState('listening');
            startVoiceCapture(
              speakLang,
              (nextText) => {
                setTranscript(nextText);
                if (!handleGlobalCommand(nextText, onNextTranscript)) {
                  onNextTranscript(nextText);
                }
              },
              (errMessage) => {
                setAssistantReply(errMessage);
                setVoiceState('error');
              },
              () => {
                setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
              },
              {
                silenceTimeoutMs: 8000,
                onInterimTranscript: (interim) => setTranscript(interim),
                onTimeout: () => setVoiceState('idle'),
              }
            );
          }, 80);
        },
        {
          onBlocked: () => {
            console.warn('[App] TTS autoplay blocked; waiting for user tap');
            setVoiceState('idle');
          },
          onError: () => {
            setVoiceState('idle');
          },
        }
      );
    },
    [handleGlobalCommand]
  );

  const routeHomeIntent = useCallback(
    (spokenText: string) => {
      const t0 = performance.now();
      setTranscript(spokenText);
      setVoiceState('processing');
      if (handleGlobalCommand(spokenText, routeHomeIntent)) {
        console.info(`[App] Global command handled in ${Math.round(performance.now() - t0)}ms`);
        return;
      }

      const target = detectNavigationIntent(spokenText);
      if (target) {
        console.info(
          `[App] Intent "${target}" matched in ${Math.round(performance.now() - t0)}ms`
        );
        if (target === 'appointments') {
          setAppointmentQuery(spokenText);
        }
        navigateToScreen(target);
        setVoiceState('idle');
        return;
      }

      const clarifyByLang: Record<SupportedLanguage, string> = {
        en: "I didn't catch a specific service. You can say book an appointment, doctor translation, prescription scan, medication reminders, or follow-up.",
        ta: 'புரியவில்லை. மருத்துவமனை பதிவு, மொழிபெயர்ப்பு, மருந்து சீட்டு, மருந்து நினைவூட்டல் அல்லது தொடர் சிகிச்சை என்று சொல்லுங்கள்.',
        hi: 'स्पष्ट नहीं हुआ। कृपया अस्पताल बुकिंग, डॉक्टर अनुवाद, पर्चा स्कैन, दवा रिमाइंडर या फॉलो-अप बोलें।',
      };
      speakAndListen(clarifyByLang[language], language, routeHomeIntent);
    },
    [handleGlobalCommand, language, navigateToScreen, speakAndListen]
  );

  const pauseConversation = useCallback(() => {
    stopVoiceCapture();
    stopSpeaking();
    isConversationActiveRef.current = false;
    setIsConversationActive(false);
    setVoiceState('idle');
  }, []);

  const stopConversation = useCallback(() => {
    stopVoiceCapture();
    stopSpeaking();
    isConversationActiveRef.current = false;
    setIsConversationActive(false);
    setVoiceState('idle');
    setTranscript('');
  }, []);

  const restartConversation = useCallback(() => {
    grantVoiceAuthorization();
    stopVoiceCapture();
    stopSpeaking();
    isConversationActiveRef.current = true;
    setIsConversationActive(true);
    setActiveScreen('home');
    setTranscript('');
    speakAndListen(DASHBOARD_GREETING[language], language, routeHomeIntent);
  }, [grantVoiceAuthorization, language, routeHomeIntent, speakAndListen]);

  useEffect(() => {
    speakAndListenRef.current = speakAndListen;
    routeHomeIntentRef.current = routeHomeIntent;
  }, [routeHomeIntent, speakAndListen]);

  useEffect(() => {
    if (appPhase !== 'dashboard' || hasGreetedDashboardRef.current) return;
    hasGreetedDashboardRef.current = true;
    isConversationActiveRef.current = true;
    setIsConversationActive(true);
    console.info('[App] Initiating dashboard greeting for language:', language);
    speakAndListen(DASHBOARD_GREETING[language], language, routeHomeIntent);
  }, [appPhase, language, routeHomeIntent, speakAndListen]);

  const handleLanguageChange = useCallback((nextLang: SupportedLanguage) => {
    setLanguage(nextLang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    }
  }, []);

  const handleSplashComplete = useCallback(() => {
    setAppPhase(savedLanguage ? 'dashboard' : 'onboarding');
  }, [savedLanguage]);

  const handleOnboardingComplete = useCallback(
    (selectedLang: SupportedLanguage) => {
      grantVoiceAuthorization();
      handleLanguageChange(selectedLang);
      hasGreetedDashboardRef.current = false;
      setAppPhase('dashboard');
    },
    [grantVoiceAuthorization, handleLanguageChange]
  );

  return (
    <>
      {appPhase === 'splash' && <WelcomeSplash onComplete={handleSplashComplete} />}

      {appPhase === 'onboarding' && (
        <LanguageOnboarding
          onGrantVoiceAuthorization={grantVoiceAuthorization}
          onLanguageSelected={handleOnboardingComplete}
        />
      )}

      {appPhase === 'dashboard' && (
        <AppShell
          activeScreen={activeScreen}
          language={language}
          backendStatus={backendStatus}
          onSelectScreen={(screen) => {
            stopVoiceCapture();
            stopSpeaking();
            navigateToScreen(screen);
          }}
          onSelectLanguage={handleLanguageChange}
        >
          {activeScreen === 'home' && (
            <HomeScreen
              language={language}
              voiceState={voiceState}
              transcript={transcript}
              assistantReply={assistantReply || WELCOME_COPY[language].greeting}
              isConversationActive={isConversationActive}
              bookings={bookings}
              bookingsLoading={bookingsLoading}
              bookingsError={bookingsError}
              onMicClick={() => triggerVoiceCapture(language, routeHomeIntent)}
              onPauseVoice={pauseConversation}
              onStopVoice={stopConversation}
              onRestartVoice={restartConversation}
              onTextSubmit={(text) => {
                grantVoiceAuthorization();
                isConversationActiveRef.current = true;
                setIsConversationActive(true);
                routeHomeIntent(text);
              }}
              onViewBookings={() => navigateToScreen('followups')}
            />
          )}

          {activeScreen === 'appointments' && (
            <AppointmentsScreen
              language={language}
              initialQuery={appointmentQuery}
              voiceState={voiceState}
              isConversationActive={isConversationActive}
              onRequestMic={(cb) => triggerVoiceCapture(language, cb)}
              onSpeakAndListen={speakAndListen}
              onPauseVoice={pauseConversation}
              onStopVoice={stopConversation}
              onBookingConfirmed={(newBooking) => {
                setBookings((prev) => {
                  const deduped = prev.filter(
                    (b) => b.bookingReference !== newBooking.bookingReference
                  );
                  return [newBooking, ...deduped];
                });
                void loadBookings();
              }}
              onReturnHome={() => navigateToScreen('home')}
            />
          )}

          {activeScreen === 'translation' && (
            <TranslationScreen
              language={language}
              onRequestVoice={triggerVoiceCapture}
              onSpeakAndListen={speakAndListen}
            />
          )}

          {activeScreen === 'prescription' && (
            <PrescriptionScreen
              language={language}
              voiceState={voiceState}
              isVerified={isPrescriptionVerified}
              hasActiveSchedule={savedReminders.length > 0}
              onVerifySchedule={() => setIsPrescriptionVerified(true)}
              onSaveToReminders={handleSaveVerifiedReminders}
              onRequestMic={(cb) => triggerVoiceCapture(language, cb)}
              onSpeakAndListen={speakAndListen}
            />
          )}

          {activeScreen === 'reminders' && (
            <RemindersScreen
              language={language}
              voiceState={voiceState}
              isVerified={isPrescriptionVerified}
              savedReminders={savedReminders}
              onGoToPrescription={() => navigateToScreen('prescription')}
              onRequestVoice={triggerVoiceCapture}
              onSpeakAndListen={speakAndListen}
            />
          )}

          {activeScreen === 'followups' && (
            <FollowUpScreen
              language={language}
              voiceState={voiceState}
              bookings={bookings}
              onGoToAppointments={() => navigateToScreen('appointments')}
              onRequestVoice={triggerVoiceCapture}
              onSpeakAndListen={speakAndListen}
            />
          )}
        </AppShell>
      )}
    </>
  );
}

export default App;
