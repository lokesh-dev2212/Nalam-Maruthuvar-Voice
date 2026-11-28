import { ShieldCheck } from 'lucide-react';

interface ConsentBannerProps {
  title: string;
  body: string;
  acceptLabel: string;
  declineLabel: string;
  onAccept: () => void;
  onDecline: () => void;
}

export function ConsentBanner({
  title,
  body,
  acceptLabel,
  declineLabel,
  onAccept,
  onDecline,
}: ConsentBannerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="voice-consent-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-sm"
    >
      <div className="glass-panel w-full max-w-md rounded-3xl p-6">
        <div className="mb-3 flex items-center gap-3 text-teal-700">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-100">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 id="voice-consent-title" className="text-lg font-bold text-slate-900">
            {title}
          </h2>
        </div>
        <p className="text-sm leading-relaxed text-slate-600">{body}</p>
        <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onAccept}
            className="flex-1 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white transition hover:bg-teal-700"
          >
            {acceptLabel}
          </button>
          <button
            type="button"
            onClick={onDecline}
            className="flex-1 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            {declineLabel}
          </button>
        </div>
      </div>
    </div>
  );
}

