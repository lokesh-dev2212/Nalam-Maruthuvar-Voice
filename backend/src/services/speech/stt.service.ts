import type { SupportedLanguage } from '../../types/common.js';

export interface TranscriptionRequest {
  audioBuffer: Buffer;
  mimeType: string;
  language: SupportedLanguage;
}

export interface TranscriptionResult {
  transcript: string;
  language: SupportedLanguage;
  confidence: number;
  provider: string;
}

export interface SpeechToTextProvider {
  transcribe(request: TranscriptionRequest): Promise<TranscriptionResult>;
}

/**
 * Placeholder STT service for future speech recognition integration
 * (e.g., Bhashini, Sarvam, Whisper, or Google Cloud Speech).
 */
export class PlaceholderSttService implements SpeechToTextProvider {
  async transcribe(request: TranscriptionRequest): Promise<TranscriptionResult> {
    return {
      transcript: '',
      language: request.language,
      confidence: 0,
      provider: 'placeholder',
    };
  }
}

export const sttService: SpeechToTextProvider = new PlaceholderSttService();

