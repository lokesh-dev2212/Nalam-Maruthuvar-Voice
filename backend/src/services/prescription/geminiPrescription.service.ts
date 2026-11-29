import type { SupportedLanguage } from '../../types/common.js';
import { translateWithSarvam } from '../translation/sarvamTranslation.service.js';

const DEFAULT_PRIMARY_MODEL = 'gemini-3.5-flash-lite';
const DEFAULT_FALLBACK_MODEL = '';
const GEMINI_API_ROOT = 'https://generativelanguage.googleapis.com/v1beta/models';
const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_TRANSIENT_RETRIES = 2;

function getConfiguredModels(): { primary: string; fallback: string } {
  const primary = process.env.GEMINI_PRESCRIPTION_MODEL?.trim() || DEFAULT_PRIMARY_MODEL;
  const fallback = process.env.GEMINI_PRESCRIPTION_FALLBACK_MODEL?.trim() || DEFAULT_FALLBACK_MODEL;
  return { primary, fallback };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function verifyModelAvailable(model: string, apiKey: string): Promise<boolean> {
  try {
    const res = await fetch(
      `${GEMINI_API_ROOT}/${encodeURIComponent(model)}?key=${encodeURIComponent(apiKey)}`,
      {
        method: 'GET',
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (!res.ok) return false;
    const data = (await res.json()) as { supportedGenerationMethods?: string[] };
    return (
      !Array.isArray(data.supportedGenerationMethods) ||
      data.supportedGenerationMethods.includes('generateContent')
    );
  } catch {
    return false;
  }
}

export interface ExtractedMedicine {
  id: string;
  name: string;
  brand: string | null;
  strength: string | null;
  dosage: string | null;
  frequency: string | null;
  timing: string;
  duration: string | null;
  mealInstruction: 'Before food' | 'After food' | 'With food' | 'Uncertain';
  prescriptionNotes: string;
  generalInfo: string;
  uncertainFields: string[];
  requiresVerification: boolean;
}

export interface PrescriptionAnalysisResult {
  imageQuality: 'clear' | 'blurry' | 'incomplete' | 'unreadable';
  qualityReason: string;
  medicines: ExtractedMedicine[];
  disclaimer: string;
}

export class PrescriptionError extends Error {
  readonly statusCode: number;
  readonly code:
    | 'INVALID_INPUT'
    | 'CONSENT_REQUIRED'
    | 'MISSING_CREDENTIALS'
    | 'SERVICE_UNAVAILABLE'
    | 'UPSTREAM_ERROR';

  constructor(
    message: string,
    statusCode: number,
    code:
      | 'INVALID_INPUT'
      | 'CONSENT_REQUIRED'
      | 'MISSING_CREDENTIALS'
      | 'SERVICE_UNAVAILABLE'
      | 'UPSTREAM_ERROR'
  ) {
    super(message);
    this.name = 'PrescriptionError';
    this.statusCode = statusCode;
    this.code = code;
  }
}

const EXTRACTION_PROMPT = `You are a careful medical prescription OCR parser. Analyze the uploaded prescription image.
Return STRICT JSON matching this exact schema:
{
  "imageQuality": "clear" | "blurry" | "incomplete" | "unreadable",
  "qualityReason": "short explanation of image clarity or why retake is needed",
  "medicines": [
    {
      "name": "medicine generic or written name",
      "brand": "brand name if clearly visible, otherwise null",
      "strength": "e.g. 500 mg if clearly visible, otherwise null",
      "dosage": "e.g. 1 tablet if clearly visible, otherwise null",
      "frequency": "e.g. Twice daily if clearly visible, otherwise null",
      "timing": "e.g. Morning - 8:00 AM, or As advised if unclear",
      "duration": "e.g. 5 days if clearly visible, otherwise null",
      "mealInstruction": "Before food" | "After food" | "With food" | "Uncertain",
      "prescriptionNotes": "any specific written instruction on the prescription, or empty string",
      "generalInfo": "1 concise non-diagnostic sentence describing general medical purpose",
      "uncertainFields": ["list of any field names that were missing, smudged, or hard to read"]
    }
  ]
}

CRITICAL RULES:
1. NEVER guess or invent missing or illegible medicine names, strengths, dosages, frequencies, or durations. Set unreadable/missing fields to null (or "Uncertain" for mealInstruction) and include the field name in uncertainFields.
2. If the image is too blurry, cropped, or unreadable to safely extract medicines, set imageQuality to "blurry", "incomplete", or "unreadable" and return medicines as [].
3. Do not provide diagnoses or modify dosage instructions.`;

export async function analyzePrescriptionWithGemini(params: {
  imageBase64: string;
  mimeType: string;
  language: SupportedLanguage;
  consentGiven: boolean;
}): Promise<PrescriptionAnalysisResult> {
  if (!params.consentGiven) {
    throw new PrescriptionError(
      'Explicit consent is required before analyzing a prescription image.',
      400,
      'CONSENT_REQUIRED'
    );
  }

  const mimeType = params.mimeType.trim().toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mimeType)) {
    throw new PrescriptionError(
      'Unsupported image format. Please upload a JPEG, PNG, or WebP image.',
      400,
      'INVALID_INPUT'
    );
  }

  const cleanBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/, '').trim();
  if (!cleanBase64) {
    throw new PrescriptionError('Prescription image data is empty.', 400, 'INVALID_INPUT');
  }

  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    throw new PrescriptionError(
      'Prescription OCR service is not configured (missing GEMINI_API_KEY).',
      503,
      'MISSING_CREDENTIALS'
    );
  }

  const { primary, fallback } = getConfiguredModels();
  const requestBody = JSON.stringify({
    contents: [
      {
        parts: [
          { text: EXTRACTION_PROMPT },
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      thinkingConfig: {
        thinkingLevel: 'LOW',
      },
    },
  });

  const invokeModel = async (
    model: string
  ): Promise<{ ok: true; response: globalThis.Response } | { ok: false; status: number; errStatus: string }> => {
    const endpoint = `${GEMINI_API_ROOT}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      body: requestBody,
      signal: AbortSignal.timeout(20000),
    });

    if (res.ok) {
      return { ok: true, response: res };
    }

    let errStatus = 'UNKNOWN';
    let safeReason = '';
    try {
      const errBody = (await res.json()) as {
        error?: { status?: string; message?: string };
      };
      if (typeof errBody?.error?.status === 'string') {
        errStatus = errBody.error.status;
      }
      if (typeof errBody?.error?.message === 'string') {
        safeReason = errBody.error.message.replace(/key=[^&\s]+/gi, 'key=***').slice(0, 140);
      }
    } catch {
      // Ignore error body parse failures
    }
    console.warn(
      `[GeminiPrescription] Upstream HTTP ${res.status} (${errStatus}) model=${model}${safeReason ? `: ${safeReason}` : ''}`
    );
    return { ok: false, status: res.status, errStatus };
  };

  let response: globalThis.Response | null = null;
  let lastStatus = 502;
  let lastErrStatus = 'UNKNOWN';

  // Primary model with up to 2 automatic retries on transient 503 errors
  for (let attempt = 0; attempt <= MAX_TRANSIENT_RETRIES; attempt += 1) {
    try {
      const result = await invokeModel(primary);
      if (result.ok) {
        response = result.response;
        break;
      }
      lastStatus = result.status;
      lastErrStatus = result.errStatus;
      if (result.status !== 503 || attempt === MAX_TRANSIENT_RETRIES) {
        break;
      }
      const backoffMs = 500 * 2 ** attempt + Math.floor(Math.random() * 350);
      console.info(
        `[GeminiPrescription] Retrying model=${primary} attempt=${attempt + 2}/${MAX_TRANSIENT_RETRIES + 1} in ${backoffMs}ms`
      );
      await sleep(backoffMs);
    } catch {
      lastStatus = 503;
      lastErrStatus = 'NETWORK_TIMEOUT';
      if (attempt === MAX_TRANSIENT_RETRIES) break;
      const backoffMs = 500 * 2 ** attempt + Math.floor(Math.random() * 350);
      await sleep(backoffMs);
    }
  }

  // Verified fallback model if primary failed with 503/404
  if (!response && fallback && fallback !== primary && (lastStatus === 503 || lastStatus === 404)) {
    const fallbackAvailable = await verifyModelAvailable(fallback, apiKey);
    if (fallbackAvailable) {
      console.info(`[GeminiPrescription] Switching to verified fallback model=${fallback}`);
      try {
        const fbResult = await invokeModel(fallback);
        if (fbResult.ok) {
          response = fbResult.response;
        } else {
          lastStatus = fbResult.status;
          lastErrStatus = fbResult.errStatus;
        }
      } catch {
        lastStatus = 503;
        lastErrStatus = 'FALLBACK_TIMEOUT';
      }
    } else {
      console.warn(`[GeminiPrescription] Fallback model=${fallback} unavailable`);
    }
  }

  if (!response) {
    const isBusy = lastStatus === 503 || lastStatus === 429;
    throw new PrescriptionError(
      isBusy
        ? 'Prescription service is temporarily busy. Please try again in a moment.'
        : `Prescription analysis failed with status ${lastStatus} (${lastErrStatus}).`,
      isBusy ? 503 : 502,
      isBusy ? 'SERVICE_UNAVAILABLE' : 'UPSTREAM_ERROR'
    );
  }

  const payload = (await response.json()) as {
    candidates?: Array<{
      content?: { parts?: Array<{ text?: string }> };
    }>;
  };
  const rawText = payload.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!rawText) {
    throw new PrescriptionError(
      'Prescription analysis returned an empty response.',
      502,
      'UPSTREAM_ERROR'
    );
  }

  let parsed: {
    imageQuality?: string;
    qualityReason?: string;
    medicines?: Array<Record<string, unknown>>;
  };
  try {
    parsed = JSON.parse(rawText);
  } catch {
    throw new PrescriptionError(
      'Unable to parse structured prescription data.',
      502,
      'UPSTREAM_ERROR'
    );
  }

  const quality =
    parsed.imageQuality === 'blurry' ||
    parsed.imageQuality === 'incomplete' ||
    parsed.imageQuality === 'unreadable'
      ? parsed.imageQuality
      : 'clear';

  let qualityReason =
    typeof parsed.qualityReason === 'string' && parsed.qualityReason.trim()
      ? parsed.qualityReason.trim()
      : 'Image analyzed.';

  const rawMeds = Array.isArray(parsed.medicines) ? parsed.medicines : [];
  const medicines: ExtractedMedicine[] = rawMeds.map((item, idx) => {
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim() : 'Unreadable medicine';
    const uncertainFields = Array.isArray(item.uncertainFields)
      ? item.uncertainFields.filter((f): f is string => typeof f === 'string')
      : [];
    const mealRaw = item.mealInstruction;
    const mealInstruction: ExtractedMedicine['mealInstruction'] =
      mealRaw === 'Before food' || mealRaw === 'After food' || mealRaw === 'With food'
        ? mealRaw
        : 'Uncertain';

    if (mealInstruction === 'Uncertain' && !uncertainFields.includes('mealInstruction')) {
      uncertainFields.push('mealInstruction');
    }

    return {
      id: `rx-${Date.now()}-${idx}`,
      name,
      brand: typeof item.brand === 'string' && item.brand.trim() ? item.brand.trim() : null,
      strength:
        typeof item.strength === 'string' && item.strength.trim() ? item.strength.trim() : null,
      dosage: typeof item.dosage === 'string' && item.dosage.trim() ? item.dosage.trim() : null,
      frequency:
        typeof item.frequency === 'string' && item.frequency.trim() ? item.frequency.trim() : null,
      timing:
        typeof item.timing === 'string' && item.timing.trim() ? item.timing.trim() : 'As advised',
      duration:
        typeof item.duration === 'string' && item.duration.trim() ? item.duration.trim() : null,
      mealInstruction,
      prescriptionNotes:
        typeof item.prescriptionNotes === 'string' ? item.prescriptionNotes.trim() : '',
      generalInfo:
        typeof item.generalInfo === 'string' && item.generalInfo.trim()
          ? item.generalInfo.trim()
          : 'Verify purpose and instructions with your doctor or pharmacist.',
      uncertainFields,
      requiresVerification: true,
    };
  });

  // Translate generalInfo & qualityReason into user's language using existing Sarvam service when configured
  if (params.language !== 'en' && process.env.SARVAM_API_KEY?.trim()) {
    try {
      if (quality !== 'clear') {
        const translatedQuality = await translateWithSarvam({
          text: qualityReason,
          sourceLang: 'en',
          targetLang: params.language,
        });
        qualityReason = translatedQuality.translatedText;
      }
      await Promise.all(
        medicines.map(async (med) => {
          const res = await translateWithSarvam({
            text: med.generalInfo,
            sourceLang: 'en',
            targetLang: params.language,
          });
          med.generalInfo = res.translatedText;
        })
      );
    } catch {
      // Fall back gracefully to English generalInfo if translation fails
    }
  }

  return {
    imageQuality: quality,
    qualityReason,
    medicines,
    disclaimer:
      'Machine-extracted prescription data is not clinically verified. Confirm all medicines and dosages with a licensed doctor or pharmacist.',
  };
}
