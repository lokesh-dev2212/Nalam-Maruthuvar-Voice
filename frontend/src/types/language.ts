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
  pauseButton: string;
  stopButton: string;
  restartButton: string;
  privacyNotice: string;
  upcomingAppointmentLabel: string;
  prototypeSampleBadge: string;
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
    pauseButton: 'Pause',
    stopButton: 'Stop',
    restartButton: 'Restart',
    privacyNotice: 'Voice is processed for this session using your browser microphone permission.',
    upcomingAppointmentLabel: 'Upcoming Appointment',
    prototypeSampleBadge: 'Prototype Sample',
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
    pauseButton: 'இடைநிறுத்து',
    stopButton: 'நிறுத்து',
    restartButton: 'மீண்டும் தொடங்கு',
    privacyNotice: 'உங்கள் உலாவி மைக்ரோஃபோன் அனுமதியுடன் இந்த அமர்விற்கு குரல் செயலாக்கப்படுகிறது.',
    upcomingAppointmentLabel: 'வரவிருக்கும் சந்திப்பு',
    prototypeSampleBadge: 'மாதிரி தரவு',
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
    pauseButton: 'रोकें',
    stopButton: 'बंद करें',
    restartButton: 'फिर से शुरू करें',
    privacyNotice: 'इस सत्र के लिए आपकी ब्राउज़र माइक्रोफ़ोन अनुमति से आवाज़ प्रोसेस की जाती है।',
    upcomingAppointmentLabel: 'आगामी अपॉइंटमेंट',
    prototypeSampleBadge: 'प्रोटोटाइप सैंपल',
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

export interface ScreenTitlesCopy {
  appointmentsTitle: string;
  appointmentsSub: string;
  translationTitle: string;
  translationSub: string;
  prescriptionTitle: string;
  prescriptionSub: string;
  remindersTitle: string;
  remindersSub: string;
  followupsTitle: string;
  followupsSub: string;
  prototypeBadge: string;
  confirmBookingBtn: string;
  takenBtn: string;
  skipBtn: string;
}

export const SCREEN_COPY: Record<SupportedLanguage, ScreenTitlesCopy> = {
  en: {
    appointmentsTitle: 'Hospital & Appointment Booking',
    appointmentsSub: 'Voice-guided search, slot selection, and confirmation.',
    translationTitle: 'Doctor–Patient Translation',
    translationSub: 'Independent speaking controls for patient and doctor with voice playback.',
    prescriptionTitle: 'Prescription Scan & Explanation',
    prescriptionSub: 'Upload or capture a prescription image to review medicine explanations.',
    remindersTitle: 'Medication Reminders',
    remindersSub: 'Schedule with food timing and voice queries.',
    followupsTitle: 'Follow-Up Appointments',
    followupsSub: 'Track your upcoming visit and manage reminder alerts.',
    prototypeBadge: 'Prototype Sample Data',
    confirmBookingBtn: 'Book Appointment',
    takenBtn: 'Taken',
    skipBtn: 'Skip',
  },
  ta: {
    appointmentsTitle: 'மருத்துவமனை & நேரப் பதிவு',
    appointmentsSub: 'குரல் மூலம் மருத்துவமனை தேடல் மற்றும் உறுதிப்படுத்தல்.',
    translationTitle: 'மருத்துவர்–நோயாளி மொழிபெயர்ப்பு',
    translationSub: 'நோயாளி மற்றும் மருத்துவருக்கான தனித்தனி குரல் கட்டுப்பாடுகள்.',
    prescriptionTitle: 'மருந்து சீட்டு & விளக்கம்',
    prescriptionSub: 'மருந்து சீட்டை பதிவேற்றி மருந்து விளக்கங்களைப் பார்க்கவும்.',
    remindersTitle: 'மருந்து நினைவூட்டல்',
    remindersSub: 'உணவு நேர அட்டவணை மற்றும் குரல் கேள்விகள்.',
    followupsTitle: 'தொடர் சிகிச்சைகள்',
    followupsSub: 'அடுத்த மருத்துவ சந்திப்பு மற்றும் நினைவூட்டல்களை நிர்வகிக்கவும்.',
    prototypeBadge: 'மாதிரி தரவு (Prototype)',
    confirmBookingBtn: 'பதிவு செய்',
    takenBtn: 'எடுத்தேன்',
    skipBtn: 'தவிர்',
  },
  hi: {
    appointmentsTitle: 'अस्पताल और अपॉइंटमेंट बुकिंग',
    appointmentsSub: 'आवाज़ से अस्पताल खोज, स्लॉट चयन और बुकिंग पुष्टि।',
    translationTitle: 'डॉक्टर–मरीज़ अनुवाद',
    translationSub: 'मरीज़ और डॉक्टर के लिए अलग-अलग बोलने और सुनने के नियंत्रण।',
    prescriptionTitle: 'पर्चा स्कैन और विवरण',
    prescriptionSub: 'दवाओं का सरल विवरण देखने के लिए पर्चे की फोटो अपलोड करें।',
    remindersTitle: 'दवा रिमाइंडर',
    remindersSub: 'भोजन के समय के साथ दवा अनुसूची और वॉयस प्रश्न।',
    followupsTitle: 'फॉलो-अप अपॉइंटमेंट',
    followupsSub: 'अपनी आगामी डॉक्टर विज़िट और रिमाइंडर देखें।',
    prototypeBadge: 'प्रोटोटाइप सैंपल डेटा',
    confirmBookingBtn: 'अपॉइंटमेंट बुक करें',
    takenBtn: 'ली गई',
    skipBtn: 'छोड़ें',
  },
};
