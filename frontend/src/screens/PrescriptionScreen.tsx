import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  AlertTriangle,
  Camera,
  CheckCircle2,
  Edit3,
  FileScan,
  Loader2,
  Mic,
  Pill,
  RefreshCw,
  ShieldCheck,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import {
  isAffirmativeResponse,
  isNegativeResponse,
  speakText,
  stopSpeaking,
  stopVoiceCapture,
} from '../modules/speech/voiceEngine';
import { VoiceWaveIndicator } from '../components/VoiceWaveIndicator';
import {
  analyzePrescriptionImage,
  PrescriptionApiError,
  type PrescriptionMedicine,
} from '../services/api';
import { SCREEN_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface PrescriptionScreenProps {
  language: SupportedLanguage;
  voiceState?: VoiceState;
  isVerified: boolean;
  hasActiveSchedule?: boolean;
  onVerifySchedule: () => void;
  onSaveToReminders?: (medicines: PrescriptionMedicine[]) => {
    addedCount: number;
    totalCount: number;
  };
  onRequestMic?: (onTranscript: (text: string) => void) => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

type AnalysisStage = 'idle' | 'consent' | 'analyzing' | 'retake_needed' | 'ready' | 'error';
type VoiceDialogStage =
  | 'awaiting_upload'
  | 'ask_explain'
  | 'explaining'
  | 'ask_verify'
  | 'ask_save_reminders'
  | 'ask_replace_confirm'
  | 'done';

const AI_CONSENT_STORAGE_KEY = 'nalam_rx_ai_consent';

function getStoredAiConsent(): boolean {
  if (typeof window === 'undefined') return false;
  return window.localStorage.getItem(AI_CONSENT_STORAGE_KEY) === 'true';
}

type SchedulePeriod = 'morning' | 'afternoon' | 'night';

function detectSchedulePeriod(timing: string, frequency?: string | null): SchedulePeriod {
  const combined = `${timing} ${frequency || ''}`.toLowerCase();
  if (
    combined.includes('night') ||
    combined.includes('evening') ||
    combined.includes('dinner') ||
    combined.includes('bed') ||
    combined.includes('pm') && !combined.includes('12:') && !combined.includes('1:') && !combined.includes('2:') && !combined.includes('3:') && !combined.includes('4:') ||
    combined.includes('இரவு') ||
    combined.includes('மாலை') ||
    combined.includes('रात')
  ) {
    return 'night';
  }
  if (
    combined.includes('afternoon') ||
    combined.includes('noon') ||
    combined.includes('lunch') ||
    combined.includes('12:') ||
    combined.includes('1:') ||
    combined.includes('2:') ||
    combined.includes('3:') ||
    combined.includes('4:') ||
    combined.includes('மதியம்') ||
    combined.includes('दोपहर')
  ) {
    return 'afternoon';
  }
  return 'morning';
}

function SchedulePeriodBadge({
  period,
  language,
}: {
  period: SchedulePeriod;
  language: SupportedLanguage;
}) {
  const labels: Record<SchedulePeriod, Record<SupportedLanguage, string>> = {
    morning: { en: 'Morning', ta: 'காலை', hi: 'सुबह' },
    afternoon: { en: 'Afternoon', ta: 'மதியம்', hi: 'दोपहर' },
    night: { en: 'Night', ta: 'இரவு', hi: 'रात' },
  };

  if (period === 'morning') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800 border border-amber-200/80">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <path d="M4 18h16" stroke="#d97706" strokeWidth="2" strokeLinecap="round" />
          <path d="M7 18a5 5 0 0 1 10 0" fill="#fbbf24" stroke="#d97706" strokeWidth="1.5" />
          <path d="M12 6v3M6.5 9.5l2 2M17.5 9.5l-2 2" stroke="#f59e0b" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
        <span>{labels.morning[language]}</span>
      </span>
    );
  }
  if (period === 'afternoon') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-semibold text-orange-800 border border-orange-200/80">
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
          <circle cx="12" cy="12" r="4.5" fill="#fb923c" stroke="#ea580c" strokeWidth="1.5" />
          <path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M18.4 5.6l-1.8 1.8M7.4 16.6l-1.8 1.8" stroke="#f97316" strokeWidth="1.6" strokeLinecap="round" />
        </svg>
        <span>{labels.afternoon[language]}</span>
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-800 border border-indigo-200/80">
      <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
        <path
          d="M15.5 4.5a7.5 7.5 0 1 0 4 13.8A6.5 6.5 0 0 1 15.5 4.5Z"
          fill="#818cf8"
          stroke="#4f46e5"
          strokeWidth="1.5"
        />
        <circle cx="17.5" cy="7.5" r="1" fill="#6366f1" />
      </svg>
      <span>{labels.night[language]}</span>
    </span>
  );
}

function localizeMeal(
  meal: PrescriptionMedicine['mealInstruction'],
  language: SupportedLanguage
): string {
  const map: Record<PrescriptionMedicine['mealInstruction'], Record<SupportedLanguage, string>> = {
    'Before food': { en: 'Before food', ta: 'உணவுக்கு முன்', hi: 'खाने से पहले' },
    'After food': { en: 'After food', ta: 'உணவுக்குப் பிறகு', hi: 'खाने के बाद' },
    'With food': { en: 'With food', ta: 'உணவுடன்', hi: 'भोजन के साथ' },
    Uncertain: { en: 'Meal timing unverified', ta: 'உணவு நேரம் உறுதிப்படுத்தப்படவில்லை', hi: 'भोजन का समय अनिश्चित' },
  };
  return map[meal][language];
}

function localizeDosage(dosage: string | null, language: SupportedLanguage): string | null {
  if (!dosage || !dosage.trim()) return null;
  if (language === 'en') return dosage;
  const unitMap: Array<[RegExp, string, string]> = [
    [/\btablets?\b/gi, 'மாத்திரை', 'गोली'],
    [/\bcapsules?\b/gi, 'கேப்சூல்', 'कैप्सूल'],
    [/\bdrops?\b/gi, 'சொட்டு', 'बूंद'],
    [/\b(?:tea)?spoons?\b|\btsp\b|\btbsp\b/gi, 'கரண்டி', 'चम्मच'],
    [/\bpuffs?\b/gi, 'பஃப்', 'पफ'],
    [/\bsachets?\b/gi, 'பாக்கெட்', 'सैशे'],
    [/\bapply\b/gi, 'தடவவும்', 'लगाएं'],
    [/\bas directed\b|\bas advised\b/gi, 'மருத்துவர் ஆலோசனைப்படி', 'डॉक्टर की सलाह के अनुसार'],
  ];
  let out = dosage;
  for (const [pattern, ta, hi] of unitMap) {
    out = out.replace(pattern, language === 'ta' ? ta : hi);
  }
  return out;
}

