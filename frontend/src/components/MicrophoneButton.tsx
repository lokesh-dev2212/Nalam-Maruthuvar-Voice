import { Mic } from 'lucide-react';

interface MicrophoneButtonProps {
  isActive: boolean;
  readyLabel: string;
  activeLabel: string;
  hint: string;
  onToggle: () => void;
}

export function MicrophoneButton({
  isActive,
  readyLabel,
  activeLabel,
  hint,
  onToggle,
}: MicrophoneButtonProps) {
  return (
    <div className="flex flex-col items-center gap-4">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={isActive}
        aria-label={isActive ? activeLabel : readyLabel}
        className={`relative flex h-24 w-24 items-center justify-center rounded-full shadow-lg transition-all focus:outline-none focus:ring-4 focus:ring-teal-500/30 ${
          isActive
            ? 'scale-105 bg-emerald-600 text-white ring-4 ring-emerald-200'
            : 'bg-teal-600 text-white hover:bg-teal-700'
        }`}
      >
        <Mic className="h-10 w-10" aria-hidden="true" />
      </button>

      <div className="text-center">
        <p className="text-base font-semibold text-slate-800">
          {isActive ? activeLabel : readyLabel}
        </p>
        <p className="mt-1 max-w-sm text-xs text-slate-500">{hint}</p>
      </div>
    </div>
  );
}

