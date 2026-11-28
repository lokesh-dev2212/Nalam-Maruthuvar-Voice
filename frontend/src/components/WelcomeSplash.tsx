import { useEffect, useState } from 'react';
import { HeartPulse } from 'lucide-react';
import { MedicalKitIllustration, type MedicalKitStage } from './MedicalKitIllustration';

interface WelcomeSplashProps {
  onComplete: () => void;
}

export function WelcomeSplash({ onComplete }: WelcomeSplashProps) {
  const [stage, setStage] = useState<MedicalKitStage>('closed');

  useEffect(() => {
    const openTimer = window.setTimeout(() => setStage('open'), 600);
    const returnTimer = window.setTimeout(() => setStage('return'), 2300);
    const doneTimer = window.setTimeout(onComplete, 3200);

    return () => {
      window.clearTimeout(openTimer);
      window.clearTimeout(returnTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-gradient-to-br from-[#edfcf9] via-[#e2f7fb] to-[#efeaff] px-5 py-10 text-slate-900">
      <div
        className="pointer-events-none absolute -left-24 top-10 h-80 w-80 rounded-full bg-teal-200/40 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -right-24 bottom-8 h-96 w-96 rounded-full bg-indigo-200/35 blur-3xl"
        aria-hidden="true"
      />

      <div className="relative z-10 mx-auto grid w-full max-w-5xl grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="animate-splash-enter order-2 flex flex-col items-center text-center lg:order-1 lg:col-span-6 lg:items-start lg:text-left">
          <div className="mb-5 inline-flex items-center gap-2.5 rounded-full border border-teal-200/80 bg-white/85 px-4 py-2 shadow-sm backdrop-blur-md">
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-teal-500 to-cyan-500 text-white shadow-sm">
              <HeartPulse className="h-4 w-4" aria-hidden="true" />
            </span>
            <span className="text-xs font-bold tracking-wide text-teal-800">
              AI Voice Healthcare · India
            </span>
          </div>

          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            Nalam Maruthuvar{' '}
            <span className="bg-gradient-to-r from-teal-600 via-cyan-600 to-indigo-600 bg-clip-text text-transparent">
              Voice
            </span>
          </h1>

          <p className="mt-3.5 max-w-md text-sm font-medium leading-relaxed text-slate-600 sm:text-base">
            Multilingual Voice-First Healthcare Companion
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-2 lg:justify-start">
            {['தமிழ்', 'English', 'हिन्दी'].map((langLabel) => (
              <span
                key={langLabel}
                className="rounded-xl border border-white/90 bg-white/80 px-3.5 py-1.5 text-xs font-semibold text-teal-800 shadow-xs backdrop-blur-sm"
              >
                {langLabel}
              </span>
            ))}
          </div>
        </div>

        <div className="order-1 flex items-center justify-center lg:order-2 lg:col-span-6">
          <MedicalKitIllustration stage={stage} />
        </div>
      </div>
    </div>
  );
}