function localizeFrequency(frequency: string | null, language: SupportedLanguage): string | null {
  if (!frequency || !frequency.trim()) return null;
  if (language === 'en') return frequency;
  const lower = frequency.trim().toLowerCase();
  const pairs: Array<[RegExp, string, string]> = [
    [/once\s*(a\s*day|daily)|1\s*time\s*daily|\bod\b/i, 'தினமும் ஒரு முறை', 'दिन में एक बार'],
    [/twice\s*(a\s*day|daily)|2\s*times\s*daily|\bbd\b/i, 'தினமும் இரண்டு முறை', 'दिन में दो बार'],
    [/three\s*times\s*(a\s*day|daily)|thrice\s*daily|\btds\b/i, 'தினமும் மூன்று முறை', 'दिन में तीन बार'],
    [/four\s*times\s*(a\s*day|daily)|\bqid\b/i, 'தினமும் நான்கு முறை', 'दिन में चार बार'],
    [/every\s*(\d+)\s*hours?/i, 'ஒவ்வொரு $1 மணி நேரத்திற்கும்', 'हर $1 घंटे में'],
    [/as\s*needed|\bsos\b/i, 'தேவைப்படும்போது', 'आवश्यकता पड़ने पर'],
  ];
  for (const [pattern, ta, hi] of pairs) {
    if (pattern.test(lower)) {
      return lower.replace(pattern, language === 'ta' ? ta : hi);
    }
  }
  return frequency;
}

function localizeTimingText(timing: string, language: SupportedLanguage): string {
  if (!timing.trim() || language === 'en') return timing;
  if (timing.trim().toLowerCase() === 'as advised') {
    return language === 'ta' ? 'மருத்துவர் ஆலோசனைப்படி' : 'डॉक्टर की सलाह के अनुसार';
  }
  let out = timing;
  const replacements: Array<[RegExp, string, string]> = [
    [/\bmorning\b/gi, 'காலை', 'सुबह'],
    [/\bafternoon\b/gi, 'மதியம்', 'दोपहर'],
    [/\bevening\b/gi, 'மாலை', 'शाम'],
    [/\bnight\b|\bbedtime\b/gi, 'இரவு', 'रात'],
    [/\band\b/gi, 'மற்றும்', 'और'],
  ];
  for (const [pattern, ta, hi] of replacements) {
    out = out.replace(pattern, language === 'ta' ? ta : hi);
  }
  return out;
}

function localizeDuration(duration: string | null, language: SupportedLanguage): string | null {
  if (!duration || !duration.trim()) return null;
  if (language === 'en') return duration;
  const dayMatch = duration.match(/(\d+)\s*days?/i);
  if (dayMatch) {
    const n = dayMatch[1];
    return language === 'ta' ? `${n} ${n === '1' ? 'நாள்' : 'நாட்கள்'}` : `${n} दिन`;
  }
  const weekMatch = duration.match(/(\d+)\s*weeks?/i);
  if (weekMatch) {
    const n = weekMatch[1];
    return language === 'ta' ? `${n} ${n === '1' ? 'வாரம்' : 'வாரங்கள்'}` : `${n} सप्ताह`;
  }
  const monthMatch = duration.match(/(\d+)\s*months?/i);
  if (monthMatch) {
    const n = monthMatch[1];
    return language === 'ta' ? `${n} ${n === '1' ? 'மாதம்' : 'மாதங்கள்'}` : `${n} महीने`;
  }
  return duration;
}

function localizeUncertainField(field: string, language: SupportedLanguage): string {
  const map: Record<string, Record<SupportedLanguage, string>> = {
    name: { en: 'Name', ta: 'பெயர்', hi: 'नाम' },
    brand: { en: 'Brand', ta: 'பிராண்ட்', hi: 'ब्रांड' },
    strength: { en: 'Strength', ta: 'அளவுத்திறன்', hi: 'शक्ति' },
    dosage: { en: 'Dosage', ta: 'மருந்தளவு', hi: 'खुराक' },
    frequency: { en: 'Frequency', ta: 'எத்தனை முறை', hi: 'आवृत्ति' },
    timing: { en: 'Timing', ta: 'நேரம்', hi: 'समय' },
    duration: { en: 'Duration', ta: 'கால அளவு', hi: 'अवधि' },
    mealInstruction: { en: 'Food instruction', ta: 'உணவு நேரம்', hi: 'भोजन निर्देश' },
  };
  return map[field]?.[language] || field;
}

function getReminderExclusionReason(
  med: PrescriptionMedicine,
  language: SupportedLanguage
): string | null {
  if (!med.name.trim() || med.name === 'Unreadable medicine') {
    return language === 'ta'
      ? 'மருந்து பெயர் தெளிவாக இல்லை'
      : language === 'hi'
        ? 'दवा का नाम स्पष्ट नहीं है'
        : 'Medicine name unreadable';
  }
  const combined = `${med.frequency || ''} ${med.duration || ''} ${med.prescriptionNotes || ''} ${med.timing || ''}`.toLowerCase();
  if (
    /\b(one[- ]time|once only|single dose|stat|injection|dressing|procedure|surgery|x-?ray|ultrasound|expired|0 days?)\b/i.test(
      combined
    )
  ) {
    return language === 'ta'
      ? 'ஒருமுறை சிகிச்சை / காலாவதி (நினைவூட்டலில் சேர்க்கப்படாது)'
      : language === 'hi'
        ? 'एक-बार का उपचार / समाप्त (रिमाइंडर में नहीं जुड़ेगा)'
        : 'One-time procedure or expired (excluded from recurring reminders)';
  }
  if (!med.dosage?.trim() || med.mealInstruction === 'Uncertain' || med.uncertainFields.length > 0) {
    return language === 'ta'
      ? 'அளவு அல்லது உணவு நேரம் உறுதிப்படுத்தப்படவில்லை (திருத்தவும்)'
      : language === 'hi'
        ? 'खुराक या भोजन का समय अनिश्चित है (कृपया सुधारें)'
        : 'Unresolved dosage or meal timing (edit details to include in reminders)';
  }
  return null;
}

function isEligibleForRecurringReminder(med: PrescriptionMedicine): boolean {
  return getReminderExclusionReason(med, 'en') === null;
}

const COPY: Record<
  SupportedLanguage,
  {
    openCamera: string;
    uploadPhoto: string;
    captureBtn: string;
    retakeBtn: string;
    cancelBtn: string;
    analyzeBtn: string;
    retryBtn: string;
    consentText: string;
    framingGuide: string;
    blurryWarning: string;
    processingMsg: string;
    emptyTitle: string;
    uploadedTitle: string;
    emptyBody: string;
    extractedHeading: string;
    rxSectionLabel: string;
    generalSectionLabel: string;
    uncertainBadge: string;
    editBtn: string;
    saveEditBtn: string;
    verifyCheckbox: string;
    verifyBtn: string;
    verifiedBadge: string;
    saveRemindersBtn: string;
    savedBanner: string;
    missingKeyError: string;
    busyError: string;
    genericError: string;
    listenCard: string;
    voiceControlsBtn: string;
  }
