import { useState, type FormEvent } from 'react';
import { Mic, MicOff, Send, Volume2 } from 'lucide-react';
import type { VoiceState } from '../types/language';

interface VoiceOrbButtonProps {
  voiceState: VoiceState;
  statusLabel: string;
  textPlaceholder: string;
  sendLabel: string;
  transcript?: string;
  onMicClick: () => void;
  onTextSubmit: (text: string) => void;
  compact?: boolean;
}

const WAVE_BARS = [0.4, 0.75, 1, 0.6, 0.9, 0.5, 0.85, 0.45];

export function VoiceOrbButton({
  voiceState,
  statusLabel,
  textPlaceholder,
  sendLabel,
  transcript,
  onMicClick,
  onTextSubmit,
  compact = false,
}: VoiceOrbButtonProps) {
  const [textInput, setTextInput] = useState('');

  const isListening = voiceState === 'listening';
  const isResponding = voiceState === 'responding';
  const isError = voiceState === 'error';

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    onTextSubmit(trimmed);
    setTextInput('');
  };

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <div className="relative flex items-center justify-center">
        {(isListening || isResponding) && (
          <span
            className="absolute h-28 w-28 animate-ping rounded-full bg-teal-400/30"
            aria-hidden="true"
          />
        )}
        <button
          type="button"
          onClick={onMicClick}
          aria-pressed={isListening}
          aria-label={statusLabel}
          className={`relative z-10 flex items-center justify-center rounded-full shadow-xl transition-all focus:outline-none focus:ring-4 focus:ring-teal-400/40 ${
            compact ? 'h-16 w-16' : 'h-24 w-24'
          } ${
            isListening
              ? 'scale-105 bg-gradient-to-br from-emerald-500 to-teal-600 text-white ring-4 ring-emerald-200'
              : isResponding
                ? 'bg-gradient-to-br from-cyan-500 to-teal-600 text-white ring-4 ring-cyan-200'
                : isError
                  ? 'bg-gradient-to-br from-rose-500 to-rose-600 text-white'
                  : 'bg-gradient-to-br from-teal-500 to-cyan-600 text-white hover:scale-105'
          }`}
        >
          {isResponding ? (
            <Volume2 className={compact ? 'h-7 w-7' : 'h-10 w-10'} aria-hidden="true" />
          ) : isError ? (
            <MicOff className={compact ? 'h-7 w-7' : 'h-10 w-10'} aria-hidden="true" />
          ) : (
            <Mic className={compact ? 'h-7 w-7' : 'h-10 w-10'} aria-hidden="true" />
          )}
        </button>
      </div>

      {(isListening || isResponding) && (
        <div className="flex h-7 items-center gap-1.5" aria-hidden="true">
          {WAVE_BARS.map((height, idx) => (
            <span
              key={idx}
              className="animate-wave-bar w-1.5 rounded-full bg-teal-500"
              style={{
                height: `${Math.round(height * 26)}px`,
                animationDelay: `${idx * 90}ms`,
              }}
            />
          ))}
        </div>
      )}

      <p className="text-center text-sm font-medium text-slate-700">{statusLabel}</p>

      {transcript && (
        <div className="w-full rounded-2xl border border-teal-100 bg-teal-50/70 px-4 py-2.5 text-center text-sm text-teal-900">
          “{transcript}”
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex w-full max-w-lg items-center gap-2">
        <input
          type="text"
          value={textInput}
          onChange={(e) => setTextInput(e.target.value)}
          placeholder={textPlaceholder}
          aria-label={textPlaceholder}
          className="min-w-0 flex-1 rounded-2xl border border-teal-200/80 bg-white/90 px-4 py-3 text-sm text-slate-800 placeholder:text-slate-400 focus:border-teal-500 focus:outline-none focus:ring-2 focus:ring-teal-500/20"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-2xl bg-teal-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{sendLabel}</span>
        </button>
      </form>
    </div>
  );
}

