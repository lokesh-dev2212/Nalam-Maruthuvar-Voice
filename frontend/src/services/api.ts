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
