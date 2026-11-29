import type { SupportedLanguage } from '../../types/common.js';

const SARVAM_TRANSLATE_URL = 'https://api.sarvam.ai/translate';
const SARVAM_MODEL = 'mayura:v1';
const MAX_INPUT_LENGTH = 1000;

const SARVAM_LANG_MAP: Record<SupportedLanguage, string> = {
  ta: 'ta-IN',
  en: 'en-IN',
  hi: 'hi-IN',
};

export class TranslationError extends Error {
  readonly statusCode: number;
  readonly code: 'INVALID_INPUT' | 'MISSING_CREDENTIALS' | 'UPSTREAM_ERROR';

  constructor(
    message: string,
    statusCode: number,
    code: 'INVALID_INPUT' | 'MISSING_CREDENTIALS' | 'UPSTREAM_ERROR'
  ) {
    super(message);
    this.name = 'TranslationError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

export function isValidSupportedLanguage(value: unknown): value is SupportedLanguage {
  return value === 'ta' || value === 'en' || value === 'hi';
}

export interface TranslateRequest {
  text: string;
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
}

export interface TranslateResult {
  translatedText: string;
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  model: string;
  bypassed: boolean;
}

export async function translateWithSarvam({
  text,
  sourceLang,
  targetLang,
}: TranslateRequest): Promise<TranslateResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new TranslationError('Text to translate cannot be empty.', 400, 'INVALID_INPUT');
  }
  if (trimmed.length > MAX_INPUT_LENGTH) {
    throw new TranslationError(
      `Text exceeds maximum length of ${MAX_INPUT_LENGTH} characters.`,
      400,
      'INVALID_INPUT'
    );
  }

  // Bypass external API when source and target languages match (e.g., English-to-English)
  if (sourceLang === targetLang) {
    return {
      translatedText: trimmed,
      sourceLang,
      targetLang,
      model: 'bypass',
      bypassed: true,
    };
  }

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    throw new TranslationError(
      'Translation service is not configured (missing SARVAM_API_KEY).',
      503,
      'MISSING_CREDENTIALS'
    );
  }

  let response: globalThis.Response;
  try {
    response = await fetch(SARVAM_TRANSLATE_URL, {
      method: 'POST',
      headers: {
        'api-subscription-key': apiKey,
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: JSON.stringify({
        input: trimmed,
        source_language_code: SARVAM_LANG_MAP[sourceLang],
        target_language_code: SARVAM_LANG_MAP[targetLang],
        model: SARVAM_MODEL,
        mode: 'formal',
      }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new TranslationError(
      'Unable to reach translation service. Please try again.',
      502,
      'UPSTREAM_ERROR'
    );
  }

  if (!response.ok) {
    console.warn(`[SarvamTranslation] Upstream HTTP ${response.status}`);
    throw new TranslationError(
      `Translation service returned status ${response.status}.`,
      502,
      'UPSTREAM_ERROR'
    );
  }

  const data = (await response.json()) as { translated_text?: unknown };
  if (typeof data?.translated_text !== 'string' || !data.translated_text.trim()) {
    throw new TranslationError(
      'Translation service returned an empty translation.',
      502,
      'UPSTREAM_ERROR'
    );
  }

  return {
    translatedText: data.translated_text.trim(),
    sourceLang,
    targetLang,
    model: SARVAM_MODEL,
    bypassed: false,
  };
}
