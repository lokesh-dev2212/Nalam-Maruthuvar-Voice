import { useState, type ChangeEvent } from 'react';
import { AlertTriangle, Camera, CheckCircle2, FileScan, Pill, Volume2 } from 'lucide-react';
import { SAMPLE_PRESCRIPTION_MEDICINES } from '../data/prototypeClinicalData';
import { speakText } from '../modules/speech/voiceEngine';
import type { SupportedLanguage } from '../types/language';

interface PrescriptionScreenProps {
  language: SupportedLanguage;
  isVerified: boolean;
  onVerifySchedule: () => void;
}

export function PrescriptionScreen({
  language,
  isVerified,
  onVerifySchedule,
}: PrescriptionScreenProps) {
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [hasPrescription, setHasPrescription] = useState(true);

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const objectUrl = URL.createObjectURL(file);
    setPreviewUrl(objectUrl);
    setHasPrescription(true);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Prescription Scan & Explanation
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              Upload or capture a prescription image to review medicine explanations.
            </p>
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
                {previewUrl ? 'Prescription Image Loaded' : 'Sample Prescription Active'}
              </p>
              <p className="text-xs text-slate-600">
                Capture or upload a clear photo of your doctor&apos;s prescription.
              </p>
            </div>
          </div>

          <label className="inline-flex cursor-pointer items-center gap-2 rounded-2xl bg-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-teal-700">
            <Camera className="h-4 w-4" aria-hidden="true" />
            <span>Capture / Upload</span>
            <input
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

      {hasPrescription && (
        <div className="space-y-3">
          <h2 className="text-sm font-bold uppercase tracking-wide text-slate-600">
            Extracted Medicines (Sample Prototype)
          </h2>

          {SAMPLE_PRESCRIPTION_MEDICINES.map((med) => (
            <div key={med.id} className="glass-card flex items-start justify-between gap-3 rounded-2xl p-4">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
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
                      : 'bg-teal-600 text-white hover:bg-teal-700'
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
      )}
    </div>
  );
}

