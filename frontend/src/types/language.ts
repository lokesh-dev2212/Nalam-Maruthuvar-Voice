export type SupportedLanguage = 'ta' | 'en' | 'hi';

export type VoiceState =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'responding'
  | 'confirming'
  | 'error';

export interface LanguageOption {
  code: SupportedLanguage;
  label: string;
  nativeLabel: string;
  speechLocale: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: 'ta', label: 'Tamil', nativeLabel: 'தமிழ்', speechLocale: 'ta-IN' },
  { code: 'en', label: 'English', nativeLabel: 'English', speechLocale: 'en-IN' },
  { code: 'hi', label: 'Hindi', nativeLabel: 'हिन्दी', speechLocale: 'hi-IN' },
];

export interface WelcomeCopy {
  brandName: string;
  greeting: string;
  subtitle: string;
  selectLanguage: string;
  micIdle: string;
  micListening: string;
  micProcessing: string;
  micResponding: string;
  micError: string;
  textFallbackPlaceholder: string;
  sendButton: string;
  apiConnected: string;
  apiChecking: string;
  apiUnavailable: string;
  consentTitle: string;
  consentBody: string;
  consentAccept: string;
  consentDecline: string;
}

export const WELCOME_COPY: Record<SupportedLanguage, WelcomeCopy> = {
  en: {
    brandName: 'Nalam Maruthuvar Voice',
    greeting: 'Vanakkam! How can I help you today?',
    subtitle: 'Your Multilingual Voice-First Healthcare Companion',
    selectLanguage: 'Choose your language',
    micIdle: 'Tap microphone to speak',
    micListening: 'Listening... Speak naturally in Tamil, English or Hindi',
    micProcessing: 'Understanding your request...',
    micResponding: 'Speaking response...',
    micError: 'Microphone unavailable. Use the text input below.',
    textFallbackPlaceholder: 'Type your health or appointment request...',
    sendButton: 'Send',
    apiConnected: 'Backend connected',
    apiChecking: 'Checking backend...',
    apiUnavailable: 'Backend offline',
    consentTitle: 'Voice Recording & Privacy Consent',
    consentBody:
      'Before starting voice capture, please confirm you consent to processing your speech for this session. No audio or sensitive patient data is stored permanently.',
    consentAccept: 'I Consent & Enable Mic',
    consentDecline: 'Use Text Input Only',
  },
  ta: {
    brandName: 'நலம் மருத்துவர் குரல்',
    greeting: 'வணக்கம்! இன்று நான் உங்களுக்கு எப்படி உதவலாம்?',
    subtitle: 'உங்கள் பன்மொழி குரல்-முதல் சுகாதாரத் துணை',
    selectLanguage: 'உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்',
    micIdle: 'பேச மைக்ரோஃபோனைத் தட்டவும்',
    micListening: 'கேட்கிறது... தமிழ், ஆங்கிலம் அல்லது இந்தியில் பேசுங்கள்',
    micProcessing: 'உங்கள் கோரிக்கையைப் புரிந்துகொள்கிறது...',
    micResponding: 'பதில் கூறுகிறது...',
    micError: 'மைக்ரோஃபோன் கிடைக்கவில்லை. கீழே தட்டச்சு செய்யவும்.',
    textFallbackPlaceholder: 'உங்கள் மருத்துவமனை அல்லது சுகாதார கேள்வியை தட்டச்சு செய்யவும்...',
    sendButton: 'அனுப்பு',
    apiConnected: 'சேவையகம் இணைக்கப்பட்டது',
    apiChecking: 'சரிபார்க்கிறது...',
    apiUnavailable: 'சேவையகம் இணைப்பில் இல்லை',
    consentTitle: 'குரல் பதிவு மற்றும் தனியுரிமை ஒப்புதல்',
    consentBody:
      'குரல் உள்ளீட்டைத் தொடங்குவதற்கு முன், இந்த அமர்விற்கு உங்கள் பேச்சை செயலாக்க ஒப்புதல் அளிக்கவும். ஆடியோ அல்லது தனிப்பட்ட நோயாளி தரவு நிரந்தரமாக சேமிக்கப்படாது.',
    consentAccept: 'ஒப்புதல் & மைக் இயக்கு',
    consentDecline: 'எழுத்து உள்ளீடு மட்டும்',
  },
  hi: {
    brandName: 'नलम मरुथुवर वॉयस',
    greeting: 'नमस्ते! आज मैं आपकी क्या मदद कर सकता हूँ?',
    subtitle: 'आपका बहुभाषी वॉयस-फर्स्ट स्वास्थ्य साथी',
    selectLanguage: 'अपनी भाषा चुनें',
    micIdle: 'बोलने के लिए माइक टैप करें',
    micListening: 'सुन रहा है... तमिल, अंग्रेज़ी या हिंदी में बोलें',
    micProcessing: 'आपका अनुरोध समझा जा रहा है...',
    micResponding: 'जवाब बोला जा रहा है...',
    micError: 'माइक उपलब्ध नहीं है। नीचे लिखकर पूछें।',
    textFallbackPlaceholder: 'अपना अस्पताल या स्वास्थ्य प्रश्न लिखें...',
    sendButton: 'भेजें',
    apiConnected: 'बैकएंड जुड़ा हुआ है',
    apiChecking: 'जांचा जा रहा है...',
    apiUnavailable: 'बैकएंड उपलब्ध नहीं है',
    consentTitle: 'वॉयस रिकॉर्डिंग और गोपनीयता सहमति',
    consentBody:
      'आवाज़ रिकॉर्ड करने से पहले कृपया इस सत्र के लिए अपनी सहमति दें। कोई भी ऑडियो या संवेदनशील डेटा स्थायी रूप से सहेजा नहीं जाता है।',
    consentAccept: 'सहमति दें और माइक चालू करें',
    consentDecline: 'केवल टेक्स्ट का उपयोग करें',
  },
};