> = {
  en: {
    openCamera: 'Open Camera',
    uploadPhoto: 'Upload Image',
    captureBtn: 'Capture Photo',
    retakeBtn: 'Retake',
    cancelBtn: 'Cancel',
    analyzeBtn: 'Consent & Analyze Prescription',
    retryBtn: 'Retry Analysis',
    consentText:
      'I consent to send this prescription image to Gemini Vision (and Sarvam AI for translation) for temporary extraction. Images are not stored permanently.',
    framingGuide: 'Align the entire prescription clearly inside the frame in good light.',
    blurryWarning: 'This photo looks blurry or low-resolution. Please retake clearly.',
    processingMsg:
      'Reading prescription medicines safely (automatically retrying if busy)...',
    emptyTitle: 'No prescription scanned yet',
    uploadedTitle: 'Prescription Image Ready',
    emptyBody:
      'Capture with your camera or upload a clear prescription photo to extract medicine instructions.',
    extractedHeading: 'Extracted Medicines',
    rxSectionLabel: 'Prescription Instructions',
    generalSectionLabel: 'General Medicine Information (Not a Diagnosis)',
    uncertainBadge: 'Requires Verification',
    editBtn: 'Edit Details',
    saveEditBtn: 'Save Changes',
    verifyCheckbox:
      'I confirm a licensed doctor or pharmacist has verified these medicines and dosages.',
    verifyBtn: 'Confirm Professional Verification',
    verifiedBadge: 'Verified by Doctor / Pharmacist',
    saveRemindersBtn: 'Save to Medication Reminders',
    savedBanner: 'Verified medicines saved to Medication Reminders.',
    missingKeyError:
      'Prescription OCR service is not configured on the server (GEMINI_API_KEY missing).',
    busyError:
      'The prescription reader is experiencing high demand right now. Please tap Retry in a moment.',
    genericError: 'Unable to analyze this prescription right now. Please retry or retake.',
    listenCard: 'Listen',
    voiceControlsBtn: 'Speak Command',
  },
  ta: {
    openCamera: 'கேமரா திற',
    uploadPhoto: 'படம் பதிவேற்று',
    captureBtn: 'புகைப்படம் எடு',
    retakeBtn: 'மீண்டும் எடு',
    cancelBtn: 'ரத்து செய்',
    analyzeBtn: 'ஒப்புதல் & மருந்து சீட்டைப் படி',
    retryBtn: 'மீண்டும் முயற்சி',
    consentText:
      'இந்த மருந்து சீட்டு படத்தை Gemini Vision மற்றும் Sarvam AI மூலம் தற்காலிகமாகப் படிக்க ஒப்புதல் அளிக்கிறேன். படம் நிரந்தரமாக சேமிக்கப்படாது.',
    framingGuide: 'மருந்து சீட்டு முழுவதையும் தெளிவான வெளிச்சத்தில் சட்டகத்திற்குள் வைக்கவும்.',
    blurryWarning: 'இந்தப் படம் மங்கலாக உள்ளது. தயவுசெய்து மீண்டும் தெளிவாக எடுக்கவும்.',
    processingMsg:
      'மருந்து சீட்டு விவரங்களைப் படிக்கிறது (பிஸியாக இருந்தால் தானாக மீண்டும் முயற்சிக்கும்)...',
    emptyTitle: 'மருந்து சீட்டு இன்னும் பதிவேற்றப்படவில்லை',
    uploadedTitle: 'மருந்து சீட்டு படம் தயார்',
    emptyBody:
      'மருந்து விவரங்களைப் பெற கேமரா மூலம் படம் எடுக்கவும் அல்லது பதிவேற்றவும்.',
    extractedHeading: 'கண்டறியப்பட்ட மருந்துகள்',
    rxSectionLabel: 'மருந்து சீட்டு வழிமுறைகள்',
    generalSectionLabel: 'பொது மருந்து தகவல் (மருத்துவ ஆலோசனை அல்ல)',
    uncertainBadge: 'சரிபார்ப்பு தேவை',
    editBtn: 'திருத்து',
    saveEditBtn: 'சேமி',
    verifyCheckbox:
      'மருத்துவர் அல்லது மருந்தாளர் இந்த மருந்துகள் மற்றும் அளவுகளைச் சரிபார்த்துவிட்டார் என உறுதிப்படுத்துகிறேன்.',
    verifyBtn: 'மருத்துவர் / மருந்தாளர் சரிபார்ப்பை உறுதி செய்',
    verifiedBadge: 'மருத்துவர் / மருந்தாளர் சரிபார்த்தது',
    saveRemindersBtn: 'மருந்து நினைவூட்டலில் சேமி',
    savedBanner: 'சரிபார்க்கப்பட்ட மருந்துகள் நினைவூட்டலில் சேமிக்கப்பட்டன.',
    missingKeyError:
      'சர்வரில் Prescription OCR சேவை அமைக்கப்படவில்லை (GEMINI_API_KEY இல்லை).',
    busyError:
      'மருந்து சீட்டு சேவை தற்போது அதிக பயன்பாட்டில் உள்ளது. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.',
    genericError: 'மருந்து சீட்டைப் படிக்க முடியவில்லை. மீண்டும் முயற்சிக்கவும்.',
    listenCard: 'கேள்',
    voiceControlsBtn: 'குரல் கட்டளை',
  },
  hi: {
    openCamera: 'कैमरा खोलें',
    uploadPhoto: 'फोटो अपलोड करें',
    captureBtn: 'फोटो लें',
    retakeBtn: 'दोबारा लें',
    cancelBtn: 'रद्द करें',
    analyzeBtn: 'सहमति दें और पर्चा विश्लेषण करें',
    retryBtn: 'पुनः प्रयास करें',
    consentText:
      'मैं इस पर्चे की फोटो को Gemini Vision (और अनुवाद के लिए Sarvam AI) से अस्थायी रूप से पढ़ने की सहमति देता/देती हूँ। फोटो स्थायी रूप से सहेजी नहीं जाती।',
    framingGuide: 'अच्छी रोशनी में पूरे पर्चे को फ्रेम के अंदर स्पष्ट रखें।',
    blurryWarning: 'यह फोटो धुंधली या कम स्पष्ट है। कृपया दोबारा साफ फोटो लें।',
    processingMsg:
      'पर्चे से दवाइयों की जानकारी पढ़ी जा रही है (व्यस्त होने पर स्वतः पुनः प्रयास होगा)...',
    emptyTitle: 'अभी कोई पर्चा स्कैन नहीं हुआ है',
    uploadedTitle: 'पर्चे की फोटो तैयार है',
    emptyBody:
      'दवाइयों की जानकारी निकालने के लिए कैमरे से फोटो लें या स्पष्ट पर्चा अपलोड करें।',
    extractedHeading: 'निकाली गई दवाइयाँ',
    rxSectionLabel: 'पर्चे के निर्देश',
    generalSectionLabel: 'सामान्य दवा जानकारी (चिकित्सीय निदान नहीं)',
    uncertainBadge: 'सत्यापन आवश्यक',
    editBtn: 'विवरण सुधारें',
    saveEditBtn: 'बदलाव सहेजें',
    verifyCheckbox:
      'मैं पुष्टि करता/करती हूँ कि डॉक्टर या फार्मासिस्ट ने इन दवाइयों और खुराक को सत्यापित कर दिया है।',
    verifyBtn: 'पेशेवर सत्यापन की पुष्टि करें',
    verifiedBadge: 'डॉक्टर / फार्मासिस्ट द्वारा सत्यापित',
    saveRemindersBtn: 'दवा रिमाइंडर में सहेजें',
    savedBanner: 'सत्यापित दवाइयाँ दवा रिमाइंडर में सहेजी गईं।',
    missingKeyError:
      'सर्वर पर Prescription OCR सेवा कॉन्फ़िगर नहीं है (GEMINI_API_KEY उपलब्ध नहीं है)।',
    busyError:
      'पर्चा पढ़ने की सेवा अभी अत्यधिक व्यस्त है। कृपया कुछ क्षण बाद पुनः प्रयास करें।',
    genericError: 'अभी पर्चे का विश्लेषण नहीं हो सका। कृपया पुनः प्रयास करें।',
    listenCard: 'सुनें',
    voiceControlsBtn: 'आवाज़ से बोलें',
  },
};

