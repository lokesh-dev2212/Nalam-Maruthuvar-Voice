import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../types/language';
import type { ScreenId } from '../../types/navigation';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal?: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex?: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onspeechstart: (() => void) | null;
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

// Warm up browser voice list at module load so selectBestVoice() is synchronous
// and never breaks user-gesture activation with an async await.
let voicesLoggedOnce = false;
if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  const logVoices = () => {
    const list = window.speechSynthesis.getVoices();
    if (list.length > 0 && !voicesLoggedOnce) {
      voicesLoggedOnce = true;
      console.info(
        `[VoiceEngine] Loaded ${list.length} browser TTS voices (ta=${list.some((v) => v.lang.toLowerCase().startsWith('ta'))}, en=${list.some((v) => v.lang.toLowerCase().startsWith('en'))}, hi=${list.some((v) => v.lang.toLowerCase().startsWith('hi'))})`
      );
    }
  };
  logVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', logVoices);
}

function selectBestVoice(locale: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (voices.length === 0) return null;

  const exact = voices.find((v) => v.lang.toLowerCase() === locale.toLowerCase());
  if (exact) return exact;

  const base = locale.split('-')[0].toLowerCase();
  const langMatch = voices.find((v) => v.lang.toLowerCase().startsWith(base));
  if (langMatch) return langMatch;

  return null;
}

let activeRecognition: SpeechRecognitionInstance | null = null;
let activeSilenceTimer: number | null = null;
let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeSpeakStartTimer: number | null = null;
let activeSpeakMaxTimer: number | null = null;
let activeSpeakQueueTimer: number | null = null;
let lastCancelAtMs = 0;

function cancelSynthesisSafe() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    lastCancelAtMs = performance.now();
    window.speechSynthesis.cancel();
  }
}

export interface VoiceCaptureOptions {
  silenceTimeoutMs?: number;
  onTimeout?: () => void;
  onInterimTranscript?: (text: string) => void;
}

export interface SpeakTextOptions {
  onBlocked?: () => void;
  onError?: (reason: string) => void;
}

function clearSilenceTimer() {
  if (activeSilenceTimer !== null) {
    window.clearTimeout(activeSilenceTimer);
    activeSilenceTimer = null;
  }
}

function clearSpeakTimers() {
  if (activeSpeakStartTimer !== null) {
    window.clearTimeout(activeSpeakStartTimer);
    activeSpeakStartTimer = null;
  }
  if (activeSpeakMaxTimer !== null) {
    window.clearTimeout(activeSpeakMaxTimer);
    activeSpeakMaxTimer = null;
  }
  if (activeSpeakQueueTimer !== null) {
    window.clearTimeout(activeSpeakQueueTimer);
    activeSpeakQueueTimer = null;
  }
}

