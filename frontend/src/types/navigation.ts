import type { SupportedLanguage } from './language';

export type ScreenId =
  | 'home'
  | 'appointments'
  | 'translation'
  | 'prescription'
  | 'reminders'
  | 'followups';

export interface NavItem {
  id: ScreenId;
  shortLabel: Record<SupportedLanguage, string>;
  label: Record<SupportedLanguage, string>;
}

export const NAV_ITEMS: NavItem[] = [
  {
    id: 'home',
    shortLabel: { en: 'Home', ta: 'முகப்பு', hi: 'होम' },
    label: { en: 'Voice Home', ta: 'குரல் முகப்பு', hi: 'वॉयस होम' },
  },
  {
    id: 'appointments',
    shortLabel: { en: 'Book', ta: 'பதிவு', hi: 'बुक' },
    label: { en: 'Hospital & Booking', ta: 'மருத்துவமனை பதிவு', hi: 'अस्पताल और बुकिंग' },
  },
  {
    id: 'translation',
    shortLabel: { en: 'Translate', ta: 'மொழிபெயர்ப்பு', hi: 'अनुवाद' },
    label: { en: 'Doctor Translation', ta: 'மருத்துவர் மொழிபெயர்ப்பு', hi: 'डॉक्टर अनुवाद' },
  },
  {
    id: 'prescription',
    shortLabel: { en: 'Rx Scan', ta: 'மருந்து சீட்டு', hi: 'पर्चा' },
    label: { en: 'Prescription Scan', ta: 'மருந்து சீட்டு விளக்கம்', hi: 'पर्चा स्कैन' },
  },
  {
    id: 'reminders',
    shortLabel: { en: 'Meds', ta: 'மருந்துகள்', hi: 'दवाइयाँ' },
    label: { en: 'Medication Reminders', ta: 'மருந்து நினைவூட்டல்', hi: 'दवा रिमाइंडर' },
  },
  {
    id: 'followups',
    shortLabel: { en: 'Follow-up', ta: 'தொடர்', hi: 'फॉलो-अप' },
    label: { en: 'Follow-Up Care', ta: 'தொடர் சிகிச்சை', hi: 'फॉलो-अप' },
  },
];

