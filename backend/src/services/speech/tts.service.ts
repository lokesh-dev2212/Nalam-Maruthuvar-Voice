import type { SupportedLanguage } from '../../types/common.js';

export interface SynthesisRequest {
  text: string;
  language: SupportedLanguage;
}

export interface SynthesisResult {
  audioBase64: string;
  mimeType: string;
  language: SupportedLanguage;
  provider: string;
}

export interface TextToSpeechProvider {
  synthesize(request: SynthesisRequest): Promise<SynthesisResult>;
}

/**
 * Placeholder TTS service for future multilingual voice synthesis
 * (Tamil, English, Hindi).
 */
export class PlaceholderTtsService implements TextToSpeechProvider {
  async synthesize(request: SynthesisRequest): Promise<SynthesisResult> {
    return {
      audioBase64: '',
      mimeType: 'audio/mpeg',
      language: request.language,
      provider: 'placeholder',
    };
  }
}

export const ttsService: TextToSpeechProvider = new PlaceholderTtsService();

