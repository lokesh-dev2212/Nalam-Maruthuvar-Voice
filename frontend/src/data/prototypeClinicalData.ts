import type { SupportedLanguage } from '../types/language';

export interface SampleMedicine {
  id: string;
  name: string;
  dosage: string;
  timing: string;
  mealInstruction: 'Before food' | 'After food';
  explanation: Record<SupportedLanguage, string>;
}

export const SAMPLE_PRESCRIPTION_MEDICINES: SampleMedicine[] = [
  {
    id: 'paracetamol-500',
    name: 'Paracetamol 500 mg',
    dosage: '1 tablet',
    timing: 'Morning – 8:00 AM',
    mealInstruction: 'After food',
    explanation: {
      en: 'For fever and body pain. Take 1 tablet after breakfast.',
      ta: 'காய்ச்சல் மற்றும் உடல் வலிக்கான மாத்திரை. காலை உணவுக்குப் பிறகு 1 மாத்திரை.',
      hi: 'बुखार और शरीर दर्द के लिए। नाश्ते के बाद 1 गोली लें।',
    },
  },
  {
    id: 'amoxicillin-500',
    name: 'Amoxicillin 500 mg',
    dosage: '1 capsule',
    timing: 'Afternoon – 2:00 PM',
    mealInstruction: 'After food',
    explanation: {
      en: 'Antibiotic for infection. Complete the course as advised by your doctor.',
      ta: 'தொற்று நோய்க்கான ஆன்டிபயாடிக். மருத்துவர் கூறியபடி முழுமையாக எடுக்கவும்.',
      hi: 'संक्रमण के लिए एंटीबायोटिक। डॉक्टर की सलाह के अनुसार पूरा कोर्स लें।',
    },
  },
  {
    id: 'pantoprazole-40',
    name: 'Pantoprazole 40 mg',
    dosage: '1 tablet',
    timing: 'Night – 8:00 PM',
    mealInstruction: 'Before food',
    explanation: {
      en: 'Reduces stomach acid. Take before dinner.',
      ta: 'வயிற்று அமிலத்தைக் குறைக்கும். இரவு உணவுக்கு முன் எடுக்கவும்.',
      hi: 'पेट की एसिडिटी कम करने के लिए। रात के खाने से पहले लें।',
    },
  },
];

export const SAMPLE_TRANSLATION_PHRASES: Array<{
  role: 'patient' | 'doctor';
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  original: string;
  translated: string;
}> = [
  {
    role: 'patient',
    sourceLang: 'ta',
    targetLang: 'en',
    original: 'எனக்கு மூச்சு விட கஷ்டமாக இருக்கு doctor.',
    translated: "I'm finding it difficult to breathe, Doctor.",
  },
  {
    role: 'doctor',
    sourceLang: 'en',
    targetLang: 'ta',
    original: 'We will do a chest check-up and a few tests.',
    translated: 'நாம் நுரையீரல் பரிசோதனை மற்றும் சில பரிசோதனைகள் செய்வோம்.',
  },
];

