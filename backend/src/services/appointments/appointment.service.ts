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
  coimbatore: ['coimbatore', 'kovai', 'கோவை', 'கோயம்புத்தூர்', 'कोयंबटूर'],
  madurai: ['madurai', 'மதுரை', 'मदुरै'],
  trichy: ['trichy', 'tiruchirappalli', 'திருச்சி', 'त्रिची'],
  salem: ['salem', 'சேலம்', 'सेलम'],
  tirunelveli: ['tirunelveli', 'nellai', 'திருநெல்வேலி', 'நெல்லை', 'तिरुनेलवेली'],
  bengaluru: ['bengaluru', 'bangalore', 'பெங்களூரு', 'बेंगलुरु'],
  hyderabad: ['hyderabad', 'ஹைதராபாத்', 'हैदराबाद'],
  kochi: ['kochi', 'cochin', 'கொச்சி', 'कोच्चि'],
  mumbai: ['mumbai', 'bombay', 'மும்பை', 'मुंबई'],
  delhi: ['delhi', 'new delhi', 'டெல்லி', 'दिल्ली'],
  pune: ['pune', 'புனே', 'पुणे'],
  'general medicine': ['general', 'fever', 'cough', 'cold', 'பொது', 'காய்ச்சல்', 'बुखार', 'सामान्य'],
  cardiology: ['heart', 'chest', 'cardiology', 'cardiac', 'இதயம்', 'दिल', 'हृदय'],
  orthopedics: ['bone', 'joint', 'knee', 'ortho', 'orthopedics', 'எலும்பு', 'हड्डी'],
  dermatology: ['skin', 'rash', 'dermatology', 'தோல்', 'त्वचा'],
  pediatrics: ['child', 'baby', 'kid', 'pediatric', 'pediatrics', 'குழந்தை', 'बच्चा', 'बाल'],
  ent: ['ear', 'nose', 'throat', 'ent', 'காது', 'மூக்கு', 'தொண்டை', 'कान', 'नाक', 'गला'],
  neurology: ['brain', 'nerve', 'headache', 'migraine', 'neurology', 'நரம்பு', 'தலைவலி', 'न्यूरो'],
  ophthalmology: ['eye', 'vision', 'ophthalmology', 'கண்', 'आंख', 'नेत्र'],
  dental: ['tooth', 'teeth', 'dental', 'dentist', 'பல்', 'दांत'],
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

  const targetDateLabel = input.dateLabel || 'Tomorrow';
  const duplicate = sessionBookings.find(
    (b) =>
      b.hospitalId === hospital.id &&
      b.doctorId === doctor.id &&
      b.dateLabel === targetDateLabel &&
      b.slot === input.slot
  );
  if (duplicate) {
    throw new Error('This appointment slot is already booked in your session.');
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
    dateLabel: targetDateLabel,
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

