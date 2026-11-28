import { useEffect, useState } from 'react';
import { AppShell } from './components/AppShell';
import { ConsentBanner } from './components/ConsentBanner';
import {
  speakText,
  startVoiceCapture,
  stopVoiceCapture,
} from './modules/speech/voiceEngine';
import { AppointmentsScreen } from './screens/AppointmentsScreen';
import { FollowUpScreen } from './screens/FollowUpScreen';
import { HomeScreen } from './screens/HomeScreen';
import { PrescriptionScreen } from './screens/PrescriptionScreen';
import { RemindersScreen } from './screens/RemindersScreen';
import { TranslationScreen } from './screens/TranslationScreen';
import { checkBackendHealth, type AppointmentRecord } from './services/api';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from './types/language';
import type { ScreenId } from './types/navigation';

export function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('home');
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>(
    'checking'
  );
  const [voiceState, setVoiceState] = useState<VoiceState>('idle');
  const [transcript, setTranscript] = useState('');
  const [assistantReply, setAssistantReply] = useState('');
  const [appointmentQuery, setAppointmentQuery] = useState('');
  const [latestBooking, setLatestBooking] = useState<AppointmentRecord | null>(null);
  const [isPrescriptionVerified, setIsPrescriptionVerified] = useState(false);

  const [hasConsent, setHasConsent] = useState(false);
  const [showConsentModal, setShowConsentModal] = useState(false);
  const [pendingVoiceAction, setPendingVoiceAction] = useState<(() => void) | null>(null);

  const copy = WELCOME_COPY[language];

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

  const routeHomeIntent = (spokenText: string) => {
    setTranscript(spokenText);
    setVoiceState('processing');
    const lower = spokenText.toLowerCase();

    if (
      lower.includes('appointment') ||
      lower.includes('hospital') ||
      lower.includes('doctor') ||
      lower.includes('chennai') ||
      lower.includes('book') ||
      lower.includes('மருத்துவமனை') ||
      lower.includes('अस्पताल')
    ) {
      setAppointmentQuery(spokenText);
      setActiveScreen('appointments');
      setVoiceState('idle');
      return;
    }

    if (lower.includes('translat') || lower.includes('மொழி')) {
      setActiveScreen('translation');
      setVoiceState('idle');
      return;
    }

    if (lower.includes('prescription') || lower.includes('scan') || lower.includes('சீட்டு')) {
      setActiveScreen('prescription');
      setVoiceState('idle');
      return;
    }

    if (lower.includes('tablet') || lower.includes('medicine') || lower.includes('மருந்து')) {
      setActiveScreen('reminders');
      setVoiceState('idle');
      return;
    }

    if (lower.includes('follow') || lower.includes('next') || lower.includes('eppo')) {
      setActiveScreen('followups');
      setVoiceState('idle');
      return;
    }

    const fallbackReplyByLang: Record<SupportedLanguage, string> = {
      en: 'Try saying "Book appointment in Chennai" or choose a healthcare feature below.',
      ta: '"சென்னையில் appointment பதிவு செய்" என்று சொல்லுங்கள் அல்லது கீழே உள்ள விருப்பத்தைத் தேர்ந்தெடுக்கவும்.',
      hi: '"चेन्नई में अपॉइंटमेंट बुक करें" बोलें या नीचे दी गई सेवा चुनें।',
    };

    const reply = fallbackReplyByLang[language];
    setAssistantReply(reply);
    setVoiceState('responding');
    speakText(
      reply,
      language,
      () => setVoiceState('responding'),
      () => setVoiceState('idle')
    );
  };

  const runWithConsent = (action: () => void) => {
    if (hasConsent) {
      action();
      return;
    }
    setPendingVoiceAction(() => action);
    setShowConsentModal(true);
  };

  const triggerVoiceCapture = (
    captureLang: SupportedLanguage,
    onResult: (text: string) => void
  ) => {
    if (voiceState === 'listening') {
      stopVoiceCapture();
      setVoiceState('idle');
      return;
    }

    runWithConsent(() => {
      setVoiceState('listening');
      startVoiceCapture(
        captureLang,
        (text) => {
          onResult(text);
        },
        (errMessage) => {
          setAssistantReply(errMessage);
          setVoiceState('error');
        },
        () => {
          setVoiceState((prev) => (prev === 'listening' ? 'idle' : prev));
        }
      );
    });
  };

  return (
    <>
      <AppShell
        activeScreen={activeScreen}
        language={language}
        backendStatus={backendStatus}
        onSelectScreen={setActiveScreen}
        onSelectLanguage={setLanguage}
      >
        {activeScreen === 'home' && (
          <HomeScreen
            language={language}
            voiceState={voiceState}
            transcript={transcript}
            assistantReply={assistantReply}
            onSelectLanguage={setLanguage}
            onMicClick={() => triggerVoiceCapture(language, routeHomeIntent)}
            onTextSubmit={routeHomeIntent}
            onNavigate={setActiveScreen}
          />
        )}

        {activeScreen === 'appointments' && (
          <AppointmentsScreen
            language={language}
            initialQuery={appointmentQuery}
            voiceState={voiceState}
            hasConsent={hasConsent}
            onRequestMic={(cb) => triggerVoiceCapture(language, cb)}
            onBookingConfirmed={setLatestBooking}
          />
        )}

        {activeScreen === 'translation' && (
          <TranslationScreen onRequestVoice={triggerVoiceCapture} />
        )}

        {activeScreen === 'prescription' && (
          <PrescriptionScreen
            language={language}
            isVerified={isPrescriptionVerified}
            onVerifySchedule={() => setIsPrescriptionVerified(true)}
          />
        )}

        {activeScreen === 'reminders' && (
          <RemindersScreen
            language={language}
            isVerified={isPrescriptionVerified}
            onGoToPrescription={() => setActiveScreen('prescription')}
            onRequestVoice={triggerVoiceCapture}
          />
        )}

        {activeScreen === 'followups' && (
          <FollowUpScreen
            language={language}
            latestBooking={latestBooking}
            onRequestVoice={triggerVoiceCapture}
          />
        )}
      </AppShell>

      {showConsentModal && (
        <ConsentBanner
          title={copy.consentTitle}
          body={copy.consentBody}
          acceptLabel={copy.consentAccept}
          declineLabel={copy.consentDecline}
          onAccept={() => {
            setHasConsent(true);
            setShowConsentModal(false);
            const action = pendingVoiceAction;
            setPendingVoiceAction(null);
            action?.();
          }}
          onDecline={() => {
            setShowConsentModal(false);
            setPendingVoiceAction(null);
            setVoiceState('idle');
          }}
        />
      )}
    </>
  );
}

export default App;
