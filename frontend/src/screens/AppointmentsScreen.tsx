import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Hospital,
  MapPin,
  Pause,
  RotateCcw,
  Send,
  Square,
  Stethoscope,
} from 'lucide-react';
import { VoiceWaveIndicator } from '../components/VoiceWaveIndicator';
import {
  isAffirmativeResponse,
  isNegativeResponse,
  stopSpeaking,
  stopVoiceCapture,
} from '../modules/speech/voiceEngine';
import {
  bookAppointment,
  searchHospitals,
  type AppointmentRecord,
  type DoctorProfile,
  type HospitalRecord,
} from '../services/api';
import {
  SCREEN_COPY,
  WELCOME_COPY,
  type SupportedLanguage,
  type VoiceState,
} from '../types/language';

interface AppointmentsScreenProps {
  language: SupportedLanguage;
  initialQuery?: string;
  voiceState: VoiceState;
  isConversationActive: boolean;
  onRequestMic: (onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
  onPauseVoice: () => void;
  onStopVoice: () => void;
  onBookingConfirmed: (booking: AppointmentRecord) => void;
  onReturnHome: () => void;
}

type BookingStep = 'city' | 'department' | 'hospital' | 'doctor' | 'slot' | 'confirm';

const STEPS_ORDER: BookingStep[] = [
  'city',
  'department',
  'hospital',
  'doctor',
  'slot',
  'confirm',
];

const CITIES = [
  'Chennai',
  'Coimbatore',
  'Madurai',
  'Trichy',
  'Salem',
  'Tirunelveli',
  'Bengaluru',
  'Hyderabad',
  'Kochi',
  'Mumbai',
  'Delhi',
  'Pune',
];

const CITY_SYNONYMS: Record<string, string[]> = {
  Chennai: ['chennai', 'madras', 'சென்னை', 'चेन्नई'],
  Coimbatore: ['coimbatore', 'kovai', 'கோவை', 'கோயம்புத்தூர்', 'कोयंबटूर'],
  Madurai: ['madurai', 'மதுரை', 'मदुरै'],
  Trichy: ['trichy', 'tiruchirappalli', 'திருச்சி', 'त्रिची'],
  Salem: ['salem', 'சேலம்', 'सेलम'],
  Tirunelveli: ['tirunelveli', 'nellai', 'திருநெல்வேலி', 'நெல்லை', 'तिरुनेलवेली'],
  Bengaluru: ['bengaluru', 'bangalore', 'பெங்களூரு', 'बेंगलुरु'],
  Hyderabad: ['hyderabad', 'ஹைதராபாத்', 'हैदराबाद'],
  Kochi: ['kochi', 'cochin', 'கொச்சி', 'कोच्चि'],
  Mumbai: ['mumbai', 'bombay', 'மும்பை', 'मुंबई'],
  Delhi: ['delhi', 'new delhi', 'டெல்லி', 'दिल्ली'],
  Pune: ['pune', 'புனே', 'पुणे'],
};

const DEPARTMENTS = [
  'General Medicine',
  'Cardiology',
  'Orthopedics',
  'Dermatology',
  'Pediatrics',
  'ENT',
  'Neurology',
  'Ophthalmology',
  'Dental',
];

const DEPARTMENT_SYNONYMS: Record<string, string[]> = {
  'General Medicine': [
    'general',
    'fever',
    'cough',
    'cold',
    'physician',
    'பொது',
    'பொது மருத்துவம்',
    'காய்ச்சல்',
    'बुखार',
    'सामान्य',
  ],
  Cardiology: ['cardiology', 'cardiac', 'heart', 'chest', 'இதயம்', 'இதய மருத்துவம்', 'दिल', 'हृदय'],
  Orthopedics: ['orthopedics', 'ortho', 'bone', 'joint', 'knee', 'எலும்பு', 'எலும்பு மருத்துவம்', 'हड्डी'],
  Dermatology: ['dermatology', 'skin', 'rash', 'allergy', 'தோல்', 'தோல் மருத்துவம்', 'त्वचा'],
  Pediatrics: ['pediatrics', 'pediatric', 'child', 'baby', 'kid', 'குழந்தை', 'குழந்தை மருத்துவம்', 'बच्चा', 'बाल'],
  ENT: ['ent', 'ear', 'nose', 'throat', 'காது', 'மூக்கு', 'தொண்டை', 'कान', 'नाक', 'गला'],
  Neurology: ['neurology', 'neuro', 'brain', 'nerve', 'headache', 'migraine', 'நரம்பு', 'நரம்பியல்', 'न्यूरो'],
  Ophthalmology: ['ophthalmology', 'eye', 'vision', 'கண்', 'கண் மருத்துவம்', 'आंख', 'नेत्र'],
  Dental: ['dental', 'dentist', 'tooth', 'teeth', 'பல்', 'பல் மருத்துவம்', 'दांत'],
};

const DEPARTMENT_LABELS: Record<string, Record<SupportedLanguage, string>> = {
  'General Medicine': { en: 'General Medicine', ta: 'பொது மருத்துவம்', hi: 'सामान्य चिकित्सा' },
  Cardiology: { en: 'Cardiology', ta: 'இதய மருத்துவம்', hi: 'हृदय रोग' },
  Orthopedics: { en: 'Orthopedics', ta: 'எலும்பு மருத்துவம்', hi: 'हड्डी रोग' },
  Dermatology: { en: 'Dermatology', ta: 'தோல் மருத்துவம்', hi: 'त्वचा रोग' },
  Pediatrics: { en: 'Pediatrics', ta: 'குழந்தை மருத்துவம்', hi: 'बाल रोग' },
  ENT: { en: 'ENT', ta: 'காது மூக்கு தொண்டை', hi: 'कान नाक गला' },
  Neurology: { en: 'Neurology', ta: 'நரம்பியல்', hi: 'न्यूरोलॉजी' },
  Ophthalmology: { en: 'Ophthalmology', ta: 'கண் மருத்துவம்', hi: 'नेत्र रोग' },
  Dental: { en: 'Dental', ta: 'பல் மருத்துவம்', hi: 'दंत चिकित्सा' },
};

const CITY_LABELS: Record<string, Record<SupportedLanguage, string>> = {
  Chennai: { en: 'Chennai', ta: 'சென்னை', hi: 'चेन्नई' },
  Coimbatore: { en: 'Coimbatore', ta: 'கோயம்புத்தூர்', hi: 'कोयंबटूर' },
  Madurai: { en: 'Madurai', ta: 'மதுரை', hi: 'मदुरै' },
  Trichy: { en: 'Trichy', ta: 'திருச்சி', hi: 'त्रिची' },
  Salem: { en: 'Salem', ta: 'சேலம்', hi: 'सेलम' },
  Tirunelveli: { en: 'Tirunelveli', ta: 'திருநெல்வேலி', hi: 'तिरुनेलवेली' },
  Bengaluru: { en: 'Bengaluru', ta: 'பெங்களூரு', hi: 'बेंगलुरु' },
  Hyderabad: { en: 'Hyderabad', ta: 'ஹைதராபாத்', hi: 'हैदराबाद' },
  Kochi: { en: 'Kochi', ta: 'கொச்சி', hi: 'कोच्चि' },
  Mumbai: { en: 'Mumbai', ta: 'மும்பை', hi: 'मुंबई' },
  Delhi: { en: 'Delhi', ta: 'டெல்லி', hi: 'दिल्ली' },
  Pune: { en: 'Pune', ta: 'புனே', hi: 'पुणे' },
};

function localizeCity(city: string, language: SupportedLanguage): string {
  return CITY_LABELS[city]?.[language] || city;
}
function localizeDepartment(dept: string, language: SupportedLanguage): string {
  return DEPARTMENT_LABELS[dept]?.[language] || dept;
}

const HOSPITAL_ALIASES: Record<string, string[]> = {
  'cgh-chennai': ['chennai general', 'cgh', 'park town', 'சென்னை ஜெனரல்', 'பொது மருத்துவமனை'],
  'apollo-greams': ['apollo', 'greams', 'அப்பல்லோ', 'अपोलो'],
  'miot-manapakkam': ['miot', 'manapakkam', 'மியாட்', 'मियोट'],
  'kmch-coimbatore': [
    'kmch',
    'kmc',
    'k m c h',
    'kovai medical',
    'கே எம் சி ஹெச்',
    'கே எம் சி எச்',
    'கே எம் சி ஹெட்ச்',
    'கேஎம்சிஎச்',
    'மெடிக்கல் சென்டர்',
    'केएमसीएच',
  ],
  'psg-coimbatore': ['psg', 'peelamedu', 'பிஎஸ்ஜி', 'பி எஸ் ஜி', 'पीएसजी'],
  'meenakshi-madurai': ['meenakshi', 'மீனாட்சி', 'मीनाक्षी'],
  'apollo-madurai': ['apollo', 'kk nagar', 'அப்பல்லோ', 'अपोलो'],
  'kauvery-trichy': ['kauvery', 'tennur', 'காவேரி', 'कावेरी'],
  'apollo-trichy': ['apollo', 'ariyamangalam', 'அப்பல்லோ', 'अपोलो'],
  'manipal-salem': ['manipal', 'மணிப்பால்', 'मणिपाल'],
  'kauvery-salem': ['kauvery', 'meyyanur', 'காவேரி', 'कावेरी'],
  'galaxy-tirunelveli': ['galaxy', 'கேலக்ஸி', 'गैलेक्सी'],
  'kaveri-tirunelveli': ['shifa', 'ஷிபா', 'शिफा'],
  'manipal-blr': ['manipal', 'airport', 'மணிப்பால்', 'मणिपाल'],
  'fortis-blr': ['fortis', 'bannerghatta', 'ஃபோர்டிஸ்', 'फोर्टिस'],
  'apollo-hyd': ['apollo', 'jubilee', 'அப்பல்லோ', 'अपोलो'],
  'kims-hyd': ['kims', 'secunderabad', 'கிம்ஸ்', 'किम्स'],
  'aster-kochi': ['aster', 'medcity', 'ஆஸ்டர்', 'एस्टर'],
  'amrita-kochi': ['amrita', 'அம்ரிதா', 'अमृता'],
  'lilavati-mumbai': ['lilavati', 'bandra', 'லீலாவதி', 'लीलावती'],
  'kokilaben-mumbai': ['kokilaben', 'dhirubhai', 'கோகிலாபென்', 'कोकिलाबेन'],
  'max-delhi': ['max', 'saket', 'மேக்ஸ்', 'मैक्स'],
  'apollo-delhi': ['apollo', 'indraprastha', 'அப்பல்லோ', 'अपोलो'],
  'ruby-pune': ['ruby', 'ruby hall', 'ரூபி', 'रूबी'],
  'sahyadri-pune': ['sahyadri', 'deccan', 'சஹ்யாத்ரி', 'सह्याद्रि'],
};

const DOCTOR_TRANSLITERATIONS: Record<string, string[]> = {
  suresh: ['சுரேஷ்', 'सुरेश'],
  anitha: ['அனிதா', 'अनिता'],
  vivek: ['விவேக்', 'विवेक'],
  kavitha: ['கவிதா', 'कविता'],
  meenakshi: ['மீனாட்சி', 'मीनाक्षी'],
  prakash: ['பிரகாஷ்', 'प्रकाश'],
  divya: ['திவ்யா', 'दिव्या'],
  aravind: ['அரவிந்த்', 'अरविंद'],
  nisha: ['நிஷா', 'निशा'],
  karthikeyan: ['கார்த்திகேயன்', 'कार्तिकेयन'],
  revathi: ['ரேவதி', 'रेवती'],
  senthil: ['செந்தில்', 'सेंथिल'],
  deepa: ['தீபா', 'दीपा'],
  arun: ['அருண்', 'अरुण'],
  geetha: ['கீதா', 'गीता'],
  muthukumar: ['முத்துக்குமார்', 'मुथुकुमार'],
  lakshmi: ['லட்சுமி', 'लक्ष्मी'],
  balakrishnan: ['பாலகிருஷ்ணன்', 'बालकृष्णन'],
  selvam: ['செல்வம்', 'सेल्वम'],
  priya: ['பிரியா', 'प्रिया'],
  vinoth: ['வினோத்', 'विनोद'],
  rajan: ['ராஜன்', 'राजन'],
  shanthi: ['சாந்தி', 'शांति'],
  kumaravel: ['குமரவேல்', 'कुमारवेल'],
  uma: ['உமா', 'उमा'],
  harish: ['ஹரீஷ்', 'हरीश'],
  manoj: ['மனோஜ்', 'मनोज'],
  sindhu: ['சிந்து', 'सिंधु'],
  ganesh: ['கணேஷ்', 'गणेश'],
  naveen: ['நவீன்', 'नवीन'],
  kalaivani: ['கலைவாணி', 'कलैवानी'],
  pandian: ['பாண்டியன்', 'पांडियन'],
  subhashini: ['சுபாஷினி', 'सुभाषिनी'],
  arjun: ['அர்ஜுன்', 'अर्जुन'],
  imran: ['இம்ரான்', 'इमरान'],
  ramya: ['ரம்யா', 'राम्या'],
};

function normalizeVoiceText(text: string): string {
  return text
    .toLowerCase()
    .replace(/\b(dr|doctor|hospital|hospitals|medical|center|centre|clinic)\b/g, ' ')
    .replace(/டாக்டர்|மருத்துவர்|डॉक्टर|अस्पताल/g, ' ')
    .replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function matchHospitalCandidates(
  rawText: string,
  candidates: HospitalRecord[]
): HospitalRecord[] {
  const lower = rawText.toLowerCase();
  const norm = normalizeVoiceText(rawText);
  return candidates.filter((h) => {
    const aliases = HOSPITAL_ALIASES[h.id] || [];
    if (aliases.some((alias) => lower.includes(alias) || norm.includes(alias))) {
      return true;
    }
    const nameTokens = normalizeVoiceText(h.name)
      .split(' ')
      .filter((w) => w.length >= 3);
    return nameTokens.some((w) => norm.includes(w));
  });
}

function matchDoctorCandidates(
  rawText: string,
  candidates: DoctorProfile[]
): DoctorProfile[] {
  const lower = rawText.toLowerCase();
  const norm = normalizeVoiceText(rawText);
  return candidates.filter((d) => {
    const tokens = normalizeVoiceText(d.name)
      .split(' ')
      .filter((w) => w.length >= 3);
    for (const token of tokens) {
      if (norm.includes(token)) return true;
      const trans = DOCTOR_TRANSLITERATIONS[token] || [];
      if (trans.some((t) => lower.includes(t))) return true;
    }
    return false;
  });
}

const DATE_OPTIONS: Array<{ id: 'Today' | 'Tomorrow' | 'Day After Tomorrow'; label: Record<SupportedLanguage, string> }> = [
  { id: 'Today', label: { en: 'Today', ta: 'இன்று', hi: 'आज' } },
  { id: 'Tomorrow', label: { en: 'Tomorrow', ta: 'நாளை', hi: 'कल' } },
  { id: 'Day After Tomorrow', label: { en: 'Day After Tomorrow', ta: 'நாளை மறுநாள்', hi: 'परसों' } },
];

const UI_COPY: Record<
  SupportedLanguage,
  {
    steps: Record<BookingStep, string>;
    chooseCity: string;
    chooseDept: string;
    chooseHospital: string;
    chooseDoctor: string;
    chooseSlot: string;
    confirmTitle: string;
    back: string;
    restart: string;
    confirmBtn: string;
    bookingInProgress: string;
    dateLabel: string;
    slotLabel: string;
    refLabel: string;
    returnHome: string;
    bookAnother: string;
    available: string;
    textPlaceholder: string;
  }
> = {
  en: {
    steps: {
      city: 'City',
      department: 'Department',
      hospital: 'Hospital',
      doctor: 'Doctor',
      slot: 'Slot',
      confirm: 'Confirm',
    },
    chooseCity: 'Select Your City',
    chooseDept: 'Select Department',
    chooseHospital: 'Select Prototype Hospital',
    chooseDoctor: 'Select Doctor',
    chooseSlot: 'Select Date & Time Slot',
    confirmTitle: 'Review & Confirm Appointment',
    back: 'Back',
    restart: 'Restart',
    confirmBtn: 'Confirm Booking',
    bookingInProgress: 'Confirming...',
    dateLabel: 'Date',
    slotLabel: 'Time Slot',
    refLabel: 'Reference',
    returnHome: 'Return to Dashboard',
    bookAnother: 'Book Another Appointment',
    available: 'Available',
    textPlaceholder: 'Speak or type e.g. "Coimbatore Cardiology" or "10:30 AM"',
  },
  ta: {
    steps: {
      city: 'நகரம்',
      department: 'பிரிவு',
      hospital: 'மருத்துவமனை',
      doctor: 'மருத்துவர்',
      slot: 'நேரம்',
      confirm: 'உறுதி',
    },
    chooseCity: 'நகரத்தைத் தேர்ந்தெடுக்கவும்',
    chooseDept: 'மருத்துவப் பிரிவைத் தேர்ந்தெடுக்கவும்',
    chooseHospital: 'மாதிரி மருத்துவமனையைத் தேர்ந்தெடுக்கவும்',
    chooseDoctor: 'மருத்துவரைத் தேர்ந்தெடுக்கவும்',
    chooseSlot: 'தேதி & நேரத்தைத் தேர்ந்தெடுக்கவும்',
    confirmTitle: 'பதிவு விவரங்களை உறுதிப்படுத்தவும்',
    back: 'பின்னால்',
    restart: 'மீண்டும் தொடங்கு',
    confirmBtn: 'பதிவை உறுதி செய்',
    bookingInProgress: 'உறுதிப்படுத்துகிறது...',
    dateLabel: 'தேதி',
    slotLabel: 'நேரம்',
    refLabel: 'குறிப்பு எண்',
    returnHome: 'முகப்புக்குத் திரும்பு',
    bookAnother: 'மற்றொரு சந்திப்பை பதிவு செய்',
    available: 'கிடைக்கிறது',
    textPlaceholder: 'பேசவும் அல்லது தட்டச்சு: "Coimbatore Cardiology" / "10:30 AM"',
  },
  hi: {
    steps: {
      city: 'शहर',
      department: 'विभाग',
      hospital: 'अस्पताल',
      doctor: 'डॉक्टर',
      slot: 'समय',
      confirm: 'पुष्टि',
    },
    chooseCity: 'अपना शहर चुनें',
    chooseDept: 'विभाग चुनें',
    chooseHospital: 'प्रोटोटाइप अस्पताल चुनें',
    chooseDoctor: 'डॉक्टर चुनें',
    chooseSlot: 'तारीख और समय स्लॉट चुनें',
    confirmTitle: 'अपॉइंटमेंट विवरण की पुष्टि करें',
    back: 'वापस',
    restart: 'फिर से शुरू करें',
    confirmBtn: 'बुकिंग कन्फर्म करें',
    bookingInProgress: 'कन्फर्म हो रहा है...',
    dateLabel: 'तारीख',
    slotLabel: 'समय स्लॉट',
    refLabel: 'रेफरेंस नंबर',
    returnHome: 'डैशबोर्ड पर लौटें',
    bookAnother: 'एक और अपॉइंटमेंट बुक करें',
    available: 'उपलब्ध',
    textPlaceholder: 'बोलें या लिखें जैसे "Coimbatore Cardiology" या "10:30 AM"',
  },
};

function detectOrdinalIndex(lower: string): number | null {
  if (/\b(first|1st|one)\b|முதல்|पहला/.test(lower)) return 0;
  if (/\b(second|2nd|two)\b|இரண்டாவது|दूसरा/.test(lower)) return 1;
  if (/\b(third|3rd|three)\b|மூன்றாவது|तीसरा/.test(lower)) return 2;
  if (/\b(fourth|4th|four)\b|நான்காவது|चौथा/.test(lower)) return 3;
  return null;
}

function detectDateFromText(lower: string): 'Today' | 'Tomorrow' | 'Day After Tomorrow' | null {
  if (lower.includes('day after') || lower.includes('நாளை மறுநாள்') || lower.includes('परसों')) {
    return 'Day After Tomorrow';
  }
  if (lower.includes('today') || lower.includes('இன்று') || lower.includes('आज')) {
    return 'Today';
  }
  if (
    lower.includes('tomorrow') ||
    lower.includes('naalaikku') ||
    lower.includes('நாளை') ||
    lower.includes('कल')
  ) {
    return 'Tomorrow';
  }
  return null;
}

function matchSlotFromText(lower: string, availableSlots: string[]): string | null {
  if (availableSlots.length === 0) return null;
  const ord = detectOrdinalIndex(lower);
  if (ord !== null && availableSlots[ord] && (lower.includes('slot') || lower.includes('time') || lower.split(/\s+/).length <= 2)) {
    return availableSlots[ord];
  }

  // Match exact time like 10:30 am, 9 am, 2:00 pm, 14:00
  const timeMatch = lower.match(/\b(\d{1,2})(?::|\s)?(\d{2})?\s*(am|pm|a\.m\.|p\.m\.)?\b/);
  if (!timeMatch) return null;
  const hour = Number(timeMatch[1]);
  const minute = timeMatch[2] ? Number(timeMatch[2]) : 0;
  const meridiem = timeMatch[3]?.replace(/\./g, '').toLowerCase();

  if (hour < 1 || hour > 23) return null;

  for (const slot of availableSlots) {
    const m = slot.match(/^(\d{1,2}):(\d{2})\s(AM|PM)$/i);
    if (!m) continue;
    const sHour = Number(m[1]);
    const sMin = Number(m[2]);
    const sMer = m[3].toLowerCase();

    if (meridiem) {
      if (sHour === (hour > 12 ? hour - 12 : hour) && sMin === minute && sMer === meridiem) {
        return slot;
      }
    } else if (sHour === (hour > 12 ? hour - 12 : hour) && sMin === minute) {
      return slot;
    }
  }
  return null;
}

export function AppointmentsScreen({
  language,
  initialQuery = '',
  voiceState,
  isConversationActive,
  onRequestMic,
  onSpeakAndListen,
  onPauseVoice,
  onStopVoice,
  onBookingConfirmed,
  onReturnHome,
}: AppointmentsScreenProps) {
  const copy = WELCOME_COPY[language];
  const screenCopy = SCREEN_COPY[language];
  const ui = UI_COPY[language];

  const [allHospitals, setAllHospitals] = useState<HospitalRecord[]>([]);
  const [step, setStep] = useState<BookingStep>('city');
  const [selectedCity, setSelectedCity] = useState<string | null>(null);
  const [selectedDepartment, setSelectedDepartment] = useState<string | null>(null);
  const [selectedHospitalId, setSelectedHospitalId] = useState<string | null>(null);
  const [selectedDoctorId, setSelectedDoctorId] = useState<string | null>(null);
  const [dateLabel, setDateLabel] = useState<'Today' | 'Tomorrow' | 'Day After Tomorrow'>('Tomorrow');
  const [selectedSlot, setSelectedSlot] = useState<string | null>(null);
  const [confirmedBooking, setConfirmedBooking] = useState<AppointmentRecord | null>(null);
  const [transcript, setTranscript] = useState(initialQuery);
  const [textInput, setTextInput] = useState('');
  const [assistantMessage, setAssistantMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const hasInitializedRef = useRef(false);
  const lastSpokenPromptRef = useRef('');
  const isBookingInFlightRef = useRef(false);
  const confirmEnteredAtRef = useRef(0);

  const filteredHospitals = useMemo(() => {
    return allHospitals.filter((h) => {
      if (selectedCity && h.city.toLowerCase() !== selectedCity.toLowerCase()) return false;
      if (
        selectedDepartment &&
        !h.doctors.some((d) => d.specialty.toLowerCase() === selectedDepartment.toLowerCase())
      ) {
        return false;
      }
      return true;
    });
  }, [allHospitals, selectedCity, selectedDepartment]);

  const availableDepartments = useMemo(() => {
    const cityHospitals = selectedCity
      ? allHospitals.filter((h) => h.city.toLowerCase() === selectedCity.toLowerCase())
      : allHospitals;
    const set = new Set<string>();
    cityHospitals.forEach((h) => h.doctors.forEach((d) => set.add(d.specialty)));
    return DEPARTMENTS.filter((dept) => set.has(dept));
  }, [allHospitals, selectedCity]);

  const selectedHospital = useMemo(
    () => filteredHospitals.find((h) => h.id === selectedHospitalId) || null,
    [filteredHospitals, selectedHospitalId]
  );

  const filteredDoctors = useMemo(() => {
    if (!selectedHospital) return [];
    if (!selectedDepartment) return selectedHospital.doctors;
    return selectedHospital.doctors.filter(
      (d) => d.specialty.toLowerCase() === selectedDepartment.toLowerCase()
    );
  }, [selectedDepartment, selectedHospital]);

  const selectedDoctor = useMemo(
    () => filteredDoctors.find((d) => d.id === selectedDoctorId) || null,
    [filteredDoctors, selectedDoctorId]
  );

  // Refs for voice callback access without stale closures
  const stateRef = useRef({
    step,
    allHospitals,
    selectedCity,
    selectedDepartment,
    selectedHospitalId,
    selectedDoctorId,
    dateLabel,
    selectedSlot,
    filteredHospitals,
    filteredDoctors,
    selectedHospital,
    selectedDoctor,
  });
  stateRef.current = {
    step,
    allHospitals,
    selectedCity,
    selectedDepartment,
    selectedHospitalId,
    selectedDoctorId,
    dateLabel,
    selectedSlot,
    filteredHospitals,
    filteredDoctors,
    selectedHospital,
    selectedDoctor,
  };

  const handleVoiceInputRef = useRef<(spoken: string) => void>(() => {});

  const speakStepPrompt = useCallback(
    (msg: string) => {
      lastSpokenPromptRef.current = msg;
      setAssistantMessage(msg);
      onSpeakAndListen(msg, language, (spoken) => handleVoiceInputRef.current(spoken));
    },
    [language, onSpeakAndListen]
  );

  const promptForStep = useCallback(
    (
      targetStep: BookingStep,
      ctx?: {
        city?: string | null;
        dept?: string | null;
        hospital?: HospitalRecord | null;
        doctor?: DoctorProfile | null;
        date?: 'Today' | 'Tomorrow' | 'Day After Tomorrow';
        slot?: string | null;
        hospitalsList?: HospitalRecord[];
        doctorsList?: DoctorProfile[];
      }
    ) => {
      const city = ctx?.city !== undefined ? ctx.city : stateRef.current.selectedCity;
      const dept = ctx?.dept !== undefined ? ctx.dept : stateRef.current.selectedDepartment;
      const hosp = ctx?.hospital !== undefined ? ctx.hospital : stateRef.current.selectedHospital;
      const doc = ctx?.doctor !== undefined ? ctx.doctor : stateRef.current.selectedDoctor;
      const date = ctx?.date || stateRef.current.dateLabel;
      const slot = ctx?.slot !== undefined ? ctx.slot : stateRef.current.selectedSlot;
      const hospList = ctx?.hospitalsList || stateRef.current.filteredHospitals;
      const docList = ctx?.doctorsList || stateRef.current.filteredDoctors;

      if (targetStep === 'city') {
        const msg: Record<SupportedLanguage, string> = {
          en: 'Which city would you prefer for your appointment? For example, Chennai, Coimbatore, Madurai, or Bengaluru.',
          ta: 'எந்த நகரத்தில் மருத்துவமனை வேண்டும்? உதாரணமாக சென்னை, கோவை, மதுரை அல்லது திருச்சி.',
          hi: 'आप किस शहर में अपॉइंटमेंट चाहते हैं? जैसे चेन्नई, कोयंबटूर, मदुरै या दिल्ली।',
        };
        speakStepPrompt(msg[language]);
        return;
      }

      if (targetStep === 'department') {
        const cityDisplay = city ? localizeCity(city, language) : '';
        const msg: Record<SupportedLanguage, string> = {
          en: `Got ${cityDisplay}. Which medical department do you need? For example, General Medicine, Cardiology, or Orthopedics.`,
          ta: `${cityDisplay} தேர்ந்தெடுக்கப்பட்டது. எந்த மருத்துவப் பிரிவு வேண்டும்? உதாரணமாக பொது மருத்துவம், இதய மருத்துவம் அல்லது எலும்பு மருத்துவம்.`,
          hi: `${cityDisplay} चुना गया। आपको कौन सा विभाग चाहिए? जैसे सामान्य चिकित्सा, हृदय रोग या हड्डी रोग।`,
        };
        speakStepPrompt(msg[language]);
        return;
      }

      if (targetStep === 'hospital') {
        const cityDisplay = city ? localizeCity(city, language) : '';
        const names = hospList.map((h) => h.name).join(', ');
        const msg: Record<SupportedLanguage, string> = {
          en: `Found ${hospList.length} prototype hospitals in ${cityDisplay}: ${names}. Which hospital would you like?`,
          ta: `${cityDisplay}-ல் ${hospList.length} மாதிரி மருத்துவமனைகள் உள்ளன: ${names}. எந்த மருத்துவமனை வேண்டும்?`,
          hi: `${cityDisplay} में ${hospList.length} प्रोटोटाइप अस्पताल उपलब्ध हैं: ${names}। आप कौन सा अस्पताल चुनेंगे?`,
        };
        speakStepPrompt(msg[language]);
        return;
      }

      if (targetStep === 'doctor') {
        const names = docList
          .map((d) => `${d.name} (${localizeDepartment(d.specialty, language)})`)
          .join(', ');
        const msg: Record<SupportedLanguage, string> = {
          en: `Doctors available at ${hosp?.name}: ${names}. Which doctor would you like?`,
          ta: `${hosp?.name}-ல் உள்ள மருத்துவர்கள்: ${names}. எந்த மருத்துவரைத் தேர்ந்தெடுக்கலாம்?`,
          hi: `${hosp?.name} में उपलब्ध डॉक्टर: ${names}। आप किस डॉक्टर से मिलना चाहेंगे?`,
        };
        speakStepPrompt(msg[language]);
        return;
      }

      if (targetStep === 'slot') {
        const slots = doc?.availableSlots.join(', ') || '';
        const msg: Record<SupportedLanguage, string> = {
          en: `Available slots with ${doc?.name} on ${date}: ${slots}. Which date and time slot would you prefer?`,
          ta: `${doc?.name} உடன் ${date} அன்று உள்ள நேரங்கள்: ${slots}. எந்த நேரம் வேண்டும்?`,
          hi: `${doc?.name} के साथ ${date} के उपलब्ध स्लॉट: ${slots}। आप कौन सा समय चुनेंगे?`,
        };
        speakStepPrompt(msg[language]);
        return;
      }

      if (targetStep === 'confirm') {
        confirmEnteredAtRef.current = performance.now();
        const cityDisplay = city ? localizeCity(city, language) : '';
        const deptLabel = localizeDepartment(dept || doc?.specialty || '', language);
        const msg: Record<SupportedLanguage, string> = {
          en: `Summary: ${doc?.name} (${deptLabel}) at ${hosp?.name}, ${cityDisplay} on ${date} at ${slot}. Say yes to confirm this prototype booking.`,
          ta: `சுருக்கம்: ${cityDisplay}, ${hosp?.name}-ல் ${doc?.name} (${deptLabel}) உடன் ${date}, ${slot} மணிக்கு. உறுதிப்படுத்த "சரி" என்று சொல்லுங்கள்.`,
          hi: `सारांश: ${cityDisplay}, ${hosp?.name} में ${doc?.name} (${deptLabel}) के साथ ${date} को ${slot} बजे। पुष्टि के लिए "हाँ" बोलें।`,
        };
        speakStepPrompt(msg[language]);
      }
    },
    [language, speakStepPrompt]
  );

  const selectHospitalRecord = useCallback(
    (hospital: HospitalRecord) => {
      setSelectedHospitalId(hospital.id);
      setSelectedDoctorId(null);
      setSelectedSlot(null);
      const docs = stateRef.current.selectedDepartment
        ? hospital.doctors.filter(
            (d) => d.specialty.toLowerCase() === stateRef.current.selectedDepartment!.toLowerCase()
          )
        : hospital.doctors;
      setStep('doctor');
      promptForStep('doctor', { hospital, doctorsList: docs });
    },
    [promptForStep]
  );

  const handleConfirmBooking = useCallback(async () => {
    const { selectedHospital: hosp, selectedDoctor: doc, selectedSlot: slot, dateLabel: date } =
      stateRef.current;
    if (!hosp || !doc || !slot || isBookingInFlightRef.current) return;

    isBookingInFlightRef.current = true;
    setLoading(true);
    setErrorMessage('');
    try {
      const response = await bookAppointment({
        hospitalId: hosp.id,
        doctorId: doc.id,
        slot,
        dateLabel: date,
        language,
        consentGiven: true,
      });
      setConfirmedBooking(response.booking);
      setAssistantMessage(response.confirmationMessage);
      onBookingConfirmed(response.booking);
      onSpeakAndListen(
        `${response.confirmationMessage} Say go home to return to the dashboard.`,
        language,
        (nextSpoken) => {
          const lower = nextSpoken.toLowerCase();
          if (lower.includes('home') || lower.includes('dashboard') || lower.includes('back')) {
            onReturnHome();
          }
        }
      );
    } catch (error) {
      const errMsg = error instanceof Error ? error.message : 'Unable to confirm booking.';
      setErrorMessage(errMsg);
      speakStepPrompt(errMsg);
    } finally {
      isBookingInFlightRef.current = false;
      setLoading(false);
    }
  }, [language, onBookingConfirmed, onReturnHome, onSpeakAndListen, speakStepPrompt]);

  const handleResetToStep = useCallback(
    (targetStep: BookingStep, speak = true) => {
      setErrorMessage('');
      if (targetStep === 'city') {
        setSelectedCity(null);
        setSelectedDepartment(null);
        setSelectedHospitalId(null);
        setSelectedDoctorId(null);
        setSelectedSlot(null);
        setStep('city');
        if (speak) promptForStep('city', { city: null, dept: null, hospital: null, doctor: null, slot: null });
      } else if (targetStep === 'department') {
        setSelectedDepartment(null);
        setSelectedHospitalId(null);
        setSelectedDoctorId(null);
        setSelectedSlot(null);
        setStep('department');
        if (speak) promptForStep('department', { dept: null, hospital: null, doctor: null, slot: null });
      } else if (targetStep === 'hospital') {
        setSelectedHospitalId(null);
        setSelectedDoctorId(null);
        setSelectedSlot(null);
        setStep('hospital');
        if (speak) promptForStep('hospital', { hospital: null, doctor: null, slot: null });
      } else if (targetStep === 'doctor') {
        setSelectedDoctorId(null);
        setSelectedSlot(null);
        setStep('doctor');
        if (speak) promptForStep('doctor', { doctor: null, slot: null });
      } else if (targetStep === 'slot') {
        setSelectedSlot(null);
        setStep('slot');
        if (speak) promptForStep('slot', { slot: null });
      }
    },
    [promptForStep]
  );

  const processVoiceOrText = useCallback(
    async (spokenText: string) => {
      const trimmed = spokenText.trim();
      if (!trimmed) return;
      setTranscript(trimmed);
      setErrorMessage('');
      const lower = trimmed.toLowerCase();
      const curr = stateRef.current;

      // Global step navigation inside booking flow
      if (/\b(restart|start over)\b|மீண்டும் தொடங்கு|फिर से शुरू/.test(lower)) {
        handleResetToStep('city', true);
        return;
      }

      if (/\b(repeat|say again)\b|திரும்ப|दोहरा/.test(lower) && lastSpokenPromptRef.current) {
        speakStepPrompt(lastSpokenPromptRef.current);
        return;
      }

      if (/\b(back|previous)\b|பின்னால்|वापस/.test(lower)) {
        const idx = STEPS_ORDER.indexOf(curr.step);
        if (idx > 0) {
          handleResetToStep(STEPS_ORDER[idx - 1], true);
        } else {
          promptForStep('city');
        }
        return;
      }

      if (lower.includes('change city') || lower.includes('different city')) {
        handleResetToStep('city', true);
        return;
      }
      if (lower.includes('change department')) {
        handleResetToStep('department', true);
        return;
      }
      if (lower.includes('change hospital')) {
        handleResetToStep('hospital', true);
        return;
      }
      if (lower.includes('change doctor')) {
        handleResetToStep('doctor', true);
        return;
      }
      if (lower.includes('change slot') || lower.includes('change time')) {
        handleResetToStep('slot', true);
        return;
      }

      // Confirmation step: never restart search or mis-trigger on negative/ambiguous/stale replies
      if (curr.step === 'confirm') {
        if (performance.now() - confirmEnteredAtRef.current < 400) {
          return;
        }
        if (isNegativeResponse(lower) || lower.includes('cancel')) {
          handleResetToStep('slot', true);
          return;
        }
        if (isAffirmativeResponse(lower)) {
          await handleConfirmBooking();
          return;
        }
        const clarifyConfirm: Record<SupportedLanguage, string> = {
          en: 'Please say yes to confirm booking, or say no to change the time slot.',
          ta: 'பதிவை உறுதிப்படுத்த "சரி" என்று சொல்லுங்கள், அல்லது மாற்ற "வேண்டாம்" என்று சொல்லுங்கள்.',
          hi: 'बुकिंग कन्फर्म करने के लिए "हाँ" बोलें, या बदलने के लिए "नहीं" बोलें।',
        };
        speakStepPrompt(clarifyConfirm[language]);
        return;
      }

      // Extract entities from multi-slot or single-slot utterances
      const matchedCity =
        CITIES.find((c) => CITY_SYNONYMS[c]?.some((syn) => lower.includes(syn))) || null;
      const matchedDept =
        DEPARTMENTS.find((d) => DEPARTMENT_SYNONYMS[d]?.some((syn) => lower.includes(syn))) || null;
      const matchedDate = detectDateFromText(lower);

      let nextCity = curr.selectedCity;
      let nextDept = curr.selectedDepartment;
      let nextHospId = curr.selectedHospitalId;
      let nextDocId = curr.selectedDoctorId;
      let nextDate = curr.dateLabel;
      let nextSlot = curr.selectedSlot;

      if (matchedDate) {
        nextDate = matchedDate;
        setDateLabel(matchedDate);
      }

      if (matchedCity && matchedCity !== nextCity) {
        nextCity = matchedCity;
        setSelectedCity(matchedCity);
        // Reset dependent selections when city changes
        nextHospId = null;
        nextDocId = null;
        nextSlot = null;
        setSelectedHospitalId(null);
        setSelectedDoctorId(null);
        setSelectedSlot(null);
      }

      if (matchedDept && matchedDept !== nextDept) {
        nextDept = matchedDept;
        setSelectedDepartment(matchedDept);
        nextHospId = null;
        nextDocId = null;
        nextSlot = null;
        setSelectedHospitalId(null);
        setSelectedDoctorId(null);
        setSelectedSlot(null);
      }

      const candidateHospitals = curr.allHospitals.filter((h) => {
        if (nextCity && h.city.toLowerCase() !== nextCity.toLowerCase()) return false;
        if (
          nextDept &&
          !h.doctors.some((d) => d.specialty.toLowerCase() === nextDept!.toLowerCase())
        ) {
          return false;
        }
        return true;
      });

      // Context-aware hospital matching (aliases, transliterations, abbreviations, ordinals)
      const ord = detectOrdinalIndex(lower);
      const hospMatches = matchHospitalCandidates(trimmed, candidateHospitals);
      if (curr.step === 'hospital' && hospMatches.length > 1) {
        const clarifyHosp: Record<SupportedLanguage, string> = {
          en: `Multiple hospitals matched: ${hospMatches.map((h) => h.name).join(', ')}. Please say the full name or first/second.`,
          ta: `பல மருத்துவமனைகள் பொருந்தின: ${hospMatches.map((h) => h.name).join(', ')}. முழுப் பெயர் அல்லது முதல்/இரண்டாவது எனக் கூறவும்.`,
          hi: `एक से अधिक अस्पताल मिले: ${hospMatches.map((h) => h.name).join(', ')}। कृपया पूरा नाम या पहला/दूसरा बोलें।`,
        };
        speakStepPrompt(clarifyHosp[language]);
        return;
      }
      let matchedHospital = hospMatches.length === 1 ? hospMatches[0] : null;
      if (!matchedHospital && curr.step === 'hospital' && ord !== null && candidateHospitals[ord]) {
        matchedHospital = candidateHospitals[ord];
      }
      if (matchedHospital && curr.step === 'hospital' && !/\b\d{1,2}(?::\d{2})?\s*(?:am|pm)\b/i.test(lower)) {
        selectHospitalRecord(matchedHospital);
        return;
      }
      if (matchedHospital && matchedHospital.id !== nextHospId) {
        nextHospId = matchedHospital.id;
        setSelectedHospitalId(matchedHospital.id);
        nextDocId = null;
        nextSlot = null;
        setSelectedDoctorId(null);
        setSelectedSlot(null);
      }

      const activeHosp = candidateHospitals.find((h) => h.id === nextHospId) || null;
      const candidateDoctors = activeHosp
        ? nextDept
          ? activeHosp.doctors.filter((d) => d.specialty.toLowerCase() === nextDept!.toLowerCase())
          : activeHosp.doctors
        : [];

      const docMatches = matchDoctorCandidates(trimmed, candidateDoctors);
      if (curr.step === 'doctor' && docMatches.length > 1) {
        const clarifyDoc: Record<SupportedLanguage, string> = {
          en: `Multiple doctors matched: ${docMatches.map((d) => d.name).join(', ')}. Please clarify.`,
          ta: `பல மருத்துவர்கள் பொருந்தினர்: ${docMatches.map((d) => d.name).join(', ')}. தெளிவுபடுத்தவும்.`,
          hi: `एक से अधिक डॉक्टर मिले: ${docMatches.map((d) => d.name).join(', ')}। कृपया स्पष्ट करें।`,
        };
        speakStepPrompt(clarifyDoc[language]);
        return;
      }
      let matchedDoctor = docMatches.length === 1 ? docMatches[0] : null;
      if (!matchedDoctor && curr.step === 'doctor' && ord !== null && candidateDoctors[ord]) {
        matchedDoctor = candidateDoctors[ord];
      }
      // Auto-select if only 1 doctor matches the selected hospital & department
      if (!matchedDoctor && activeHosp && candidateDoctors.length === 1 && curr.step !== 'doctor') {
        matchedDoctor = candidateDoctors[0];
      }
      if (matchedDoctor && matchedDoctor.id !== nextDocId) {
        nextDocId = matchedDoctor.id;
        setSelectedDoctorId(matchedDoctor.id);
        nextSlot = null;
        setSelectedSlot(null);
      }

      const activeDoc = candidateDoctors.find((d) => d.id === nextDocId) || null;
      const matchedSlot = activeDoc ? matchSlotFromText(lower, activeDoc.availableSlots) : null;
      if (matchedSlot) {
        nextSlot = matchedSlot;
        setSelectedSlot(matchedSlot);
      }

      // Determine the next missing step
      if (!nextCity) {
        setStep('city');
        const unsupportedMsg: Record<SupportedLanguage, string> = {
          en: 'Please choose one of the supported prototype cities: Chennai, Coimbatore, Madurai, Trichy, Salem, Tirunelveli, Bengaluru, Hyderabad, Kochi, Mumbai, Delhi, or Pune.',
          ta: 'தயவுசெய்து ஆதரிக்கப்படும் நகரங்களில் ஒன்றைத் தேர்ந்தெடுக்கவும்: சென்னை, கோவை, மதுரை, திருச்சி, சேலம், பெங்களூரு, ஹைதராபாத், கொச்சி, மும்பை, டெல்லி அல்லது புனே.',
          hi: 'कृपया समर्थित शहरों में से एक चुनें: चेन्नई, कोयंबटूर, मदुरै, त्रिची, सलेम, बेंगलुरु, हैदराबाद, कोच्चि, मुंबई, दिल्ली या पुणे।',
        };
        speakStepPrompt(unsupportedMsg[language]);
        return;
      }

      if (!nextDept) {
        setStep('department');
        promptForStep('department', { city: nextCity });
        return;
      }

      if (candidateHospitals.length === 0) {
        setStep('department');
        const noHospMsg: Record<SupportedLanguage, string> = {
          en: `No ${nextDept} prototype hospital found in ${nextCity}. Please choose another department or city.`,
          ta: `${nextCity}-ல் ${nextDept} பிரிவுக்கான மாதிரி மருத்துவமனை இல்லை. வேறு பிரிவைத் தேர்ந்தெடுக்கவும்.`,
          hi: `${nextCity} में ${nextDept} के लिए कोई प्रोटोटाइप अस्पताल नहीं मिला। कृपया दूसरा विभाग चुनें।`,
        };
        speakStepPrompt(noHospMsg[language]);
        return;
      }

      if (!activeHosp) {
        setStep('hospital');
        promptForStep('hospital', { city: nextCity, dept: nextDept, hospitalsList: candidateHospitals });
        return;
      }

      if (!activeDoc) {
        setStep('doctor');
        promptForStep('doctor', {
          city: nextCity,
          dept: nextDept,
          hospital: activeHosp,
          doctorsList: candidateDoctors,
        });
        return;
      }

      if (!nextSlot) {
        setStep('slot');
        promptForStep('slot', {
          city: nextCity,
          dept: nextDept,
          hospital: activeHosp,
          doctor: activeDoc,
          date: nextDate,
        });
        return;
      }

      setStep('confirm');
      promptForStep('confirm', {
        city: nextCity,
        dept: nextDept,
        hospital: activeHosp,
        doctor: activeDoc,
        date: nextDate,
        slot: nextSlot,
      });
    },
    [
      handleConfirmBooking,
      handleResetToStep,
      language,
      promptForStep,
      selectHospitalRecord,
      speakStepPrompt,
    ]
  );

  useEffect(() => {
    handleVoiceInputRef.current = (spoken) => {
      void processVoiceOrText(spoken);
    };
  }, [processVoiceOrText]);

  useEffect(() => {
    let active = true;
    searchHospitals('', language)
      .then((res) => {
        if (!active) return;
        setAllHospitals(res.hospitals);
        if (!hasInitializedRef.current) {
          hasInitializedRef.current = true;
          if (initialQuery.trim()) {
            void processVoiceOrText(initialQuery);
          } else {
            promptForStep('city');
          }
        }
      })
      .catch((error) => {
        if (active) {
          setErrorMessage(error instanceof Error ? error.message : 'Unable to load hospitals.');
        }
      });
    return () => {
      active = false;
    };
  }, [initialQuery, language, processVoiceOrText, promptForStep]);

  const handleTextSubmit = (e: FormEvent) => {
    e.preventDefault();
    const val = textInput.trim();
    if (!val) return;
    setTextInput('');
    void processVoiceOrText(val);
  };

  if (confirmedBooking) {
    return (
      <div className="animate-page-in mx-auto max-w-3xl">
        <div className="glass-panel rounded-3xl p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-800">
              <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
              <span>{confirmedBooking.status}</span>
            </span>
            <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
              {screenCopy.prototypeBadge}
            </span>
          </div>

          <div className="mt-4 flex items-center gap-4">
            <img
              src="/images/doctor-avatar.jpg"
              alt={confirmedBooking.doctorName}
              className="h-14 w-14 rounded-2xl border border-teal-200 object-cover"
            />
            <div>
              <h1 className="text-xl font-extrabold text-slate-900 sm:text-2xl">
                {confirmedBooking.doctorName}
              </h1>
              <p className="text-sm font-medium text-teal-800">
                {confirmedBooking.specialty} · {confirmedBooking.hospitalName}
              </p>
            </div>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="glass-card rounded-2xl p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">{ui.dateLabel}</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{confirmedBooking.dateLabel}</p>
            </div>
            <div className="glass-card rounded-2xl p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">{ui.slotLabel}</p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">{confirmedBooking.slot}</p>
            </div>
            <div className="glass-card rounded-2xl p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-500">{ui.refLabel}</p>
              <p className="mt-0.5 text-sm font-bold text-teal-800">
                {confirmedBooking.bookingReference}
              </p>
            </div>
          </div>

          {assistantMessage && (
            <div className="mt-4 rounded-2xl border border-teal-200 bg-teal-50/85 px-4 py-2.5 text-xs font-medium text-teal-950 sm:text-sm">
              {assistantMessage}
            </div>
          )}

          <div className="mt-5 flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              onClick={onReturnHome}
              className="flex-1 rounded-2xl bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-95"
            >
              {ui.returnHome}
            </button>
            <button
              type="button"
              onClick={() => {
                setConfirmedBooking(null);
                handleResetToStep('city', true);
              }}
              className="flex-1 rounded-2xl border border-teal-200 bg-white/85 px-5 py-3 text-sm font-bold text-slate-800 hover:bg-white"
            >
              {ui.bookAnother}
            </button>
          </div>
        </div>
      </div>
    );
  }

  const currentStepIdx = STEPS_ORDER.indexOf(step);

  return (
    <div className="animate-page-in space-y-3">
      {/* Header + Voice Interface */}
      <div className="glass-panel rounded-3xl p-4">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
              {screenCopy.appointmentsTitle}
            </h1>
            <p className="text-xs text-slate-600">{screenCopy.appointmentsSub}</p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-800">
            {screenCopy.prototypeBadge}
          </span>
        </div>

        {/* Voice Bar + Controls + Text Fallback */}
        <div className="flex flex-col gap-2.5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <VoiceWaveIndicator
              language={language}
              voiceState={voiceState}
              onMicClick={() => onRequestMic((s) => handleVoiceInputRef.current(s))}
            />
            {(isConversationActive || voiceState === 'listening' || voiceState === 'responding') && (
              <>
                <button
                  type="button"
                  onClick={onPauseVoice}
                  className="inline-flex items-center gap-1 rounded-full border border-white/90 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700 shadow-xs"
                >
                  <Pause className="h-3 w-3 text-teal-600" aria-hidden="true" />
                  <span>{copy.pauseButton}</span>
                </button>
                <button
                  type="button"
                  onClick={onStopVoice}
                  className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-bold text-rose-700"
                >
                  <Square className="h-3 w-3" aria-hidden="true" />
                  <span>{copy.stopButton}</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => handleResetToStep('city', true)}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-white/85 px-3 py-1.5 text-xs font-bold text-slate-700"
            >
              <RotateCcw className="h-3 w-3 text-indigo-600" aria-hidden="true" />
              <span>{ui.restart}</span>
            </button>
          </div>

          <form onSubmit={handleTextSubmit} className="flex min-w-0 flex-1 items-center gap-2 lg:max-w-md">
            <input
              type="text"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
              placeholder={ui.textPlaceholder}
              aria-label={ui.textPlaceholder}
              className="min-w-0 flex-1 rounded-full border border-white/90 bg-white/85 px-3.5 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-400"
            />
            <button
              type="submit"
              className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gradient-to-r from-teal-500 to-indigo-500 px-3.5 py-2 text-xs font-bold text-white shadow-xs"
            >
              <Send className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{copy.sendButton}</span>
            </button>
          </form>
        </div>

        {/* Assistant Prompt & Heard Transcript */}
        {(assistantMessage || transcript) && (
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-teal-200/80 bg-teal-50/80 px-3.5 py-2 text-xs text-teal-950">
            <span className="font-medium">{assistantMessage}</span>
            {transcript && (
              <span className="rounded-full bg-white/90 px-2.5 py-0.5 text-[11px] font-semibold text-teal-800">
                “{transcript}”
              </span>
            )}
          </div>
        )}

        {errorMessage && (
          <div className="mt-2 rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-medium text-rose-800">
            {errorMessage}
          </div>
        )}
      </div>

      {/* Step Progress Indicator + Summary Pills */}
      <div className="glass-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          {STEPS_ORDER.map((s, idx) => {
            const isCurrent = s === step;
            const isDone = idx < currentStepIdx;
            return (
              <button
                key={s}
                type="button"
                disabled={!isDone}
                onClick={() => isDone && handleResetToStep(s, true)}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold transition ${
                  isCurrent
                    ? 'bg-gradient-to-r from-teal-500 to-cyan-600 text-white shadow-xs'
                    : isDone
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-slate-100/80 text-slate-400'
                }`}
              >
                {isDone && <Check className="h-3 w-3" aria-hidden="true" />}
                <span>{ui.steps[s]}</span>
              </button>
            );
          })}
        </div>

        {/* Compact Selection Summary */}
        <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-teal-900">
          {selectedCity && (
            <span className="rounded-full bg-teal-50 px-2.5 py-0.5">
              {localizeCity(selectedCity, language)}
            </span>
          )}
          {selectedDepartment && (
            <span className="rounded-full bg-cyan-50 px-2.5 py-0.5">
              {localizeDepartment(selectedDepartment, language)}
            </span>
          )}
          {selectedHospital && (
            <span className="max-w-[10rem] truncate rounded-full bg-indigo-50 px-2.5 py-0.5">
              {selectedHospital.name}
            </span>
          )}
          {selectedDoctor && (
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5">{selectedDoctor.name}</span>
          )}
          {selectedSlot && (
            <span className="rounded-full bg-amber-50 px-2.5 py-0.5">
              {dateLabel} · {selectedSlot}
            </span>
          )}
        </div>
      </div>

      {/* Active Step Panel */}
      <div className="glass-panel rounded-3xl p-4">
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 className="text-sm font-bold text-slate-900 sm:text-base">
            {step === 'city'
              ? ui.chooseCity
              : step === 'department'
                ? ui.chooseDept
                : step === 'hospital'
                  ? ui.chooseHospital
                  : step === 'doctor'
                    ? ui.chooseDoctor
                    : step === 'slot'
                      ? ui.chooseSlot
                      : ui.confirmTitle}
          </h2>
          {currentStepIdx > 0 && (
            <button
              type="button"
              onClick={() => handleResetToStep(STEPS_ORDER[currentStepIdx - 1], true)}
              className="inline-flex items-center gap-1 rounded-full border border-teal-200 bg-white px-3 py-1 text-xs font-semibold text-teal-800 hover:bg-teal-50"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{ui.back}</span>
            </button>
          )}
        </div>

        {/* Step 1: City */}
        {step === 'city' && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 md:grid-cols-4">
            {CITIES.map((city) => (
              <button
                key={city}
                type="button"
                onClick={() => {
                  setSelectedCity(city);
                  setSelectedDepartment(null);
                  setSelectedHospitalId(null);
                  setSelectedDoctorId(null);
                  setSelectedSlot(null);
                  setStep('department');
                  promptForStep('department', { city });
                }}
                className="glass-card flex items-center gap-2 rounded-2xl px-3.5 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-teal-400 hover:bg-white"
              >
                <MapPin className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                <span className="truncate">{localizeCity(city, language)}</span>
              </button>
            ))}
          </div>
        )}

        {/* Step 2: Department */}
        {step === 'department' && (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {availableDepartments.map((dept) => (
              <button
                key={dept}
                type="button"
                onClick={() => {
                  setSelectedDepartment(dept);
                  setSelectedHospitalId(null);
                  setSelectedDoctorId(null);
                  setSelectedSlot(null);
                  const nextHospList = allHospitals.filter(
                    (h) =>
                      (!selectedCity || h.city.toLowerCase() === selectedCity.toLowerCase()) &&
                      h.doctors.some((d) => d.specialty.toLowerCase() === dept.toLowerCase())
                  );
                  setStep('hospital');
                  promptForStep('hospital', {
                    city: selectedCity,
                    dept,
                    hospitalsList: nextHospList,
                  });
                }}
                className="glass-card flex items-center gap-2 rounded-2xl px-3.5 py-3 text-left text-sm font-bold text-slate-800 transition hover:border-teal-400 hover:bg-white"
              >
                <Stethoscope className="h-4 w-4 shrink-0 text-cyan-600" aria-hidden="true" />
                <span className="truncate">{localizeDepartment(dept, language)}</span>
              </button>
            ))}
          </div>
        )}

        {/* Step 3: Hospital */}
        {step === 'hospital' && (
          <div className="grid max-h-[42vh] gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3">
            {filteredHospitals.map((hospital) => (
              <button
                key={hospital.id}
                type="button"
                onClick={() => selectHospitalRecord(hospital)}
                className="glass-card overflow-hidden rounded-2xl text-left transition hover:border-teal-400"
              >
                <div className="relative h-20 w-full overflow-hidden">
                  <img
                    src="/images/hospital-sample.jpg"
                    alt={hospital.name}
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute right-2 top-2 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {ui.available}
                  </span>
                </div>
                <div className="p-3">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Hospital className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
                    <span className="truncate">{hospital.name}</span>
                  </p>
                  <p className="mt-0.5 truncate text-xs text-slate-500">{hospital.area}</p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 4: Doctor */}
        {step === 'doctor' && (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {filteredDoctors.map((doc) => (
              <button
                key={doc.id}
                type="button"
                onClick={() => {
                  setSelectedDoctorId(doc.id);
                  setSelectedSlot(null);
                  setStep('slot');
                  promptForStep('slot', { doctor: doc });
                }}
                className="glass-card flex items-center gap-3 rounded-2xl p-3.5 text-left transition hover:border-teal-400"
              >
                <img
                  src="/images/doctor-avatar.jpg"
                  alt={doc.name}
                  className="h-12 w-12 shrink-0 rounded-2xl border border-teal-200 object-cover"
                />
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{doc.name}</p>
                  <p className="text-xs font-medium text-teal-700">
                    {localizeDepartment(doc.specialty, language)}
                  </p>
                  <p className="mt-0.5 text-[11px] text-slate-500">
                    {doc.availableSlots.length} slots
                  </p>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Step 5: Date & Slot */}
        {step === 'slot' && selectedDoctor && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {DATE_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDateLabel(opt.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-bold transition ${
                    dateLabel === opt.id
                      ? 'border-teal-600 bg-teal-600 text-white'
                      : 'border-teal-200 bg-white text-teal-800 hover:bg-teal-50'
                  }`}
                >
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{opt.label[language]}</span>
                </button>
              ))}
            </div>

            <div className="flex flex-wrap gap-2.5">
              {selectedDoctor.availableSlots.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  onClick={() => {
                    setSelectedSlot(slot);
                    setStep('confirm');
                    promptForStep('confirm', { slot });
                  }}
                  className="rounded-2xl border border-teal-200 bg-white px-5 py-3 text-sm font-bold text-slate-800 shadow-xs transition hover:border-teal-500 hover:bg-teal-50"
                >
                  {slot}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Step 6: Confirm */}
        {step === 'confirm' && selectedHospital && selectedDoctor && selectedSlot && (
          <div className="space-y-4">
            <div className="glass-card grid gap-3 rounded-2xl p-4 sm:grid-cols-3">
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {ui.steps.hospital}
                </p>
                <p className="text-sm font-bold text-slate-900">{selectedHospital.name}</p>
                <p className="text-xs text-slate-500">{selectedHospital.area}</p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {ui.steps.doctor}
                </p>
                <p className="text-sm font-bold text-slate-900">{selectedDoctor.name}</p>
                <p className="text-xs text-teal-700">
                  {localizeDepartment(selectedDoctor.specialty, language)}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-500">
                  {ui.dateLabel} &amp; {ui.slotLabel}
                </p>
                <p className="text-sm font-bold text-slate-900">
                  {dateLabel} · {selectedSlot}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={loading}
                onClick={() => void handleConfirmBooking()}
                className="flex-1 rounded-2xl bg-gradient-to-r from-teal-600 via-cyan-600 to-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-95 disabled:opacity-60"
              >
                {loading ? ui.bookingInProgress : ui.confirmBtn}
              </button>
              <button
                type="button"
                onClick={() => {
                  stopVoiceCapture();
                  stopSpeaking();
                  handleResetToStep('slot', true);
                }}
                className="rounded-2xl border border-teal-200 bg-white px-4 py-3 text-sm font-bold text-slate-700 hover:bg-teal-50"
              >
                {ui.back}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
