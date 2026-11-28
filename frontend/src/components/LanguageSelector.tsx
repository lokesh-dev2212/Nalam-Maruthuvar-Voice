import { Globe } from 'lucide-react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../types/language';

interface LanguageSelectorProps {
  selectedLanguage: SupportedLanguage;
  label: string;
  onSelect: (language: SupportedLanguage) => void;
}

export function LanguageSelector({ selectedLanguage, label, onSelect }: LanguageSelectorProps) {
  return (
    <section aria-label={label} className="w-full max-w-md">
      <div className="mb-3 flex items-center justify-center gap-2 text-sm font-medium text-slate-600">
        <Globe className="h-4 w-4 text-teal-600" aria-hidden="true" />
        <span>{label}</span>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {SUPPORTED_LANGUAGES.map((lang) => {
          const isSelected = lang.code === selectedLanguage;
          return (
            <button
              key={lang.code}
              type="button"
              onClick={() => onSelect(lang.code)}
              aria-pressed={isSelected}
              className={`rounded-xl border px-3 py-2.5 text-center transition focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2 ${
                isSelected
                  ? 'border-teal-600 bg-teal-600 text-white shadow-sm'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-teal-300 hover:bg-teal-50/50'
              }`}
            >
              <span className="block text-sm font-semibold">{lang.nativeLabel}</span>
              <span
                className={`block text-xs ${isSelected ? 'text-teal-100' : 'text-slate-500'}`}
              >
                {lang.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

