import { useState } from 'react';
import { ArrowLeftRight, CheckCircle2, Mic, Volume2 } from 'lucide-react';
import { SAMPLE_TRANSLATION_PHRASES } from '../data/prototypeClinicalData';
import { speakText } from '../modules/speech/voiceEngine';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../types/language';

interface TranslationScreenProps {
  onRequestVoice: (lang: SupportedLanguage, onTranscript: (text: string) => void) => void;
}

interface TranslationTurn {
  id: string;
  role: 'patient' | 'doctor';
  sourceLang: SupportedLanguage;
  targetLang: SupportedLanguage;
  original: string;
  translated: string;
  confirmed: boolean;
}

export function TranslationScreen({ onRequestVoice }: TranslationScreenProps) {
  const [patientLang, setPatientLang] = useState<SupportedLanguage>('ta');
  const [doctorLang, setDoctorLang] = useState<SupportedLanguage>('en');
  const [turns, setTurns] = useState<TranslationTurn[]>(() =>
    SAMPLE_TRANSLATION_PHRASES.map((item, idx) => ({
      id: `sample-${idx}`,
      ...item,
      confirmed: false,
    }))
  );

  const handleSwap = () => {
    setPatientLang(doctorLang);
    setDoctorLang(patientLang);
  };

  const addCapturedTurn = (role: 'patient' | 'doctor', spokenText: string) => {
    const sourceLang = role === 'patient' ? patientLang : doctorLang;
    const targetLang = role === 'patient' ? doctorLang : patientLang;
    const turn: TranslationTurn = {
      id: `turn-${Date.now()}`,
      role,
      sourceLang,
      targetLang,
      original: spokenText,
      translated: `[Pending AI Medical Translation API (${sourceLang.toUpperCase()} → ${targetLang.toUpperCase()})] Captured: "${spokenText}"`,
      confirmed: false,
    };
    setTurns((prev) => [turn, ...prev]);
  };

  const toggleConfirm = (id: string) => {
    setTurns((prev) =>
      prev.map((item) => (item.id === id ? { ...item, confirmed: !item.confirmed } : item))
    );
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel rounded-3xl p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              Doctor–Patient Translation
            </h1>
            <p className="text-xs text-slate-600 sm:text-sm">
              Independent speaking controls for patient and doctor with voice playback.
            </p>
          </div>
          <span className="rounded-full border border-amber-200 bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
            Live AI Translation Pending
          </span>
        </div>

        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4">
          <div className="glass-card rounded-2xl p-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Patient
            </label>
            <select
              value={patientLang}
              onChange={(e) => setPatientLang(e.target.value as SupportedLanguage)}
              className="mt-1 w-full rounded-xl border border-teal-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-800"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap patient and doctor languages"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-teal-200 bg-white text-teal-700 shadow-sm hover:bg-teal-50"
          >
            <ArrowLeftRight className="h-4 w-4" aria-hidden="true" />
          </button>

          <div className="glass-card rounded-2xl p-3">
            <label className="block text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Doctor
            </label>
            <select
              value={doctorLang}
              onChange={(e) => setDoctorLang(e.target.value as SupportedLanguage)}
              className="mt-1 w-full rounded-xl border border-teal-200 bg-white px-2.5 py-2 text-sm font-semibold text-slate-800"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.nativeLabel} ({lang.label})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onRequestVoice(patientLang, (text) => addCapturedTurn('patient', text))}
            className="flex items-center justify-center gap-2 rounded-2xl bg-teal-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-teal-700"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span>Patient Speak ({patientLang.toUpperCase()})</span>
          </button>
          <button
            type="button"
            onClick={() => onRequestVoice(doctorLang, (text) => addCapturedTurn('doctor', text))}
            className="flex items-center justify-center gap-2 rounded-2xl bg-cyan-600 px-4 py-3.5 text-sm font-bold text-white shadow-sm hover:bg-cyan-700"
          >
            <Mic className="h-5 w-5" aria-hidden="true" />
            <span>Doctor Speak ({doctorLang.toUpperCase()})</span>
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {turns.map((turn) => (
          <div key={turn.id} className="glass-card rounded-2xl p-4">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span
                className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                  turn.role === 'patient'
                    ? 'bg-teal-100 text-teal-800'
                    : 'bg-cyan-100 text-cyan-800'
                }`}
              >
                {turn.role === 'patient' ? 'Patient' : 'Doctor'} ({turn.sourceLang.toUpperCase()} →{' '}
                {turn.targetLang.toUpperCase()})
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => speakText(turn.translated, turn.targetLang)}
                  className="inline-flex items-center gap-1 rounded-xl border border-teal-200 bg-white px-2.5 py-1 text-xs font-semibold text-teal-700 hover:bg-teal-50"
                >
                  <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Play</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleConfirm(turn.id)}
                  className={`inline-flex items-center gap-1 rounded-xl px-2.5 py-1 text-xs font-semibold ${
                    turn.confirmed
                      ? 'bg-emerald-600 text-white'
                      : 'border border-slate-200 bg-white text-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{turn.confirmed ? 'Confirmed' : 'Confirm'}</span>
                </button>
              </div>
            </div>
            <p className="text-sm font-medium text-slate-900">{turn.original}</p>
            <p className="mt-1.5 rounded-xl bg-slate-50/90 px-3 py-2 text-sm text-slate-700">
              {turn.translated}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}

