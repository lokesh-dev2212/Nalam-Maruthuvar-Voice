import { useEffect, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import { BackendStatusBadge } from './components/BackendStatusBadge';
import { LanguageSelector } from './components/LanguageSelector';
import { MicrophoneButton } from './components/MicrophoneButton';
import { speechRecognizer } from './modules/speech/speechRecognition';
import { checkBackendHealth } from './services/api';
import { WELCOME_COPY, type SupportedLanguage } from './types/language';

export function App() {
  const [language, setLanguage] = useState<SupportedLanguage>('en');
  const [isMicActive, setIsMicActive] = useState(false);
  const [backendStatus, setBackendStatus] = useState<'checking' | 'connected' | 'offline'>(
    'checking'
  );

  const copy = WELCOME_COPY[language];

  useEffect(() => {
    let isMounted = true;

    checkBackendHealth()
      .then(() => {
        if (isMounted) {
          setBackendStatus('connected');
        }
      })
      .catch(() => {
        if (isMounted) {
          setBackendStatus('offline');
        }
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleToggleMic = async () => {
    if (isMicActive) {
      speechRecognizer.stopListening();
      setIsMicActive(false);
      return;
    }

    setIsMicActive(true);
    await speechRecognizer.startListening(language);
  };

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-to-b from-teal-50/70 via-slate-50 to-white px-4 py-10">
      <div className="flex w-full max-w-xl flex-col items-center gap-8 rounded-3xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-10">
        <header className="flex flex-col items-center text-center">
          <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
            <HeartPulse className="h-8 w-8" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {copy.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600 sm:text-base">{copy.subtitle}</p>
          <div className="mt-4">
            <BackendStatusBadge
              status={backendStatus}
              labels={{
                checking: copy.apiChecking,
                connected: copy.apiConnected,
                offline: copy.apiUnavailable,
              }}
            />
          </div>
        </header>

        <LanguageSelector
          selectedLanguage={language}
          label={copy.selectLanguage}
          onSelect={setLanguage}
        />

        <div className="w-full border-t border-slate-100 pt-6">
          <MicrophoneButton
            isActive={isMicActive}
            readyLabel={copy.micReady}
            activeLabel={copy.micListeningPlaceholder}
            hint={copy.micHint}
            onToggle={handleToggleMic}
          />
        </div>
      </div>
    </main>
  );
}

export default App;

