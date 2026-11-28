import type { SupportedLanguage } from '../../types/language';

export interface SpeechSynthesisClient {
  speak(text: string, language: SupportedLanguage): Promise<void>;
  stop(): void;
}

/**
 * Placeholder text-to-speech module.
 * Replace with browser SpeechSynthesis or backend TTS audio playback.
 */
export class PlaceholderTextToSpeech implements SpeechSynthesisClient {
  async speak(_text: string, _language: SupportedLanguage): Promise<void> {
    // No-op in placeholder mode.
  }

  stop(): void {
    // No-op in placeholder mode.
  }
}

export const textToSpeech: SpeechSynthesisClient = new PlaceholderTextToSpeech();

