import type { SupportedLanguage } from '../types/common.js';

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

export const PROTOTYPE_HOSPITALS: HospitalRecord[] = [
  {
    id: 'cgh-chennai',
    name: 'Chennai General Hospital',
    area: 'Park Town, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-suresh',
        name: 'Dr. R. Suresh',
        specialty: 'General Medicine',
        availableSlots: ['09:00 AM', '10:30 AM', '02:00 PM'],
      },
    ],
  },
  {
    id: 'apollo-greams',
    name: 'Apollo Hospitals, Greams Rd',
    area: 'Greams Road, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-anitha',
        name: 'Dr. Anitha Kumar',
        specialty: 'Cardiology',
        availableSlots: ['10:00 AM', '11:30 AM', '04:00 PM'],
      },
    ],
  },
  {
    id: 'miot-manapakkam',
    name: 'MIOT Hospitals',
    area: 'Manapakkam, Chennai',
    city: 'Chennai',
    available: true,
    isPrototypeSample: true,
    doctors: [
      {
        id: 'dr-vivek',
        name: 'Dr. Vivek Raj',
        specialty: 'Orthopedics',
        availableSlots: ['09:30 AM', '01:00 PM', '03:30 PM'],
      },
    ],
  },
];

export const SEARCH_MESSAGES: Record<SupportedLanguage, { found: string; empty: string }> = {
  en: {
    found: 'Available appointment slots found in Chennai prototype hospitals.',
    empty: 'No matching prototype hospitals found. Showing all Chennai sample hospitals.',
  },
  ta: {
    found: 'சென்னை மாதிரி மருத்துவமனைகளில் நாளைக்கு appointment slots இருக்கின்றன.',
    empty: 'பொருத்தமான மருத்துவமனை இல்லை. அனைத்து சென்னை மாதிரி மருத்துவமனைகளும் காட்டப்படுகின்றன.',
  },
  hi: {
    found: 'चेन्नई के प्रोटोटाइप अस्पतालों में अपॉइंटमेंट स्लॉट उपलब्ध हैं।',
    empty: 'कोई मेल खाने वाला अस्पताल नहीं मिला। सभी चेन्नई सैंपल अस्पताल दिखाए जा रहे हैं।',
  },
};

