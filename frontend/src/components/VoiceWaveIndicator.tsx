import { Loader2, Mic, MicOff, Volume2 } from 'lucide-react';
import { WELCOME_COPY, type SupportedLanguage, type VoiceState } from '../types/language';

interface VoiceWaveIndicatorProps {
  language: SupportedLanguage;
  voiceState: VoiceState;
  onMicClick: () => void;
  buttonLabel?: string;
}

const WAVE_BARS = [0.35, 0.72, 1, 0.6, 0.88, 0.45];

export function VoiceWaveIndicator({
  language,
  voiceState,
  onMicClick,
  buttonLabel,
}: VoiceWaveIndicatorProps) {
  const copy = WELCOME_COPY[language];
  const isListening = voiceState === 'listening';
  const isProcessing = voiceState === 'processing';
  const isSpeaking = voiceState === 'responding';
  const isError = voiceState === 'error';
  const isAnimated = isListening || isSpeaking;

  const statusText = isListening
    ? copy.micListening
    : isProcessing
      ? copy.micProcessing
      : isSpeaking
        ? copy.micResponding
        : isError
          ? copy.micError
          : buttonLabel || copy.micIdle;

  return (
    <div
      className={`inline-flex max-w-full items-center gap-2.5 rounded-full border border-white/90 bg-white/80 px-3 py-1.5 shadow-[0_10px_26px_-10px_rgba(13,148,136,0.28)] backdrop-blur-md transition-all ${
        isProcessing ? 'animate-pulse ring-2 ring-sky-300/70' : ''
      } ${isListening ? 'ring-2 ring-teal-400/70' : ''} ${
        isSpeaking ? 'ring-2 ring-indigo-300/70' : ''
      }`}
    >
      {/* Left Mini Waveform */}
      <div className="flex h-5 items-center gap-0.5" aria-hidden="true">
        {WAVE_BARS.map((height, idx) => (
          <span
            key={idx}
            className={`w-1 rounded-full bg-gradient-to-t from-teal-400 via-cyan-500 to-indigo-500 transition-opacity ${
              isAnimated ? 'animate-wave-bar opacity-95' : 'opacity-40'
            }`}
            style={{
              height: `${Math.round(height * 16)}px`,
              animationDelay: `${idx * 75}ms`,
            }}
          />
        ))}
      </div>

      {/* Glowing Mic Button */}
      <button
        type="button"
        onClick={onMicClick}
        aria-pressed={isListening}
        aria-label={statusText}
        className={`relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-white/90 text-white shadow-[0_0_18px_rgba(20,184,166,0.45)] transition-transform hover:scale-105 focus:outline-none focus:ring-2 focus:ring-teal-400 ${
          isListening
            ? 'bg-gradient-to-br from-emerald-400 via-teal-500 to-cyan-600'
            : isProcessing
              ? 'bg-gradient-to-br from-sky-500 to-indigo-600'
              : isSpeaking
                ? 'bg-gradient-to-br from-cyan-400 via-teal-500 to-indigo-500'
                : isError
                  ? 'bg-gradient-to-br from-rose-500 to-rose-600'
                  : 'bg-gradient-to-br from-teal-500 via-cyan-500 to-indigo-500'
        }`}
      >
        {isProcessing ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : isSpeaking ? (
          <Volume2 className="h-4 w-4" aria-hidden="true" />
        ) : isError ? (
          <MicOff className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Mic className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      {/* Right Mini Waveform */}
      <div className="hidden h-5 items-center gap-0.5 sm:flex" aria-hidden="true">
        {[...WAVE_BARS].reverse().map((height, idx) => (
          <span
            key={idx}
            className={`w-1 rounded-full bg-gradient-to-t from-cyan-400 to-indigo-500 transition-opacity ${
              isAnimated ? 'animate-wave-bar opacity-95' : 'opacity-40'
            }`}
            style={{
              height: `${Math.round(height * 16)}px`,
              animationDelay: `${idx * 75}ms`,
            }}
          />
        ))}
      </div>

      {/* Localized State Text */}
      <span className="max-w-[11rem] truncate pr-1 text-xs font-semibold text-slate-700 sm:max-w-xs">
        {statusText}
      </span>
    </div>
  );
}