export function startVoiceCapture(
  language: SupportedLanguage,
  onTranscript: (text: string) => void,
  onError: (reason: string) => void,
  onEnd?: () => void,
  options?: VoiceCaptureOptions
): boolean {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  if (!RecognitionCtor) {
    onError('Browser speech recognition is unavailable. Please use the text input.');
    return false;
  }

  // Never open the microphone while TTS is actively speaking
  if (typeof window !== 'undefined' && 'speechSynthesis' in window && window.speechSynthesis.speaking) {
    window.speechSynthesis.cancel();
  }

  try {
    clearSilenceTimer();
    if (activeRecognition) {
      activeRecognition.onspeechstart = null;
      activeRecognition.onend = null;
      activeRecognition.onerror = null;
      activeRecognition.onresult = null;
      activeRecognition.stop();
      activeRecognition = null;
    }

    const recognition = new RecognitionCtor();
    recognition.lang = getSpeechLocale(language);
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    const captureStartMs = performance.now();
    let settled = false;
    const timeoutMs = options?.silenceTimeoutMs ?? 8000;

    activeSilenceTimer = window.setTimeout(() => {
      if (settled) return;
      settled = true;
      clearSilenceTimer();
      console.info('[VoiceEngine] Recognition silence timeout (8s)');
      try {
        recognition.stop();
      } catch {
        // Ignore stop errors
      }
      activeRecognition = null;
      options?.onTimeout?.();
      onEnd?.();
    }, timeoutMs);

    // Do not interrupt active speech once the user starts speaking
    recognition.onspeechstart = () => {
      console.info('[VoiceEngine] Speech detected, clearing silence timer');
      clearSilenceTimer();
    };

    recognition.onresult = (event: SpeechRecognitionEventLike) => {
      if (settled) return;

      let finalTranscript = '';
      let interimTranscript = '';
      const totalResults = event.results?.length ?? 0;

      for (let i = 0; i < totalResults; i += 1) {
        const result = event.results[i];
        const text = result?.[0]?.transcript || '';
        if (result?.isFinal) {
          finalTranscript += text;
        } else {
          interimTranscript += text;
        }
      }

      const trimmedInterim = interimTranscript.trim();
      if (trimmedInterim) {
        clearSilenceTimer();
        options?.onInterimTranscript?.(trimmedInterim);
      }

      const trimmedFinal = finalTranscript.trim();
      if (trimmedFinal) {
        settled = true;
        clearSilenceTimer();
        const elapsedMs = Math.round(performance.now() - captureStartMs);
        console.info(`[VoiceEngine] Final recognition result (${elapsedMs}ms):`, trimmedFinal);
        try {
          recognition.stop();
        } catch {
          // Ignore stop errors
        }
        if (activeRecognition === recognition) {
          activeRecognition = null;
        }
        onTranscript(trimmedFinal);
      }
    };

    recognition.onerror = (event: { error: string }) => {
      if (settled) return;
      settled = true;
      clearSilenceTimer();
      activeRecognition = null;
      console.warn('[VoiceEngine] Recognition error:', event.error);
      if (event.error === 'no-speech' || event.error === 'aborted') {
        options?.onTimeout?.();
      } else {
        onError(`Microphone error: ${event.error}. You can use text input instead.`);
      }
    };

    recognition.onend = () => {
      clearSilenceTimer();
      if (activeRecognition === recognition) {
        activeRecognition = null;
      }
      if (!settled) {
        settled = true;
        options?.onTimeout?.();
      }
      onEnd?.();
    };

    activeRecognition = recognition;
    console.info('[VoiceEngine] Starting recognition with locale:', recognition.lang);
    recognition.start();
    return true;
  } catch {
    clearSilenceTimer();
    onError('Unable to start microphone. Please use the text input fallback.');
    return false;
  }
}

export function stopVoiceCapture(): void {
  clearSilenceTimer();
  if (activeRecognition) {
    try {
      activeRecognition.onspeechstart = null;
      activeRecognition.onend = null;
      activeRecognition.onerror = null;
      activeRecognition.onresult = null;
      activeRecognition.stop();
    } catch {
      // Ignore
    }
    activeRecognition = null;
  }
}

