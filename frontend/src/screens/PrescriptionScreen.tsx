import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { AlertTriangle, Camera, CheckCircle2, FileScan, Pill, Volume2 } from 'lucide-react';
import { SAMPLE_PRESCRIPTION_MEDICINES } from '../data/prototypeClinicalData';
import { isAffirmativeResponse, speakText } from '../modules/speech/voiceEngine';
import { SCREEN_COPY, type SupportedLanguage } from '../types/language';

interface PrescriptionScreenProps {
  language: SupportedLanguage;
  isVerified: boolean;
  onVerifySchedule: () => void;
  onSpeakAndListen: (
    text: string,
    lang: SupportedLanguage,
    onNextTranscript?: (text: string) => void
  ) => void;
}

export function PrescriptionScreen({
  language,
  isVerified,
  onVerifySchedule,
  onSpeakAndListen,
}: PrescriptionScreenProps) {
  const screenCopy = SCREEN_COPY[language];
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasGuidedRef = useRef(false);

  useEffect(() => {
    if (hasGuidedRef.current) return;
    hasGuidedRef.current = true;

    const guideByLang: Record<SupportedLanguage, string> = {
      en: 'Please upload or capture your prescription photo. Say upload to open the camera, or say explain to hear sample medicines. Always verify with a doctor or pharmacist.',
      ta: 'உங்கள் மருந்து சீட்டு புகைப்படத்தை பதிவேற்றவும். கேமராவைத் திறக்க "upload" என்று சொல்லவும் அல்லது மருத்துவர்/மருந்தாளரிடம் உறுதிப்படுத்தவும்.',
      hi: 'कृपया अपने पर्चे की फोटो अपलोड करें। कैमरा खोलने के लिए "upload" बोलें। हमेशा डॉक्टर या फार्मासिस्ट से सत्यापित करें।',
    };
    const handlePrescriptionVoice = (spoken: string) => {
      const lower = spoken.toLowerCase();
      if (lower.includes('upload') || lower.includes('camera') || lower.includes('photo')) {
        fileInputRef.current?.click();
      } else if (lower.includes('explain') || lower.includes('read') || lower.includes('medicine')) {
        const summary = SAMPLE_PRESCRIPTION_MEDICINES.map(
          (m) => `${m.name}: ${m.explanation[language]}`
        ).join(' ');
        onSpeakAndListen(summary, language, handlePrescriptionVoice);
      } else if (isAffirmativeResponse(spoken) || lower.includes('verify')) {
        onVerifySchedule();
      }
    };

    onSpeakAndListen(guideByLang[language], language, handlePrescriptionVoice);
  }, [language, onSpeakAndListen, onVerifySchedule]);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
  };

  return (
    <div className="animate-page-in space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              {screenCopy.prescriptionTitle}
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">{screenCopy.prescriptionSub}</p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            OCR Integration Pending · Sample Rx
          </span>
        </div>

        <div className="flex flex-col items-center justify-between gap-4 rounded-2xl border border-dashed border-teal-300 bg-teal-50/50 p-5 sm:flex-row">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-teal-100 text-teal-700">
              <FileScan className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {previewUrl ? 'Uploaded Prescription Preview' : 'Sample Prototype Prescription'}
              </p>
              <p className="text-xs text-slate-600">
                {previewUrl
                  ? 'Image captured. Live OCR extraction is pending; sample medicines are shown below.'
                  : 'Capture or upload a clear photo of your doctor’s prescription.'}
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-gradient-to-r from-teal-600 to-cyan-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:opacity-95">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Capture / Upload</span>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
          </label>
        </div>

        {previewUrl && (
          <div className="mt-4 overflow-hidden rounded-2xl border border-teal-100 bg-white p-2">
            <img
              src={previewUrl}
              alt="Uploaded prescription preview"
              className="max-h-56 w-full rounded-xl object-contain"
            />
          </div>
        )}
      </div>

      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
          Sample Extracted Medicines (Demo Data Only)
        </h2>

        {SAMPLE_PRESCRIPTION_MEDICINES.map((med, idx) => (
          <div key={med.id} className="glass-card flex items-start justify-between gap-3 rounded-2xl p-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
                  idx === 1 ? 'bg-rose-50 text-rose-600' : 'bg-cyan-50 text-cyan-700'
                }`}
              >
                <Pill className="h-5 w-5" aria-hidden="true" />
              </div>
              <div>
                <p className="font-bold text-slate-900">{med.name}</p>
                <p className="text-xs font-medium text-teal-700">
                  {med.dosage} · {med.timing} · {med.mealInstruction}
                </p>
                <p className="mt-1 text-sm text-slate-700">{med.explanation[language]}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => speakText(`${med.name}. ${med.explanation[language]}`, language)}
              aria-label={`Listen to explanation for ${med.name}`}
              className="shrink-0 rounded-xl border border-teal-200 bg-white p-2.5 text-teal-700 hover:bg-teal-50"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        ))}

        <div className="glass-panel rounded-3xl border-amber-200 bg-amber-50/70 p-5">
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-amber-700" aria-hidden="true" />
            <div className="space-y-3">
              <p className="text-sm font-medium text-amber-950">
                Safety Notice: This app does not independently diagnose or prescribe. A doctor or
                pharmacist must verify these medicines before activating your reminder schedule.
              </p>
              <button
                type="button"
                onClick={onVerifySchedule}
                className={`inline-flex items-center gap-2 rounded-2xl px-5 py-3 text-sm font-bold shadow-sm transition ${
                  isVerified
                    ? 'bg-emerald-600 text-white'
                    : 'bg-gradient-to-r from-teal-600 to-cyan-600 text-white hover:opacity-95'
                }`}
              >
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>
                  {isVerified
                    ? 'Verified by Doctor / Pharmacist (Schedule Active)'
                    : 'Confirm & Verify with Doctor / Pharmacist'}
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
