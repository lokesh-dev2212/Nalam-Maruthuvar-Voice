import type { SupportedLanguage } from '../../types/language';

export interface SpeechCaptureResult {
  transcript: string;
  language: SupportedLanguage;
  isPlaceholder: boolean;
}

export interface SpeechRecognizer {
  startListening(language: SupportedLanguage): Promise<SpeechCaptureResult>;
  stopListening(): void;
}

/**
 * Placeholder speech recognition module.
 * Replace with Web Speech API, MediaRecorder + backend STT, or Sarvam/Bhashini client.
 */
export class PlaceholderSpeechRecognizer implements SpeechRecognizer {
  async startListening(language: SupportedLanguage): Promise<SpeechCaptureResult> {
    return {
      transcript: '',
      language,
      isPlaceholder: true,
    };
  }

  stopListening(): void {
    // No-op in placeholder mode.
  }
}

export const speechRecognizer: SpeechRecognizer = new PlaceholderSpeechRecognizer();