export function speakText(
  text: string,
  language: SupportedLanguage,
  onStart?: () => void,
  onEnd?: () => void,
  options?: SpeakTextOptions
): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || !text.trim()) {
    console.warn('[VoiceEngine] speechSynthesis unavailable or empty text');
    options?.onError?.('tts-unavailable');
    return;
  }

  // Always stop mic capture before speaking to avoid self-capture
  stopVoiceCapture();
  clearSpeakTimers();

  const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  const recentlyCancelled = performance.now() - lastCancelAtMs < 80;
  if (wasSpeaking) {
    cancelSynthesisSafe();
  }

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = getSpeechLocale(language);
  utterance.rate = 0.96;
  const matchedVoice = selectBestVoice(utterance.lang);
  if (matchedVoice) {
    utterance.voice = matchedVoice;
  }
  activeUtterance = utterance;

  const t0 = performance.now();
  let started = false;
  let settled = false;

  const completeSuccess = () => {
    if (settled) return;
    settled = true;
    clearSpeakTimers();
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    console.info(
      `[VoiceEngine] TTS completed (${Math.round(performance.now() - t0)}ms) for locale:`,
      utterance.lang
    );
    onEnd?.();
  };

  const failPlayback = (reason: string, blocked = false) => {
    if (settled) return;
    settled = true;
    clearSpeakTimers();
    if (activeUtterance === utterance) {
      activeUtterance = null;
    }
    console.warn(`[VoiceEngine] TTS did not play (${reason}) for locale:`, utterance.lang);
    if (blocked) {
      options?.onBlocked?.();
    } else {
      options?.onError?.(reason);
    }
  };

  utterance.onstart = () => {
    if (settled || activeUtterance !== utterance) return;
    started = true;
    if (activeSpeakStartTimer !== null) {
      window.clearTimeout(activeSpeakStartTimer);
      activeSpeakStartTimer = null;
    }
    // Safety cap only after speech has actually started
    const maxMs = Math.max(6000, Math.min(18000, text.length * 130));
    activeSpeakMaxTimer = window.setTimeout(completeSuccess, maxMs);
    console.info(
      `[VoiceEngine] TTS started (${Math.round(performance.now() - t0)}ms) for locale:`,
      utterance.lang
    );
    onStart?.();
  };

  utterance.onend = () => {
    if (activeUtterance !== utterance && !started) return;
    completeSuccess();
  };

  utterance.onerror = (event) => {
    const err = event.error || 'synthesis-error';
    if (err === 'interrupted' || err === 'canceled') {
      // Intentionally cancelled for a newer utterance or stop()
      settled = true;
      clearSpeakTimers();
      if (activeUtterance === utterance) {
        activeUtterance = null;
      }
      return;
    }
    const isBlocked = err === 'not-allowed';
    failPlayback(err, isBlocked);
  };

  const issueSpeak = () => {
    if (settled || activeUtterance !== utterance) return;
    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore resume errors
    }
    console.info(
      '[VoiceEngine] Speaking TTS synchronously:',
      utterance.lang,
      matchedVoice ? `voice=${matchedVoice.name}` : 'default-voice',
      text
    );
    window.speechSynthesis.speak(utterance);

    // Detect silent browser block / stalled synthesis start without treating it as success
    activeSpeakStartTimer = window.setTimeout(() => {
      if (
        !started &&
        !settled &&
        activeUtterance === utterance &&
        !window.speechSynthesis.speaking &&
        !window.speechSynthesis.pending
      ) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        failPlayback('autoplay-blocked-or-silent', true);
      }
    }, 1200);
  };

  if (wasSpeaking || recentlyCancelled) {
    activeSpeakQueueTimer = window.setTimeout(issueSpeak, 60);
  } else {
    issueSpeak();
  }
}

export function stopSpeaking(): void {
  clearSpeakTimers();
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      cancelSynthesisSafe();
    }
  }
}

export interface SpeechSequenceStep {
  text: string;
  language: SupportedLanguage;
}

/**
 * Plays a sequence of utterances in order, returning a cancel function.
 * Calls onBlocked if the browser blocks automatic audio playback.
 */
