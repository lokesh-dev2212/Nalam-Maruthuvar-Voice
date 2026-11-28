export type SupportedLanguage = 'ta' | 'en' | 'hi';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்' },
  { code: 'en', label: 'English', nativeLabel: 'English' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी' },
];

export interface WelcomeCopy {
  title: string;
  subtitle: string;
  selectLanguage: string;
  micReady: string;
  micListeningPlaceholder: string;
  micHint: string;
  apiConnected: string;
  apiChecking: string;
  apiUnavailable: string;
}

export const WELCOME_COPY: Record<SupportedLanguage, WelcomeCopy> = {
  en: {
    title: 'Nalam Maruthuvar Voice',
    subtitle: 'Your Multilingual Voice-First Healthcare Companion',
    selectLanguage: 'Choose your preferred language',
    micReady: 'Tap to speak',
    micListeningPlaceholder: 'Voice input ready (placeholder)',
    micHint: 'Voice recognition and AI guidance modules are ready for integration.',
    apiConnected: 'Backend connected',
    apiChecking: 'Checking backend...',
    apiUnavailable: 'Backend offline',
  },
  ta: {
    title: 'நலம் மருத்துவர் குரல்',
    subtitle: 'உங்கள் பன்மொழி குரல்-முதல் சுகாதாரத் துணை',
    selectLanguage: 'உங்கள் விருப்ப மொழியைத் தேர்ந்தெடுக்கவும்',
    micReady: 'பேசத் தட்டவும்',
    micListeningPlaceholder: 'குரல் உள்ளீடு தயார் (மாதிரி)',
    micHint: 'குரல் அறிதல் மற்றும் AI சுகாதார வழிகாட்டல் தொகுதிகள் இணைப்பிற்கு தயாராக உள்ளன.',
    apiConnected: 'சேவையகம் இணைக்கப்பட்டது',
    apiChecking: 'சேவையகம் சரிபார்க்கப்படுகிறது...',
    apiUnavailable: 'சேவையகம் இணைப்பில் இல்லை',
  },
  hi: {
    title: 'नलम मरुथुवर वॉयस',
    subtitle: 'आपका बहुभाषी वॉयस-फर्स्ट स्वास्थ्य साथी',
    selectLanguage: 'अपनी पसंदीदा भाषा चुनें',
    micReady: 'बोलने के लिए टैप करें',
    micListeningPlaceholder: 'वॉयस इनपुट तैयार है (प्लेसहोल्डर)',
    micHint: 'स्पीच रिकग्निशन और AI स्वास्थ्य मार्गदर्शन मॉड्यूल एकीकरण के लिए तैयार हैं।',
    apiConnected: 'बैकएंड जुड़ा हुआ है',
    apiChecking: 'बैकएंड जांचा जा रहा है...',
    apiUnavailable: 'बैकएंड उपलब्ध नहीं है',
  },
};

