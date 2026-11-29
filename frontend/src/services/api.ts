import type { SupportedLanguage } from '../types/language';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

export interface HealthCheckResponse {
  status: 'ok';
  service: string;
  timestamp: string;
  environment: string;
  supabaseConfigured: boolean;
  supportedLanguages: SupportedLanguage[];
}

export interface DoctorProfile {
  id: string;
  name: string;
  specialty: string;
  availableSlots: string[];
}

export interface HospitalRecord {
  id: string;
  name: string;
  area: string;
  city: string;
  available: boolean;
  isPrototypeSample: true;
  doctors: DoctorProfile[];
}

export interface HospitalSearchResponse {
  hospitals: HospitalRecord[];
  assistantMessage: string;
  matchedExact: boolean;
  isPrototypeSample: true;
}

export interface AppointmentRecord {
  bookingReference: string;
  hospitalId: string;
  hospitalName: string;
  area: string;
  doctorId: string;
  doctorName: string;
  specialty: string;
  dateLabel: string;
  slot: string;
  status: 'Confirmed';
  isPrototypeSample: true;
  createdAt: string;
}

export interface BookAppointmentPayload {
  hospitalId: string;
  doctorId: string;
  slot: string;
  dateLabel?: string;
  language: SupportedLanguage;
  consentGiven: boolean;
}

export interface BookAppointmentResponse {
  booking: AppointmentRecord;
  confirmationMessage: string;
}

export async function checkBackendHealth(): Promise<HealthCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Health check failed (${response.status})`);
  }
  return (await response.json()) as HealthCheckResponse;
}

export async function searchHospitals(
  query: string,
  language: SupportedLanguage
): Promise<HospitalSearchResponse> {
  const params = new URLSearchParams({ q: query, lang: language });
  const response = await fetch(`${API_BASE_URL}/appointments/hospitals?${params.toString()}`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Hospital search failed (${response.status})`);
  }
  return (await response.json()) as HospitalSearchResponse;
}

export async function bookAppointment(
  payload: BookAppointmentPayload
): Promise<BookAppointmentResponse> {
  const response = await fetch(`${API_BASE_URL}/appointments/book`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await response.json();
  if (!response.ok) {
    throw new Error(data?.error || `Booking failed (${response.status})`);
  }
  return data as BookAppointmentResponse;
}

export async function fetchSessionBookings(): Promise<AppointmentRecord[]> {
  const response = await fetch(`${API_BASE_URL}/appointments`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
  });
  if (!response.ok) {
    throw new Error(`Unable to fetch bookings (${response.status})`);
  }
  const data = (await response.json()) as { bookings: AppointmentRecord[] };
  return data.bookings;
}

export interface TranslateSpeechPayload {
  text: string;
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
}

export interface TranslateSpeechResponse {
  translatedText: string;
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  model: string;
  bypassed: boolean;
}

export class TranslationApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'TranslationApiError';
    this.code = code;
    this.status = status;
  }
}

export async function translateMedicalSpeech(
  payload: TranslateSpeechPayload
): Promise<TranslateSpeechResponse> {
  const trimmed = payload.text.trim();
  if (!trimmed) {
    throw new TranslationApiError('Cannot translate empty text.', 'INVALID_INPUT', 400);
  }

  // Bypass translation API for English-to-English (or identical-language) conversations
  if (payload.sourceLang === payload.targetLang) {
    return {
      translatedText: trimmed,
      sourceLang: payload.sourceLang,
      targetLang: payload.targetLang,
      model: 'bypass',
      bypassed: true,
    };
  }

  const response = await fetch(`${API_BASE_URL}/translation/translate`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      text: trimmed,
      sourceLang: payload.sourceLang,
      targetLang: payload.targetLang,
    }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  } & Partial<TranslateSpeechResponse>;

  if (!response.ok || typeof data.translatedText !== 'string') {
    throw new TranslationApiError(
      data.error || `Translation failed (${response.status})`,
      data.code || 'UPSTREAM_ERROR',
      response.status
    );
  }

  return data as TranslateSpeechResponse;
}

export interface PrescriptionMedicine {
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

export interface AnalyzePrescriptionResponse {
  imageQuality: 'clear' | 'blurry' | 'incomplete' | 'unreadable';
  qualityReason: string;
  medicines: PrescriptionMedicine[];
  disclaimer: string;
}

export class PrescriptionApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'PrescriptionApiError';
    this.code = code;
    this.status = status;
  }
}

export async function analyzePrescriptionImage(payload: {
  imageBase64: string;
  mimeType: string;
  language: SupportedLanguage;
  consentGiven: boolean;
}): Promise<AnalyzePrescriptionResponse> {
  const response = await fetch(`${API_BASE_URL}/prescription/analyze`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
    code?: string;
  } & Partial<AnalyzePrescriptionResponse>;

  if (!response.ok || !Array.isArray(data.medicines)) {
    throw new PrescriptionApiError(
      data.error || `Prescription analysis failed (${response.status})`,
      data.code || 'UPSTREAM_ERROR',
      response.status
    );
  }

  return data as AnalyzePrescriptionResponse;
}