export function speakSequence(
  steps: SpeechSequenceStep[],
  callbacks: {
    onStepStart?: (step: SpeechSequenceStep, index: number) => void;
    onComplete?: () => void;
    onBlocked?: () => void;
  }
): () => void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || steps.length === 0) {
    callbacks.onBlocked?.();
    return () => {};
  }

  stopVoiceCapture();

  let cancelled = false;
  let anyStepStarted = false;
  let activeBlockTimer: number | null = null;
  let activeQueueTimer: number | null = null;

  const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
  const recentlyCancelled = performance.now() - lastCancelAtMs < 80;
  if (wasSpeaking) {
    cancelSynthesisSafe();
  }

  const clearSeqTimers = () => {
    if (activeBlockTimer !== null) {
      window.clearTimeout(activeBlockTimer);
      activeBlockTimer = null;
    }
    if (activeQueueTimer !== null) {
      window.clearTimeout(activeQueueTimer);
      activeQueueTimer = null;
    }
  };

  const playIndex = (index: number) => {
    if (cancelled) return;
    if (index >= steps.length) {
      activeUtterance = null;
      if (!anyStepStarted) {
        console.warn('[VoiceEngine] Greeting sequence had no audible steps');
        callbacks.onBlocked?.();
        return;
      }
      console.info('[VoiceEngine] Greeting sequence completed');
      callbacks.onComplete?.();
      return;
    }

    const step = steps[index];
    const utterance = new SpeechSynthesisUtterance(step.text);
    utterance.lang = getSpeechLocale(step.language);
    utterance.rate = 0.96;
    const matchedVoice = selectBestVoice(utterance.lang);
    if (matchedVoice) {
      utterance.voice = matchedVoice;
    }
    activeUtterance = utterance;

    let started = false;
    activeBlockTimer = window.setTimeout(() => {
      if (
        !started &&
        !cancelled &&
        index === 0 &&
        !window.speechSynthesis.speaking &&
        !window.speechSynthesis.pending
      ) {
        console.warn('[VoiceEngine] Greeting autoplay blocked or silent');
        cancelled = true;
        activeUtterance = null;
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore
        }
        callbacks.onBlocked?.();
      }
    }, 1200);

    utterance.onstart = () => {
      started = true;
      anyStepStarted = true;
      if (activeBlockTimer !== null) {
        window.clearTimeout(activeBlockTimer);
        activeBlockTimer = null;
      }
      console.info('[VoiceEngine] Greeting step started:', utterance.lang);
      if (!cancelled) {
        callbacks.onStepStart?.(step, index);
      }
    };

    utterance.onend = () => {
      if (activeBlockTimer !== null) {
        window.clearTimeout(activeBlockTimer);
        activeBlockTimer = null;
      }
      console.info('[VoiceEngine] Greeting step completed:', utterance.lang);
      if (!cancelled) {
        playIndex(index + 1);
      }
    };

    utterance.onerror = (event) => {
      if (activeBlockTimer !== null) {
        window.clearTimeout(activeBlockTimer);
        activeBlockTimer = null;
      }
      const err = event.error || 'synthesis-error';
      console.warn('[VoiceEngine] Greeting step error:', utterance.lang, err);
      if (cancelled || err === 'interrupted' || err === 'canceled') return;

      if (err === 'not-allowed' && index === 0) {
        cancelled = true;
        activeUtterance = null;
        callbacks.onBlocked?.();
      } else {
        playIndex(index + 1);
      }
    };

    try {
      window.speechSynthesis.resume();
    } catch {
      // Ignore
    }
    console.info(
      '[VoiceEngine] Queuing greeting step synchronously:',
      utterance.lang,
      matchedVoice ? `voice=${matchedVoice.name}` : 'default-voice'
    );
    window.speechSynthesis.speak(utterance);
  };

  if (wasSpeaking) {
    activeQueueTimer = window.setTimeout(() => {
      if (!cancelled) playIndex(0);
    }, 60);
  } else {
    playIndex(0);
  }

  return () => {
    cancelled = true;
    clearSeqTimers();
    activeUtterance = null;
    if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
      console.info('[VoiceEngine] Greeting sequence cancelled');
      window.speechSynthesis.cancel();
    }
  };
}

export function detectSpokenLanguage(transcript: string): SupportedLanguage | null {
  const normalized = transcript.trim().toLowerCase();
  if (!normalized) return null;

  if (
    normalized.includes('tamil') ||
    normalized.includes('thamizh') ||
    normalized.includes('தமிழ்') ||
    normalized.includes('pesunga')
  ) {
    return 'ta';
  }

  if (
    normalized.includes('hindi') ||
    normalized.includes('हिंदी') ||
    normalized.includes('हिन्दी') ||
    normalized.includes('baat karo')
  ) {
    return 'hi';
  }

  if (
    normalized.includes('english') ||
    normalized.includes('ஆங்கிலம்') ||
    normalized.includes('अंग्रेजी')
  ) {
    return 'en';
  }

  return null;
}

export function detectNavigationIntent(transcript: string): ScreenId | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  if (
    lower.includes('appointment') ||
    lower.includes('hospital') ||
    lower.includes('book') ||
    lower.includes('chennai') ||
    lower.includes('apollo') ||
    lower.includes('miot') ||
    lower.includes('cardiology') ||
    lower.includes('ortho') ||
    lower.includes('general') ||
    lower.includes('மருத்துவமனை') ||
    lower.includes('பதிவு') ||
    lower.includes('अस्पताल') ||
    lower.includes('अपॉइंटमेंट')
  ) {
    return 'appointments';
  }

  if (
    lower.includes('translat') ||
    lower.includes('consult') ||
    lower.includes('மொழிபெயர்ப்பு') ||
    lower.includes('உரையாடல்') ||
    lower.includes('अनुवाद')
  ) {
    return 'translation';
  }

  if (
    lower.includes('prescription') ||
    lower.includes('scan') ||
    lower.includes('rx') ||
    lower.includes('சீட்டு') ||
    lower.includes('पर्चा')
  ) {
    return 'prescription';
  }

  if (
    lower.includes('tablet') ||
    lower.includes('medicine') ||
    lower.includes('pill') ||
    lower.includes('reminder') ||
    lower.includes('podanum') ||
    lower.includes('மாத்திரை') ||
    lower.includes('மருந்து') ||
    lower.includes('दवा') ||
    lower.includes('गोली')
  ) {
    return 'reminders';
  }

  if (
    lower.includes('follow') ||
    lower.includes('next visit') ||
    lower.includes('eppo') ||
    lower.includes('தொடர்') ||
    lower.includes('अगला')
  ) {
    return 'followups';
  }

  return null;
}