function readFileAsBase64(file: File): Promise<{ base64: string; mimeType: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({ base64, mimeType: file.type || 'image/jpeg', dataUrl });
    };
    reader.onerror = () => reject(new Error('Unable to read image file.'));
    reader.readAsDataURL(file);
  });
}

function checkImageDimensions(dataUrl: string): Promise<{ width: number; height: number }> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ width: img.naturalWidth, height: img.naturalHeight });
    img.onerror = () => resolve({ width: 0, height: 0 });
    img.src = dataUrl;
  });
}

export function PrescriptionScreen({
  language,
  voiceState = 'idle',
  isVerified,
  hasActiveSchedule = false,
  onVerifySchedule,
  onSaveToReminders,
  onRequestMic,
  onSpeakAndListen,
}: PrescriptionScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const copy = COPY[language];

  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imagePayload, setImagePayload] = useState<{ base64: string; mimeType: string } | null>(
    null
  );
  const [consentChecked, setConsentChecked] = useState(() => getStoredAiConsent());
  const [hasStoredAiConsent, setHasStoredAiConsent] = useState(() => getStoredAiConsent());
  const [stage, setStage] = useState<AnalysisStage>('idle');
  const [statusMessage, setStatusMessage] = useState('');
  const [medicines, setMedicines] = useState<PrescriptionMedicine[]>([]);
  const [selectedMedId, setSelectedMedId] = useState<string | null>(null);
  const [editingMedId, setEditingMedId] = useState<string | null>(null);
  const [professionalConfirmChecked, setProfessionalConfirmChecked] = useState(false);
  const [pendingReplaceConfirm, setPendingReplaceConfirm] = useState(false);
  const [savedNotice, setSavedNotice] = useState('');

  // Camera state
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState('');
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Voice dialog state
  const hasGuidedRef = useRef(false);
  const voiceStageRef = useRef<VoiceDialogStage>('awaiting_upload');
  const explainIdxRef = useRef(0);
  const medicinesRef = useRef<PrescriptionMedicine[]>([]);
  const handleVoiceReplyRef = useRef<(spoken: string) => void>(() => {});

  useEffect(() => {
    medicinesRef.current = medicines;
  }, [medicines]);

  const stopCameraStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCameraStream();
    };
  }, [stopCameraStream]);

  const openLiveCamera = useCallback(async () => {
    setCameraError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      // Fallback to native file input capture if getUserMedia is unavailable
      fileInputRef.current?.click();
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setIsCameraOpen(true);
      window.setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 50);
      speakText(copy.framingGuide, language);
    } catch {
      setCameraError('Camera permission denied or unavailable. Please use Upload Image.');
    }
  }, [copy.framingGuide, language]);

  const runAnalysis = useCallback(
    async (payloadOverride?: { base64: string; mimeType: string }) => {
      const targetPayload = payloadOverride || imagePayload;
      if (!targetPayload) return;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(AI_CONSENT_STORAGE_KEY, 'true');
      }
      setHasStoredAiConsent(true);
      setConsentChecked(true);
      setStage('analyzing');
      setStatusMessage(copy.processingMsg);

      try {
        const result = await analyzePrescriptionImage({
          imageBase64: targetPayload.base64,
          mimeType: targetPayload.mimeType,
          language,
          consentGiven: true,
        });

        if (result.imageQuality !== 'clear' || result.medicines.length === 0) {
          setStage('retake_needed');
          setMedicines([]);
          setStatusMessage(result.qualityReason || copy.blurryWarning);
          onSpeakAndListen(result.qualityReason || copy.blurryWarning, language, (s) =>
            handleVoiceReplyRef.current(s)
          );
          return;
        }

        setMedicines(result.medicines);
        setSelectedMedId(result.medicines[0].id);
        setStage('ready');
        voiceStageRef.current = 'ask_explain';

        const countPrompt: Record<SupportedLanguage, string> = {
          en: `I detected ${result.medicines.length} medicines. Which medicine would you like to learn about, or say yes to hear all of them.`,
          ta: `${result.medicines.length} மருந்துகள் கண்டறியப்பட்டன. எந்த மருந்தைப் பற்றி அறிய விரும்புகிறீர்கள், அல்லது அனைத்தையும் கேட்க "சரி" என்று சொல்லுங்கள்.`,
          hi: `मुझे ${result.medicines.length} दवाइयाँ मिली हैं। आप किस दवा के बारे में जानना चाहते हैं, या सभी सुनने के लिए "हाँ" बोलें।`,
        };
        onSpeakAndListen(countPrompt[language], language, (s) =>
          handleVoiceReplyRef.current(s)
        );
      } catch (error) {
        setStage('error');
        const msg =
          error instanceof PrescriptionApiError && error.code === 'MISSING_CREDENTIALS'
            ? copy.missingKeyError
            : error instanceof PrescriptionApiError && error.code === 'SERVICE_UNAVAILABLE'
              ? copy.busyError
              : copy.genericError;
        setStatusMessage(msg);
        speakText(msg, language);
      }
    },
    [
      copy.blurryWarning,
      copy.busyError,
      copy.genericError,
      copy.missingKeyError,
      copy.processingMsg,
      imagePayload,
      language,
      onSpeakAndListen,
    ]
  );

  const captureFromCamera = useCallback(async () => {
    const video = videoRef.current;
    if (!video) return;
    const width = video.videoWidth || 1280;
    const height = video.videoHeight || 720;
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1] || '';

    stopCameraStream();
    const nextPayload = { base64, mimeType: 'image/jpeg' };
    setPreviewUrl(dataUrl);
    setImagePayload(nextPayload);
    setMedicines([]);
    setSelectedMedId(null);
    setSavedNotice('');

    if (hasStoredAiConsent) {
      void runAnalysis(nextPayload);
    } else {
      setStage('consent');
    }
  }, [hasStoredAiConsent, runAnalysis, stopCameraStream]);

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    stopCameraStream();
    setCameraError('');
    setSavedNotice('');
    setMedicines([]);
    setSelectedMedId(null);

    try {
      const { base64, mimeType, dataUrl } = await readFileAsBase64(file);
      const dims = await checkImageDimensions(dataUrl);
      const nextPayload = { base64, mimeType };
      setPreviewUrl(dataUrl);
      setImagePayload(nextPayload);

      if (dims.width > 0 && (dims.width < 240 || dims.height < 240)) {
        setStage('retake_needed');
        setStatusMessage(copy.blurryWarning);
        onSpeakAndListen(copy.blurryWarning, language, (spoken) =>
          handleVoiceReplyRef.current(spoken)
        );
        return;
      }

      if (hasStoredAiConsent) {
        void runAnalysis(nextPayload);
      } else {
        setStage('consent');
      }
    } catch {
      setStage('error');
      setStatusMessage(copy.genericError);
    }
  };

  const buildMedicineSpeech = useCallback(
    (med: PrescriptionMedicine): string => {
      const strength = med.strength ? ` ${med.strength}` : '';
      const dosage = localizeDosage(med.dosage, language) || copy.uncertainBadge;
      const freq = localizeFrequency(med.frequency, language);
      const timing = localizeTimingText(med.timing, language);
      const dur = localizeDuration(med.duration, language);
      const meal = localizeMeal(med.mealInstruction, language);

      if (language === 'ta') {
        return `${med.name}${strength}. அளவு: ${dosage}${freq ? `, ${freq}` : ''}, ${timing}${dur ? `, ${dur}` : ''}, ${meal}. ${med.generalInfo}`;
      }
      if (language === 'hi') {
        return `${med.name}${strength}. खुराक: ${dosage}${freq ? `, ${freq}` : ''}, ${timing}${dur ? `, ${dur}` : ''}, ${meal}. ${med.generalInfo}`;
      }
      return `${med.name}${strength}. Prescription instruction: ${dosage}${freq ? `, ${freq}` : ''}, ${timing}${dur ? `, for ${dur}` : ''}, ${meal}. General info: ${med.generalInfo}`;
    },
    [copy.uncertainBadge, language]
  );

  const speakMedicineAt = useCallback(
    (index: number) => {
      const list = medicinesRef.current;
      if (index < 0 || index >= list.length) {
        voiceStageRef.current = 'ask_verify';
        const verifyAsk: Record<SupportedLanguage, string> = {
          en: 'We have reviewed all medicines. Have your doctor or pharmacist verified these details? Please confirm explicitly.',
          ta: 'அனைத்து மருந்துகளையும் பார்த்தோம். மருத்துவர் அல்லது மருந்தாளர் இவற்றைச் சரிபார்த்துவிட்டாரா? தெளிவாக உறுதிப்படுத்தவும்.',
          hi: 'हमने सभी दवाइयाँ देख ली हैं। क्या डॉक्टर या फार्मासिस्ट ने इन्हें सत्यापित कर दिया है? कृपया स्पष्ट पुष्टि करें।',
        };
        onSpeakAndListen(verifyAsk[language], language, (s) => handleVoiceReplyRef.current(s));
        return;
      }

      const med = list[index];
      explainIdxRef.current = index;
      setSelectedMedId(med.id);
      voiceStageRef.current = 'explaining';

      const nextPrompt: Record<SupportedLanguage, string> = {
        en:
          index + 1 < list.length
            ? 'Would you like me to explain the next medicine? Say next, repeat, or skip.'
            : 'That was the last medicine. Should we proceed to verification?',
        ta:
          index + 1 < list.length
            ? 'அடுத்த மருந்தை விளக்கலாமா? "Next", "Repeat" அல்லது "Skip" என்று சொல்லுங்கள்.'
            : 'இது கடைசி மருந்து. சரிபார்ப்பிற்கு செல்லலாமா?',
        hi:
          index + 1 < list.length
            ? 'क्या मैं अगली दवा समझाऊँ? "Next", "Repeat" या "Skip" बोलें।'
            : 'यह अंतिम दवा थी। क्या हम सत्यापन की ओर बढ़ें?',
      };

      onSpeakAndListen(
        `${buildMedicineSpeech(med)} ${nextPrompt[language]}`,
        language,
        (s) => handleVoiceReplyRef.current(s)
      );
    },
    [buildMedicineSpeech, language, onSpeakAndListen]
  );

  const executeSaveReminders = useCallback(
    (eligible: PrescriptionMedicine[], excluded: Array<{ name: string; reason: string }>) => {
      const summary = onSaveToReminders?.(eligible);
      setPendingReplaceConfirm(false);
      const count = summary ? summary.totalCount : eligible.length;

      let msg: string;
      if (language === 'ta') {
        msg = `${count} மருந்துகள் மருந்து நினைவூட்டலில் சேமிக்கப்பட்டன.`;
        if (excluded.length > 0) {
          msg += ` சேமிக்கப்படாதவை (${excluded.length}): ${excluded.map((e) => `${e.name} — ${e.reason}`).join('; ')}.`;
        }
      } else if (language === 'hi') {
        msg = `${count} दवाइयाँ दवा रिमाइंडर में सहेजी गईं।`;
        if (excluded.length > 0) {
          msg += ` छोड़ी गई दवाइयाँ (${excluded.length}): ${excluded.map((e) => `${e.name} — ${e.reason}`).join('; ')}.`;
        }
      } else {
        msg = `${count} medicines saved to Medication Reminders.`;
        if (excluded.length > 0) {
          msg += ` Excluded (${excluded.length}): ${excluded.map((e) => `${e.name} — ${e.reason}`).join('; ')}.`;
        }
      }

      setSavedNotice(msg);
      voiceStageRef.current = 'done';
      speakText(msg, language);
    },
    [language, onSaveToReminders]
  );

  const handleSaveRemindersAction = useCallback(
    (bypassReplacePrompt = false) => {
      const list = medicinesRef.current;
      if (list.length === 0) return;

      const eligible: PrescriptionMedicine[] = [];
      const excluded: Array<{ name: string; reason: string }> = [];
      for (const med of list) {
        const reason = getReminderExclusionReason(med, language);
        if (reason === null) {
          eligible.push(med);
        } else {
          excluded.push({ name: med.name, reason });
        }
      }

      if (eligible.length === 0) {
        const noneEligible: Record<SupportedLanguage, string> = {
          en: `No resolved recurring medicines were eligible to save. Excluded: ${excluded.map((e) => `${e.name} (${e.reason})`).join('; ')}.`,
          ta: `சேமிக்கத் தகுதியான தொடர் மருந்துகள் இல்லை. சேமிக்கப்படாதவை: ${excluded.map((e) => `${e.name} (${e.reason})`).join('; ')}.`,
          hi: `सहेजने के लिए कोई स्पष्ट नियमित दवा पात्र नहीं है। छोड़ी गई: ${excluded.map((e) => `${e.name} (${e.reason})`).join('; ')}।`,
        };
        setSavedNotice(noneEligible[language]);
        speakText(noneEligible[language], language);
        return;
      }

      if (hasActiveSchedule && !bypassReplacePrompt) {
        setPendingReplaceConfirm(true);
        voiceStageRef.current = 'ask_replace_confirm';
        const replaceAsk: Record<SupportedLanguage, string> = {
          en: `You already have an active medication schedule. Say yes or confirm to replace it with these ${eligible.length} verified medicines.`,
          ta: `ஏற்கனவே ஒரு மருந்து அட்டவணை உள்ளது. இந்த ${eligible.length} சரிபார்க்கப்பட்ட மருந்துகளால் மாற்ற "சரி" அல்லது "சேமிக்கவும்" என்று சொல்லுங்கள்.`,
          hi: `पहले से एक सक्रिय दवा अनुसूची है। इन ${eligible.length} सत्यापित दवाइयों से बदलने के लिए "हाँ" या "ठीक है" बोलें।`,
        };
        onSpeakAndListen(replaceAsk[language], language, (s) =>
          handleVoiceReplyRef.current(s)
        );
        return;
      }

      executeSaveReminders(eligible, excluded);
    },
    [executeSaveReminders, hasActiveSchedule, language, onSpeakAndListen]
  );

  const handleVoiceReply = useCallback(
    (spoken: string) => {
      const lower = spoken.trim().toLowerCase();
      if (!lower) return;

      if (lower === 'stop' || lower.includes('stop explaining')) {
        stopVoiceCapture();
        stopSpeaking();
        return;
      }

      if (lower.includes('upload') || lower.includes('camera') || lower.includes('retake')) {
        void openLiveCamera();
        return;
      }

      // Allow selecting any extracted medicine by speaking its name
      const matchedIdx = medicinesRef.current.findIndex((m) =>
        lower.includes(m.name.toLowerCase())
      );
      if (matchedIdx !== -1) {
        speakMedicineAt(matchedIdx);
        return;
      }

      if (voiceStageRef.current === 'ask_explain') {
        if (isAffirmativeResponse(lower)) {
          speakMedicineAt(0);
          return;
        }
        if (isNegativeResponse(lower) || lower.includes('skip')) {
          voiceStageRef.current = 'ask_verify';
          return;
        }
      }

      if (voiceStageRef.current === 'explaining') {
        if (lower.includes('repeat') || lower.includes('again')) {
          speakMedicineAt(explainIdxRef.current);
          return;
        }
        if (lower.includes('skip') || isNegativeResponse(lower)) {
          voiceStageRef.current = 'ask_verify';
          speakMedicineAt(medicinesRef.current.length);
          return;
        }
        if (lower.includes('next') || isAffirmativeResponse(lower)) {
          speakMedicineAt(explainIdxRef.current + 1);
          return;
        }
      }

      if (voiceStageRef.current === 'ask_verify') {
        // Never treat a bare "yes" as clinical verification
        const explicitProfessional =
          lower.includes('doctor') ||
          lower.includes('pharmacist') ||
          lower.includes('verified') ||
          lower.includes('மருத்துவர்') ||
          lower.includes('डॉक्टर');
        if (explicitProfessional) {
          setProfessionalConfirmChecked(true);
          onVerifySchedule();
          handleSaveRemindersAction();
          return;
        }
        if (isAffirmativeResponse(lower)) {
          const explicitReminder: Record<SupportedLanguage, string> = {
            en: 'Please confirm explicitly that your doctor or pharmacist has verified this prescription, or use the verification button below.',
            ta: 'மருத்துவர் அல்லது மருந்தாளர் சரிபார்த்தார் என்பதைத் தெளிவாக உறுதிப்படுத்தவும் அல்லது கீழே உள்ள பொத்தானை அழுத்தவும்.',
            hi: 'कृपया स्पष्ट पुष्टि करें कि डॉक्टर या फार्मासिस्ट ने सत्यापित किया है, या नीचे बटन दबाएं।',
          };
          onSpeakAndListen(explicitReminder[language], language, (s) =>
            handleVoiceReplyRef.current(s)
          );
          return;
        }
      }

      if (voiceStageRef.current === 'ask_replace_confirm') {
        if (isAffirmativeResponse(lower)) {
          handleSaveRemindersAction(true);
          return;
        }
        if (isNegativeResponse(lower)) {
          setPendingReplaceConfirm(false);
          voiceStageRef.current = 'done';
          return;
        }
      }

      if (voiceStageRef.current === 'ask_save_reminders') {
        if (isAffirmativeResponse(lower) || lower.includes('save')) {
          handleSaveRemindersAction(false);
        }
      }
    },
    [
      handleSaveRemindersAction,
      language,
      onSpeakAndListen,
      onVerifySchedule,
      openLiveCamera,
      speakMedicineAt,
    ]
  );

  useEffect(() => {
    handleVoiceReplyRef.current = handleVoiceReply;
  }, [handleVoiceReply]);

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    const guideByLang: Record<SupportedLanguage, string> = {
      en: 'Please capture or upload a clear photo of your prescription. Say open camera, or use the buttons below.',
      ta: 'தயவுசெய்து உங்கள் மருந்து சீட்டின் தெளிவான புகைப்படத்தை எடுக்கவும் அல்லது பதிவேற்றவும்.',
      hi: 'कृपया अपने पर्चे की स्पष्ट फोटो लें या अपलोड करें।',
    };

    onSpeakAndListen(guideByLang[language], language, (spoken) =>
      handleVoiceReplyRef.current(spoken)
    );
  }, [language, onSpeakAndListen]);

  const updateMedicineField = (
    id: string,
    field: keyof Pick<
      PrescriptionMedicine,
      'name' | 'dosage' | 'frequency' | 'timing' | 'duration' | 'mealInstruction'
    >,
    value: string
  ) => {
    setMedicines((prev) => {
      const next = prev.map((m) => {
        if (m.id !== id) return m;
        const nextUncertain = m.uncertainFields.filter(
          (f) =>
            f !== field &&
            !(field === 'mealInstruction' && value !== 'Uncertain' && f === 'mealInstruction')
        );
        return { ...m, [field]: value, uncertainFields: nextUncertain };
      });
      medicinesRef.current = next;
      return next;
    });
  };

  const selectedMed = medicines.find((m) => m.id === selectedMedId) || null;

  return (
    <div className="animate-page-in space-y-4">
      {/* Top Capture & Upload Card */}
      <div className="glass-panel rounded-3xl p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.prescriptionTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.prescriptionSub}</p>
          </div>
          {onRequestMic && (
            <VoiceWaveIndicator
              language={language}
              voiceState={voiceState}
              buttonLabel={copy.voiceControlsBtn}
              onMicClick={() => onRequestMic((s) => handleVoiceReplyRef.current(s))}
            />
          )}
        </div>

        {/* Camera / Upload Action Bar */}
        {!isCameraOpen && (
          <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-dashed border-teal-300 bg-teal-50/50 p-3.5 sm:flex-row">
            <div className="flex items-center gap-3">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Prescription preview"
                  className="h-14 w-14 shrink-0 rounded-xl border border-teal-200 bg-white object-cover shadow-xs"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
                  <FileScan className="h-5 w-5" aria-hidden="true" />
                </div>
              )}
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {previewUrl ? copy.uploadedTitle : copy.emptyTitle}
                </p>
                <p className="text-xs text-slate-600">{copy.framingGuide}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => void openLiveCamera()}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-3.5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-95 sm:text-sm"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{copy.openCamera}</span>
              </button>

              <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl border border-teal-200 bg-white px-3.5 py-2 text-xs font-semibold text-teal-800 shadow-xs hover:bg-teal-50 sm:text-sm">
                <Upload className="h-4 w-4" aria-hidden="true" />
                <span>{copy.uploadPhoto}</span>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>
        )}

        {/* Live Camera View with Framing Guide */}
        {isCameraOpen && (
          <div className="space-y-3">
            <div className="relative overflow-hidden rounded-2xl border border-teal-300 bg-slate-900">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="max-h-80 w-full object-cover"
              />
              {/* Framing Guide Overlay */}
              <div
                className="pointer-events-none absolute inset-4 rounded-xl border-2 border-dashed border-teal-300/90"
                aria-hidden="true"
              />
              <p className="pointer-events-none absolute inset-x-4 bottom-3 rounded-lg bg-slate-900/75 px-3 py-1.5 text-center text-xs font-medium text-white">
                {copy.framingGuide}
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void captureFromCamera()}
                className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>{copy.captureBtn}</span>
              </button>
              <button
                type="button"
                onClick={stopCameraStream}
                className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>{copy.cancelBtn}</span>
              </button>
            </div>
          </div>
        )}

        {cameraError && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
            {cameraError}
          </p>
        )}

        {/* Uploaded Preview + Consent (compact, only shown when awaiting consent) */}
        {previewUrl && !isCameraOpen && stage === 'consent' && (
          <div className="mt-3 flex flex-col items-center gap-3 rounded-2xl border border-teal-100 bg-white/85 p-3 sm:flex-row">
            <img
              src={previewUrl}
              alt="Prescription preview"
              className="h-28 w-28 shrink-0 rounded-xl object-cover"
            />
            <div className="space-y-2.5">
              <label className="flex items-start gap-2.5 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={consentChecked}
                  onChange={(e) => setConsentChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 accent-teal-600"
                />
                <span>{copy.consentText}</span>
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!consentChecked}
                  onClick={() => void runAnalysis()}
                  className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2 text-xs font-bold text-white shadow-sm disabled:opacity-50 sm:text-sm"
                >
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.analyzeBtn}</span>
                </button>
                <button
                  type="button"
                  onClick={() => void openLiveCamera()}
                  className="inline-flex items-center gap-1.5 rounded-2xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 sm:text-sm"
                >
                  <RefreshCw className="h-4 w-4" aria-hidden="true" />
                  <span>{copy.retakeBtn}</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Analyzing / Retake / Error States */}
        {stage === 'analyzing' && (
          <div className="mt-4 flex items-center gap-2.5 rounded-2xl bg-sky-50 px-4 py-3 text-sm font-semibold text-sky-900">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>{statusMessage}</span>
          </div>
        )}

        {(stage === 'retake_needed' || stage === 'error') && (
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50/90 p-4">
            <p className="flex items-center gap-2 text-sm font-semibold text-rose-800">
              <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{statusMessage}</span>
            </p>
            <div className="flex items-center gap-2">
              {stage === 'error' && imagePayload && consentChecked && (
                <button
                  type="button"
                  onClick={() => void runAnalysis()}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-bold text-white"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.retryBtn}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => void openLiveCamera()}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-white px-3.5 py-2 text-xs font-bold text-rose-800"
              >
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.retakeBtn}</span>
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Extracted Medicines List & Detail View */}
      {medicines.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
            {copy.extractedHeading} ({medicines.length})
          </h2>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {medicines.map((med, idx) => {
              const isSelected = selectedMedId === med.id;
              const exclusionReason = getReminderExclusionReason(med, language);
              return (
                <div
                  key={med.id}
                  onClick={() => {
                    setSelectedMedId(med.id);
                    speakText(buildMedicineSpeech(med), language);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setSelectedMedId(med.id);
                      speakText(buildMedicineSpeech(med), language);
                    }
                  }}
                  className={`glass-card cursor-pointer rounded-2xl p-4 text-left transition ${
                    isSelected ? 'ring-2 ring-teal-500' : 'hover:border-teal-300'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-cyan-50 text-cyan-700">
                        <Pill className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div>
                        <p className="font-bold text-slate-900">
                          {idx + 1}. {med.name}
                          {med.strength ? ` (${med.strength})` : ''}
                        </p>
                        {med.brand && (
                          <p className="text-xs font-medium text-slate-500">{med.brand}</p>
                        )}
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <SchedulePeriodBadge
                            period={detectSchedulePeriod(med.timing, med.frequency)}
                            language={language}
                          />
                          <span className="text-xs font-semibold text-teal-700">
                            {localizeDosage(med.dosage, language) || copy.uncertainBadge} ·{' '}
                            {localizeMeal(med.mealInstruction, language)}
                          </span>
                        </div>
                        {exclusionReason && (
                          <p className="mt-1.5 rounded-lg bg-amber-50 px-2 py-1 text-[11px] font-medium text-amber-800">
                            {exclusionReason}
                          </p>
                        )}
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedMedId(med.id);
                        speakText(buildMedicineSpeech(med), language);
                      }}
                      aria-label={`${copy.listenCard} ${med.name}`}
                      className="shrink-0 rounded-xl border border-teal-200 bg-white p-2 text-teal-700 hover:bg-teal-50"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Selected Medicine Detail & Inline Correction */}
          {selectedMed && (
            <div className="glass-panel rounded-3xl p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-bold text-slate-900">
                  {selectedMed.name}
                  {selectedMed.strength ? ` · ${selectedMed.strength}` : ''}
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    setEditingMedId((prev) => (prev === selectedMed.id ? null : selectedMed.id))
                  }
                  className="inline-flex items-center gap-1.5 rounded-xl border border-teal-200 bg-white px-3 py-1.5 text-xs font-semibold text-teal-800"
                >
                  <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{editingMedId === selectedMed.id ? copy.saveEditBtn : copy.editBtn}</span>
                </button>
              </div>

              {editingMedId === selectedMed.id ? (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <input
                    type="text"
                    value={selectedMed.name}
                    onChange={(e) => updateMedicineField(selectedMed.id, 'name', e.target.value)}
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Medicine name"
                  />
                  <input
                    type="text"
                    value={selectedMed.dosage || ''}
                    placeholder="Dosage (e.g. 1 tablet)"
                    onChange={(e) => updateMedicineField(selectedMed.id, 'dosage', e.target.value)}
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Dosage"
                  />
                  <input
                    type="text"
                    value={selectedMed.frequency || ''}
                    placeholder="Frequency (e.g. Twice daily)"
                    onChange={(e) =>
                      updateMedicineField(selectedMed.id, 'frequency', e.target.value)
                    }
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Frequency"
                  />
                  <input
                    type="text"
                    value={selectedMed.timing}
                    placeholder="Timing (e.g. Morning and Night)"
                    onChange={(e) => updateMedicineField(selectedMed.id, 'timing', e.target.value)}
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Timing"
                  />
                  <input
                    type="text"
                    value={selectedMed.duration || ''}
                    placeholder="Duration (e.g. 5 days)"
                    onChange={(e) =>
                      updateMedicineField(selectedMed.id, 'duration', e.target.value)
                    }
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Duration"
                  />
                  <select
                    value={selectedMed.mealInstruction}
                    onChange={(e) =>
                      updateMedicineField(selectedMed.id, 'mealInstruction', e.target.value)
                    }
                    className="rounded-xl border border-teal-200 bg-white px-3 py-2 text-sm"
                    aria-label="Meal instruction"
                  >
                    <option value="Before food">{localizeMeal('Before food', language)}</option>
                    <option value="After food">{localizeMeal('After food', language)}</option>
                    <option value="With food">{localizeMeal('With food', language)}</option>
                    <option value="Uncertain">{localizeMeal('Uncertain', language)}</option>
                  </select>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  <div className="rounded-2xl bg-white/80 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-teal-700">
                      {copy.rxSectionLabel}
                    </p>
                    <p className="mt-1 text-sm text-slate-800">
                      {localizeDosage(selectedMed.dosage, language) || copy.uncertainBadge} ·{' '}
                      {localizeFrequency(selectedMed.frequency, language) || copy.uncertainBadge} ·{' '}
                      {localizeTimingText(selectedMed.timing, language)} ·{' '}
                      {localizeDuration(selectedMed.duration, language) || copy.uncertainBadge} ·{' '}
                      {localizeMeal(selectedMed.mealInstruction, language)}
                    </p>
                    {selectedMed.uncertainFields.length > 0 && (
                      <p className="mt-1.5 inline-block rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                        {copy.uncertainBadge}:{' '}
                        {selectedMed.uncertainFields
                          .map((f) => localizeUncertainField(f, language))
                          .join(', ')}
                      </p>
                    )}
                  </div>

                  <div className="rounded-2xl bg-cyan-50/70 p-3.5">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-cyan-800">
                      {copy.generalSectionLabel}
                    </p>
                    <p className="mt-1 text-sm text-slate-700">{selectedMed.generalInfo}</p>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Explicit Professional Verification & Save to Reminders */}
          <div className="glass-panel rounded-3xl border-amber-200 bg-amber-50/70 p-5 space-y-3">
            <label className="flex items-start gap-2.5 text-sm font-medium text-amber-950">
              <input
                type="checkbox"
                checked={professionalConfirmChecked || isVerified}
                onChange={(e) => setProfessionalConfirmChecked(e.target.checked)}
                className="mt-1 h-4 w-4 accent-teal-600"
              />
              <span>{copy.verifyCheckbox}</span>
            </label>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                disabled={!professionalConfirmChecked && !isVerified}
                onClick={() => {
                  onVerifySchedule();
                  handleSaveRemindersAction();
                }}
                className={`inline-flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm font-bold shadow-sm transition disabled:opacity-50 ${
                  isVerified
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>{isVerified ? copy.verifiedBadge : copy.verifyBtn}</span>
              </button>
            </div>

            {pendingReplaceConfirm && (
              <div className="rounded-2xl border border-amber-300 bg-white/90 p-3.5 space-y-2.5">
                <p className="text-xs font-semibold text-amber-950">
                  {language === 'ta'
                    ? 'ஏற்கனவே உள்ள மருந்து அட்டவணையைப் புதிய அட்டவணையால் மாற்றவா? (பழையது காப்பகப்படுத்தப்படும்)'
                    : language === 'hi'
                      ? 'क्या आप मौजूदा दवा अनुसूची को इस नई सत्यापित अनुसूची से बदलना चाहते हैं? (पिछली अनुसूची संग्रहीत होगी)'
                      : 'Replace your previous active prescription schedule with this verified schedule? Previous reminders will be archived.'}
                </p>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleSaveRemindersAction(true)}
                    className="rounded-xl bg-teal-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-teal-700"
                  >
                    {language === 'ta' ? 'ஆம், மாற்று' : language === 'hi' ? 'हाँ, बदलें' : 'Confirm Replace'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setPendingReplaceConfirm(false)}
                    className="rounded-xl border border-slate-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700"
                  >
                    {copy.cancelBtn}
                  </button>
                </div>
              </div>
            )}

            {savedNotice && (
              <p className="rounded-xl bg-emerald-100 px-3.5 py-2 text-xs font-bold text-emerald-900">
                {savedNotice}
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
