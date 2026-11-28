import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../types/language';

interface SpeechRecognitionEventLike {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

export function isBrowserSpeechSupported(): boolean {
  return typeof window !== 'undefined' && getSpeechRecognitionConstructor() !== null;
}

export function getSpeechLocale(language: SupportedLanguage): string {
  return SUPPORTED_LANGUAGES.find((item) => item.code === language)?.speechLocale || 'en-IN';
}

let activeRecognition: SpeechRecognitionInstance | null = null;

export function startVoiceCapture(
  language: SupportedLanguage,
  onTranscript: (text: string) => void,
  onError: (reason: string) => void,
  onEnd?: () => void
): boolean {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  if (!RecognitionCtor) {
    onError('Browser speech recognition is unavailable. Please use the text input.');
    return false;
  }

  try {
    if (activeRecognition) {
      activeRecognition.stop();
    }
    const recognition = new RecognitionCtor();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      const transcript = event.results?.[0]?.[0]?.transcript?.trim() || '';
      if (transcript) {
        onTranscript(transcript);
      } else {
        onError('No speech detected. Please try again or type your request.');
      }
    };

    recognition.onerror = (event: { error: string }) => {
      onError(`Microphone error: ${event.error}. You can use text input instead.`);
    };

    recognition.onend = () => {
      activeRecognition = null;
      onEnd?.();
    };

    activeRecognition = recognition;
    recognition.start();
    return true;
  } catch {
    onError('Unable to start microphone. Please use the text input fallback.');
    return false;
  }
}

export function stopVoiceCapture(): void {
  if (activeRecognition) {
    activeRecognition.stop();
    activeRecognition = null;
  }
}

export function speakText(
  text: string,
  language: SupportedLanguage,
  onStart?: () => void,
  onEnd?: () => void
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    onEnd?.();
    return;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = getSpeechLocale(language);
  utterance.rate = 0.95;
  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

