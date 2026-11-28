import {
  PROTOTYPE_HOSPITALS,
  SEARCH_MESSAGES,
  type HospitalRecord,
} from '../../data/prototypeHospitals.js';
import type { SupportedLanguage } from '../../types/common.js';

export interface AppointmentBookingInput {
  hospitalId: string;
  doctorId: string;
  slot: string;
  dateLabel?: string;
  language: SupportedLanguage;
  consentGiven: boolean;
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

const sessionBookings: AppointmentRecord[] = [];

const KEYWORD_SYNONYMS: Record<string, string[]> = {
  chennai: ['chennai', 'சென்னை', 'चेन्नई', 'chennai-la'],
  general: ['general', 'fever', 'cough', 'cold', 'suresh', 'பொது', 'காய்ச்சல்', 'बुखार'],
  cardiology: ['heart', 'chest', 'cardiology', 'apollo', 'anitha', 'இதயம்', 'दिल'],
  orthopedics: ['bone', 'joint', 'knee', 'ortho', 'miot', 'vivek', 'எலும்பு', 'हड्डी'],
};

export function searchPrototypeHospitals(query: string, language: SupportedLanguage): {
  hospitals: HospitalRecord[];
  assistantMessage: string;
  matchedExact: boolean;
  isPrototypeSample: true;
} {
  const normalized = query.trim().toLowerCase();

  if (!normalized) {
    return {
      hospitals: PROTOTYPE_HOSPITALS,
      assistantMessage: SEARCH_MESSAGES[language].found,
      matchedExact: true,
      isPrototypeSample: true,
    };
  }

  const matched = PROTOTYPE_HOSPITALS.filter((hospital) => {
    const haystack = [
      hospital.name,
      hospital.area,
      hospital.city,
      ...hospital.doctors.flatMap((doc) => [doc.name, doc.specialty]),
    ]
      .join(' ')
      .toLowerCase();

    if (normalized.split(/\s+/).some((token) => token.length > 2 && haystack.includes(token))) {
      return true;
    }

    return Object.entries(KEYWORD_SYNONYMS).some(
      ([concept, synonyms]) =>
        synonyms.some((syn) => normalized.includes(syn)) && haystack.includes(concept)
    );
  });

  if (matched.length === 0) {
    return {
      hospitals: PROTOTYPE_HOSPITALS,
      assistantMessage: SEARCH_MESSAGES[language].empty,
      matchedExact: false,
      isPrototypeSample: true,
    };
  }

  return {
    hospitals: matched,
    assistantMessage: SEARCH_MESSAGES[language].found,
    matchedExact: true,
    isPrototypeSample: true,
  };
}

export function createPrototypeBooking(input: AppointmentBookingInput): {
  booking: AppointmentRecord;
  confirmationMessage: string;
} {
  if (!input.consentGiven) {
    throw new Error('User consent is required before confirming an appointment.');
  }

  const hospital = PROTOTYPE_HOSPITALS.find((item) => item.id === input.hospitalId);
  if (!hospital) {
    throw new Error('Selected prototype hospital was not found.');
  }

  const doctor = hospital.doctors.find((item) => item.id === input.doctorId);
  if (!doctor || !doctor.availableSlots.includes(input.slot)) {
    throw new Error('Selected doctor or appointment slot is not available.');
  }

  const randomSuffix = Math.floor(1000 + Math.random() * 9000);
  const booking: AppointmentRecord = {
    bookingReference: `NMV-2026-${randomSuffix}`,
    hospitalId: hospital.id,
    hospitalName: hospital.name,
    area: hospital.area,
    doctorId: doctor.id,
    doctorName: doctor.name,
    specialty: doctor.specialty,
    dateLabel: input.dateLabel || 'Tomorrow',
    slot: input.slot,
    status: 'Confirmed',
    isPrototypeSample: true,
    createdAt: new Date().toISOString(),
  };

  sessionBookings.unshift(booking);

  const confirmationByLang: Record<SupportedLanguage, string> = {
    en: `Appointment confirmed with ${doctor.name} at ${hospital.name} for ${booking.slot}. Reference: ${booking.bookingReference}.`,
    ta: `${hospital.name}-ல் ${doctor.name} உடன் ${booking.slot} மணிக்கு appointment உறுதி செய்யப்பட்டது. எண்: ${booking.bookingReference}.`,
    hi: `${hospital.name} में ${doctor.name} के साथ ${booking.slot} का अपॉइंटमेंट कन्फर्म हो गया है। रेफरेंस: ${booking.bookingReference}।`,
  };

  return {
    booking,
    confirmationMessage: confirmationByLang[input.language],
  };
}

export function listSessionBookings(): AppointmentRecord[] {
  return sessionBookings;
}

