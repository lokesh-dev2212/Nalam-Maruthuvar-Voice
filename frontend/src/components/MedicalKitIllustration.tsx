import { HeartPulse, Mic } from 'lucide-react';

export type MedicalKitStage = 'closed' | 'open' | 'return';

interface MedicalKitIllustrationProps {
  stage: MedicalKitStage;
  compact?: boolean;
}

export function MedicalKitIllustration({
  stage,
  compact = false,
}: MedicalKitIllustrationProps) {
  const isOpen = stage === 'open';

  return (
    <div
      className={`relative mx-auto flex select-none items-center justify-center ${
        compact ? 'h-64 w-72 sm:h-76 sm:w-88' : 'h-80 w-80 sm:h-[26rem] sm:w-[28rem]'
      }`}
    >
      {/* Multi-layered Mint, Cyan & Soft Lavender Radial Glow */}
      <div
        className={`pointer-events-none absolute inset-4 rounded-full bg-gradient-to-tr from-teal-300/45 via-cyan-200/50 to-indigo-200/40 blur-3xl transition-all duration-700 ${
          isOpen ? 'scale-110 opacity-100' : 'scale-95 opacity-80'
        }`}
        aria-hidden="true"
      />

      {/* Curved Orbital Light Swirl when Open */}
      <svg
        viewBox="0 0 360 280"
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 h-full w-full transition-all duration-700 ${
          isOpen ? 'scale-100 opacity-90' : 'scale-75 opacity-0'
        }`}
        fill="none"
      >
        <path
          d="M30 190 C90 240, 270 225, 330 140"
          stroke="url(#kit-swirl-grad)"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M45 140 C110 85, 250 90, 315 160"
          stroke="url(#kit-swirl-grad-2)"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <defs>
          <linearGradient id="kit-swirl-grad" x1="30" y1="190" x2="330" y2="140">
            <stop offset="0%" stopColor="#99f6e4" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="100%" stopColor="#a5f3fc" stopOpacity="0.15" />
          </linearGradient>
          <linearGradient id="kit-swirl-grad-2" x1="45" y1="140" x2="315" y2="160">
            <stop offset="0%" stopColor="#c7d2fe" stopOpacity="0.1" />
            <stop offset="50%" stopColor="#ffffff" stopOpacity="0.7" />
            <stop offset="100%" stopColor="#5eead4" stopOpacity="0.1" />
          </linearGradient>
        </defs>
      </svg>

      {/* 3D Kit Stage */}
      <div className="relative flex h-72 w-80 flex-col items-center justify-end sm:h-88 sm:w-96">
        {/* Emerging 3D Medical Objects */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-x-0 bottom-24 z-20 flex items-center justify-center transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)] ${
            isOpen
              ? '-translate-y-14 scale-100 opacity-100 sm:-translate-y-20'
              : 'translate-y-10 scale-50 opacity-0'
          }`}
        >
          {/* 1. Realistic 3D Stethoscope (Left) */}
          <div
            className={`absolute -left-2 top-3 transition-all duration-700 sm:left-0 ${
              isOpen ? '-translate-x-6 -rotate-6' : 'translate-x-10 rotate-0'
            }`}
          >
            <svg
              viewBox="0 0 120 120"
              className="h-28 w-28 drop-shadow-[0_16px_22px_rgba(15,118,110,0.32)] sm:h-34 sm:w-34"
              fill="none"
            >
              <defs>
                <linearGradient id="steth-metal" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#f1f5f9" />
                  <stop offset="50%" stopColor="#94a3b8" />
                  <stop offset="100%" stopColor="#475569" />
                </linearGradient>
                <linearGradient id="steth-tube-3d" x1="15" y1="20" x2="95" y2="95">
                  <stop offset="0%" stopColor="#115e59" />
                  <stop offset="50%" stopColor="#0f766e" />
                  <stop offset="100%" stopColor="#14b8a6" />
                </linearGradient>
                <radialGradient id="steth-diaphragm" cx="40%" cy="35%" r="60%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="45%" stopColor="#5eead4" />
                  <stop offset="100%" stopColor="#0d9488" />
                </radialGradient>
              </defs>
              {/* Binaural Metal Tubes */}
              <path
                d="M28 16 C22 26, 26 36, 36 40 C46 36, 50 26, 44 16"
                stroke="url(#steth-metal)"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
              <circle cx="28" cy="14" r="3.5" fill="#0f766e" />
              <circle cx="44" cy="14" r="3.5" fill="#0f766e" />
              {/* Flexible Tubing */}
              <path
                d="M36 40 C26 62, 34 92, 62 94 C86 96, 98 76, 94 56"
                stroke="url(#steth-tube-3d)"
                strokeWidth="6.5"
                strokeLinecap="round"
              />
              {/* Metallic Chestpiece */}
              <circle cx="94" cy="54" r="14" fill="url(#steth-metal)" />
              <circle cx="94" cy="54" r="10.5" fill="url(#steth-diaphragm)" />
              <circle cx="91" cy="51" r="2.5" fill="#ffffff" fillOpacity="0.85" />
            </svg>
          </div>

          {/* 2. 3D Cylindrical Amber Medicine Bottle (Center-Left) */}
          <div
            className={`relative z-10 -translate-x-5 transition-all duration-700 ${
              isOpen ? '-translate-y-4 -rotate-3' : 'translate-y-8 rotate-0'
            }`}
          >
            <svg
              viewBox="0 0 90 120"
              className="h-24 w-20 drop-shadow-[0_18px_24px_rgba(13,148,136,0.28)] sm:h-28 sm:w-24"
              fill="none"
            >
              <defs>
                <linearGradient id="bottle-cap" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#cbd5e1" />
                  <stop offset="35%" stopColor="#ffffff" />
                  <stop offset="75%" stopColor="#e2e8f0" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </linearGradient>
                <linearGradient id="bottle-glass" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#b45309" />
                  <stop offset="30%" stopColor="#f59e0b" />
                  <stop offset="65%" stopColor="#fbbf24" />
                  <stop offset="100%" stopColor="#92400e" />
                </linearGradient>
              </defs>
              {/* Ribbed Cap */}
              <rect x="24" y="10" width="42" height="16" rx="4" fill="url(#bottle-cap)" />
              <rect x="28" y="26" width="34" height="7" fill="#d97706" />
              {/* Bottle Body */}
              <rect x="16" y="33" width="58" height="76" rx="14" fill="url(#bottle-glass)" />
              {/* Glossy Vertical Highlight */}
              <rect x="23" y="40" width="8" height="62" rx="4" fill="#ffffff" fillOpacity="0.32" />
              {/* White Medical Label */}
              <rect x="22" y="50" width="46" height="40" rx="6" fill="#ffffff" fillOpacity="0.96" />
              <rect x="41" y="58" width="8" height="24" rx="2" fill="#14b8a6" />
              <rect x="33" y="66" width="24" height="8" rx="2" fill="#14b8a6" />
            </svg>
          </div>

          {/* 3. 3D Angled Tablet Blister Pack (Center-Right) */}
          <div
            className={`relative z-10 translate-x-6 transition-all duration-700 ${
              isOpen ? 'translate-y-1 rotate-[16deg]' : 'translate-y-10 rotate-0'
            }`}
          >
            <svg
              viewBox="0 0 84 108"
              className="h-24 w-20 drop-shadow-[0_16px_24px_rgba(14,116,144,0.25)] sm:h-28 sm:w-22"
              fill="none"
            >
              <defs>
                <linearGradient id="blister-foil" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="50%" stopColor="#e0f2fe" />
                  <stop offset="100%" stopColor="#bae6fd" />
                </linearGradient>
                <radialGradient id="pill-dome" cx="35%" cy="30%" r="70%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="60%" stopColor="#e2e8f0" />
                  <stop offset="100%" stopColor="#94a3b8" />
                </radialGradient>
              </defs>
              <rect
                x="8"
                y="6"
                width="68"
                height="96"
                rx="12"
                fill="url(#blister-foil)"
                stroke="#ffffff"
                strokeWidth="2.5"
              />
              {[24, 52, 80].map((cy) => (
                <g key={cy}>
                  <circle cx="28" cy={cy} r="9" fill="url(#pill-dome)" />
                  <circle cx="56" cy={cy} r="9" fill="url(#pill-dome)" />
                </g>
              ))}
            </svg>
          </div>

          {/* 4. Glowing 3D Heartbeat Sphere (Top Center) */}
          <div
            className={`absolute -top-16 right-10 flex h-15 w-15 items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-teal-300 via-teal-500 to-emerald-500 text-white shadow-[0_0_32px_rgba(20,184,166,0.7)] transition-all duration-700 sm:right-14 sm:h-18 sm:w-18 ${
              isOpen ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <HeartPulse className="h-8 w-8 sm:h-9 sm:w-9" />
          </div>

          {/* 5. Glowing 3D Microphone Sphere (Top Right) */}
          <div
            className={`absolute -right-2 -top-11 flex h-14 w-14 items-center justify-center rounded-full border-2 border-white/95 bg-gradient-to-br from-cyan-300 via-teal-500 to-indigo-500 text-white shadow-[0_0_32px_rgba(6,182,212,0.6)] transition-all duration-700 sm:right-0 sm:h-16 sm:w-16 ${
              isOpen ? 'scale-100 opacity-100' : 'scale-50 opacity-0'
            }`}
          >
            <Mic className="h-7 w-7" />
          </div>
        </div>

        {/* 3D Transparent Glass Medical Kit SVG (Lid + Base with Reflections & Depth) */}
        <svg
          viewBox="0 0 300 185"
          className="relative z-20 h-44 w-68 drop-shadow-[0_24px_38px_rgba(13,148,136,0.3)] sm:h-52 sm:w-84"
          fill="none"
        >
          <defs>
            <linearGradient id="kit-body-glass" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.92" />
              <stop offset="45%" stopColor="#cffafe" stopOpacity="0.72" />
              <stop offset="100%" stopColor="#99f6e4" stopOpacity="0.82" />
            </linearGradient>
            <linearGradient id="kit-lid-glass" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
              <stop offset="60%" stopColor="#e0f2fe" stopOpacity="0.75" />
              <stop offset="100%" stopColor="#a5f3fc" stopOpacity="0.65" />
            </linearGradient>
            <linearGradient id="kit-teal-accent" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#2dd4bf" />
              <stop offset="100%" stopColor="#0d9488" />
            </linearGradient>
          </defs>

          {/* Soft Ground Shadow */}
          <ellipse cx="150" cy="172" rx="110" ry="10" fill="#0f766e" fillOpacity="0.16" />

          {/* Animated Glass Lid Group */}
          <g
            style={{
              transformOrigin: '150px 76px',
              transform: isOpen ? 'translateY(-38px) scaleY(0.86)' : 'translateY(0px) scaleY(1)',
              transition: 'transform 700ms cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          >
            {/* Teal Handle */}
            <path
              d="M116 32 V18 C116 12, 121 8, 127 8 H173 C179 8, 184 12, 184 18 V32"
              stroke="url(#kit-teal-accent)"
              strokeWidth="9"
              strokeLinecap="round"
            />
            {/* Glass Lid */}
            <path
              d="M38 76 V50 C38 38, 48 30, 60 30 H240 C252 30, 262 38, 262 50 V76 Z"
              fill="url(#kit-lid-glass)"
              stroke="#ffffff"
              strokeWidth="2.5"
            />
            <rect x="64" y="38" width="172" height="7" rx="3.5" fill="#ffffff" fillOpacity="0.75" />
          </g>

          {/* Glass Base Box */}
          <path
            d="M34 76 H266 V142 C266 156, 255 166, 241 166 H59 C45 166, 34 156, 34 142 Z"
            fill="url(#kit-body-glass)"
            stroke="#ffffff"
            strokeWidth="2.8"
          />
          {/* Inner Depth Rim */}
          <line x1="42" y1="82" x2="258" y2="82" stroke="#5eead4" strokeOpacity="0.55" strokeWidth="2" />
          {/* Diagonal Glass Reflection */}
          <path
            d="M52 80 L96 80 L68 162 L44 162 Z"
            fill="#ffffff"
            fillOpacity="0.42"
          />

          {/* 3D Teal Medical Cross Badge */}
          <rect
            x="122"
            y="94"
            width="56"
            height="56"
            rx="16"
            fill="url(#kit-teal-accent)"
            stroke="#ffffff"
            strokeWidth="2.5"
          />
          <rect x="145" y="106" width="10" height="32" rx="3" fill="#ffffff" />
          <rect x="134" y="117" width="32" height="10" rx="3" fill="#ffffff" />
        </svg>
      </div>
    </div>
  );
}
