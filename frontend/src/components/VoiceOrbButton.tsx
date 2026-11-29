import { useState, type FormEvent } from 'react';
import { Lightbulb, Loader2, Mic, MicOff, Pause, RotateCcw, Send, Square, Volume2 } from 'lucide-react';
import type { VoiceState } from '../types/language';

interface VoiceOrbButtonProps {
  voiceState: VoiceState;
  statusLabel: string;
  textPlaceholder: string;
  sendLabel: string;
  pauseLabel?: string;
  stopLabel?: string;
  restartLabel?: string;
  transcript?: string;
  isConversationActive?: boolean;
  onMicClick: () => void;
  onPause?: () => void;
  onStop?: () => void;
  onRestart?: () => void;
  onTextSubmit: (text: string) => void;
  compact?: boolean;
}

const LEFT_WAVE_BARS = [0.22, 0.36, 0.56, 0.42, 0.78, 0.52, 0.96, 0.68, 0.88, 0.48, 0.66, 0.34, 0.24];
const RIGHT_WAVE_BARS = [0.24, 0.34, 0.66, 0.48, 0.88, 0.68, 0.96, 0.52, 0.78, 0.42, 0.56, 0.36, 0.22];

export function VoiceOrbButton({
  voiceState,
  statusLabel,
  textPlaceholder,
  sendLabel,
  pauseLabel = 'Pause',
  stopLabel = 'Stop',
  restartLabel = 'Restart',
  transcript,
  isConversationActive = false,
  onMicClick,
  onPause,
  onStop,
  onRestart,
  onTextSubmit,
  compact = false,
}: VoiceOrbButtonProps) {
  const [textInput, setTextInput] = useState('');

  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';
  const isResponding = voiceState === 'responding';
  const isError = voiceState === 'error';
  const isAnimated = isListening || isResponding;

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = textInput.trim();
    if (!trimmed) return;
    onTextSubmit(trimmed);
    setTextInput('');
  };

  return (
    <div className="flex w-full flex-col items-center gap-2.5 sm:gap-3">
      {/* Dual-sided Animated Waveforms + Glowing Gradient Mic Orb */}
      <div className="flex items-center justify-center gap-3 sm:gap-7">
        {/* Left Waveform */}
        <div className="flex h-12 items-center gap-1 sm:gap-1.5" aria-hidden="true">
          {LEFT_WAVE_BARS.map((height, idx) => (
            <span
              key={idx}
              className={`w-1 rounded-full bg-gradient-to-t from-indigo-400 via-cyan-400 to-teal-400 transition-opacity ${
                idx < 3 || idx > 9 ? 'hidden sm:inline-block' : ''
              } ${isAnimated ? 'animate-wave-bar opacity-95' : 'opacity-65'}`}
              style={{
                height: `${Math.round(height * (compact ? 26 : 42))}px`,
                animationDelay: `${idx * 70}ms`,
              }}
            />
          ))}
        </div>

        {/* Central Orb with Concentric Glowing Rings */}
        <div className="relative flex items-center justify-center py-1">
          {isAnimated && (
            <span
              className={`absolute animate-ping rounded-full ${
                compact ? 'h-20 w-20' : 'h-28 w-28 sm:h-32 sm:w-32'
              } ${isListening ? 'bg-teal-400/25' : 'bg-indigo-400/25'}`}
              aria-hidden="true"
            />
          )}
          <span
            className={`absolute rounded-full border-4 transition-all ${
              compact ? 'h-18 w-18' : 'h-26 w-26 sm:h-28 sm:w-28'
            } ${
              isListening
                ? 'border-teal-200/90 shadow-[0_0_34px_rgba(20,184,166,0.5)]'
                : 'border-white/90 shadow-[0_0_30px_rgba(99,102,241,0.3)]'
            }`}
            aria-hidden="true"
          />

          <button
            type="button"
            onClick={onMicClick}
            aria-pressed={isListening}
            aria-label={statusLabel}
            className={`relative z-10 flex items-center justify-center rounded-full border-2 border-white/90 shadow-[0_18px_40px_-8px_rgba(20,184,166,0.55)] transition-all focus:outline-none focus:ring-4 focus:ring-teal-400/40 ${
              compact ? 'h-15 w-15' : 'h-22 w-22 sm:h-24 sm:w-24'
            } ${
              isListening
                ? 'scale-105 bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600 text-white'
                : isProcessing
                  ? 'bg-gradient-to-br from-sky-500 to-indigo-600 text-white'
                  : isResponding
                    ? 'bg-gradient-to-br from-cyan-400 via-teal-500 to-indigo-500 text-white'
                    : isError
                      ? 'bg-gradient-to-br from-rose-500 to-rose-600 text-white'
                      : 'bg-gradient-to-br from-teal-400 via-cyan-500 to-indigo-500 text-white hover:scale-105'
            }`}
          >
            {isProcessing ? (
              <Loader2
                className={`${compact ? 'h-7 w-7' : 'h-11 w-11'} animate-spin`}
                aria-hidden="true"
              />
            ) : isResponding ? (
              <Volume2 className={compact ? 'h-7 w-7' : 'h-11 w-11'} aria-hidden="true" />
            ) : isError ? (
              <MicOff className={compact ? 'h-7 w-7' : 'h-11 w-11'} aria-hidden="true" />
            ) : (
              <Mic className={compact ? 'h-7 w-7' : 'h-11 w-11'} aria-hidden="true" />
            )}
          </button>
        </div>

        {/* Right Waveform */}
        <div className="flex h-12 items-center gap-1 sm:gap-1.5" aria-hidden="true">
          {RIGHT_WAVE_BARS.map((height, idx) => (
            <span
              key={idx}
              className={`w-1 rounded-full bg-gradient-to-t from-teal-400 via-cyan-400 to-indigo-500 transition-opacity ${
                idx < 3 || idx > 9 ? 'hidden sm:inline-block' : ''
              } ${isAnimated ? 'animate-wave-bar opacity-95' : 'opacity-65'}`}
              style={{
                height: `${Math.round(height * (compact ? 26 : 42))}px`,
                animationDelay: `${idx * 70}ms`,
              }}
            />
          ))}
        </div>
      </div>

      <p className="text-center text-sm font-semibold text-slate-700">{statusLabel}</p>

      {/* Stop / Restart / Pause Controls */}
      {(isConversationActive || isListening || isResponding || onRestart) && (
        <div className="flex flex-wrap items-center justify-center gap-2.5">
          {onPause && (isListening || isResponding) && (
            <button
              type="button"
              onClick={onPause}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/90 bg-white/85 px-4 py-2 text-xs font-bold text-slate-700 shadow-xs hover:bg-white"
            >
              <Pause className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
              <span>{pauseLabel}</span>
            </button>
          )}
          {onStop && (isListening || isResponding || isConversationActive) && (
            <button
              type="button"
              onClick={onStop}
              className="inline-flex items-center gap-1.5 rounded-full border border-rose-200 bg-rose-50/90 px-4 py-2 text-xs font-bold text-rose-700 shadow-xs hover:bg-rose-100"
            >
              <Square className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{stopLabel}</span>
            </button>
          )}
          {onRestart && (
            <button
              type="button"
              onClick={onRestart}
              className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white/85 px-4 py-2 text-xs font-bold text-slate-800 shadow-xs hover:bg-white"
            >
              <RotateCcw className="h-3.5 w-3.5 text-indigo-600" aria-hidden="true" />
              <span>{restartLabel}</span>
            </button>
          )}
        </div>
      )}

      {transcript && (
        <div className="max-h-16 w-full max-w-lg overflow-y-auto rounded-2xl border border-teal-100 bg-white/85 px-4 py-2 text-center text-sm font-semibold text-teal-950 shadow-xs">
          “{transcript}”
        </div>
      )}

      {/* Glassmorphic Text Fallback Bar + Gradient Send CTA */}
      <form onSubmit={handleSubmit} className="flex w-full max-w-xl items-center gap-2.5">
        <div className="glass-card flex min-w-0 flex-1 items-center gap-2 rounded-full px-4 py-2.5">
          <Lightbulb className="h-4 w-4 shrink-0 text-teal-600" aria-hidden="true" />
          <input
            type="text"
            value={textInput}
            onChange={(e) => setTextInput(e.target.value)}
            placeholder={textPlaceholder}
            aria-label={textPlaceholder}
            className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-gradient-to-r from-teal-500 via-cyan-500 to-indigo-500 px-5 py-3 text-sm font-bold text-white shadow-md transition hover:opacity-95 focus:outline-none focus:ring-2 focus:ring-teal-500"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>{sendLabel}</span>
        </button>
      </form>
    </div>
  );
}