export type GlobalVoiceCommand =
  | { type: 'repeat' }
  | { type: 'stop' }
  | { type: 'go_home' }
  | { type: 'go_back' }
  | { type: 'change_language'; language?: SupportedLanguage }
  | { type: 'help' };

export function detectGlobalVoiceCommand(transcript: string): GlobalVoiceCommand | null {
  const lower = transcript.trim().toLowerCase();
  if (!lower) return null;

  if (
    lower.includes('repeat') ||
    lower.includes('say again') ||
    lower.includes('திரும்ப சொல்லு') ||
    lower.includes('மீண்டும்') ||
    lower.includes('दोहरा') ||
    lower.includes('फिर से बोल')
  ) {
    return { type: 'repeat' };
  }

  if (
    lower === 'stop' ||
    lower.includes('stop listening') ||
    lower.includes('be quiet') ||
    lower.includes('நிறுத்து') ||
    lower.includes('रुको') ||
    lower.includes('बंद करो')
  ) {
    return { type: 'stop' };
  }

  if (
    lower.includes('go home') ||
    lower === 'home' ||
    lower.includes('home screen') ||
    lower.includes('முகப்பு') ||
    lower.includes('होम')
  ) {
    return { type: 'go_home' };
  }

  if (
    lower.includes('go back') ||
    lower === 'back' ||
    lower.includes('previous') ||
    lower.includes('பின்னால்') ||
    lower.includes('திரும்பு') ||
    lower.includes('वापस')
  ) {
    return { type: 'go_back' };
  }

  if (
    lower.includes('change language') ||
    lower.includes('switch language') ||
    lower.includes('மொழி மாற்று') ||
    lower.includes('भाषा बदल')
  ) {
    const lang = detectSpokenLanguage(lower) || undefined;
    return { type: 'change_language', language: lang };
  }

  if (
    lower === 'help' ||
    lower.includes('what can you do') ||
    lower.includes('how can you help') ||
    lower.includes('உதவி') ||
    lower.includes('मदद')
  ) {
    return { type: 'help' };
  }

  return null;
}

const AFFIRMATIVE_ASCII = [
  'yes',
  'yeah',
  'yep',
  'ok',
  'okay',
  'confirm',
  'sure',
  'enable',
  'book it',
  'go ahead',
  'save',
];
const AFFIRMATIVE_INDIC = [
  'சரி',
  'ஆம்',
  'ஆமா',
  'ஆமாம்',
  'ஓகே',
  'பதிவு செய்யுங்கள்',
  'பதிவு செய்',
  'சேமிக்கவும்',
  'சேமி',
  'உறுதி',
  'हाँ',
  'जी हाँ',
  'जी',
  'ठीक है',
  'कन्फर्म',
  'ओके',
];

const NEGATIVE_ASCII = ['no', 'nope', 'cancel', 'stop', 'skip', "don't", 'do not', 'never', 'wait'];
const NEGATIVE_INDIC = ['வேண்டாம்', 'இல்லை', 'நிறுத்து', 'ரத்து', 'नहीं', 'रुको', 'मत', 'रद्द'];

function normalizeConfirmationText(text: string): string {
  return text
    .trim()
    .toLowerCase()
    .replace(/[.,!?;:'"()[\]{}]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchesWordBoundary(text: string, phrase: string): boolean {
  const escaped = phrase.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp(`\\b${escaped}\\b`, 'i').test(text);
}

export function isNegativeResponse(transcript: string): boolean {
  const lower = normalizeConfirmationText(transcript);
  if (!lower) return false;
  return (
    NEGATIVE_ASCII.some((token) => matchesWordBoundary(lower, token)) ||
    NEGATIVE_INDIC.some((token) => lower.includes(token))
  );
}

export function isAffirmativeResponse(transcript: string): boolean {
  const lower = normalizeConfirmationText(transcript);
  if (!lower || isNegativeResponse(lower)) return false;
  return (
    AFFIRMATIVE_ASCII.some((token) => matchesWordBoundary(lower, token)) ||
    AFFIRMATIVE_INDIC.some((token) => lower.includes(token))
  );
}
