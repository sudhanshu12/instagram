import React from "react";
import { interpolate, useCurrentFrame } from "remotion";

// ---------------------------------------------------------------------------
// Custom Handcrafted Editorial SVG Illustrations (Warm Storybook Aesthetic)
// ---------------------------------------------------------------------------

export const GratitudeBedtimeSvg: React.FC = () => {
  const frame = useCurrentFrame();
  const glow = 0.88 + Math.sin(frame / 14) * 0.12;
  const starPulse = 0.75 + Math.sin(frame / 10) * 0.25;

  return (
    <svg viewBox="0 0 640 460" width="100%" height="100%" style={{ display: "block" }}>
      <defs>
        <linearGradient id="nightSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1B2336" />
          <stop offset="100%" stopColor="#2F3B59" />
        </linearGradient>
        <radialGradient id="lampGlow" cx="0.72" cy="0.38" r="0.55">
          <stop offset="0%" stopColor="#FDE68A" stopOpacity={0.75 * glow} />
          <stop offset="55%" stopColor="#F59E0B" stopOpacity={0.22 * glow} />
          <stop offset="100%" stopColor="#1B2336" stopOpacity="0" />
        </radialGradient>
      </defs>

      <rect width="640" height="460" fill="url(#nightSky)" />
      <rect width="640" height="460" fill="url(#lampGlow)" />

      {/* Window with crescent moon & stars */}
      <rect x="46" y="42" width="170" height="190" rx="16" fill="#0F172A" stroke="#F3EFE7" strokeWidth="6" />
      <path d="M122 86 A34 34 0 1 0 156 128 A26 26 0 1 1 122 86 Z" fill="#FDE68A" />
      <circle cx="84" cy="84" r={4 * starPulse} fill="#FEF08A" />
      <circle cx="176" cy="78" r={3.5 * starPulse} fill="#FEF08A" />
      <circle cx="96" cy="170" r={3 * starPulse} fill="#FEF08A" />
      <line x1="131" y1="42" x2="131" y2="232" stroke="#F3EFE7" strokeWidth="4" />
      <line x1="46" y1="137" x2="216" y2="137" stroke="#F3EFE7" strokeWidth="4" />

      {/* Bedside table & warm glowing lamp */}
      <rect x="452" y="275" width="128" height="150" rx="12" fill="#7C4A2D" />
      <rect x="506" y="205" width="20" height="70" fill="#D97706" />
      <polygon points="468,205 564,205 544,140 488,140" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="4" />

      {/* Cozy bed & warm quilt */}
      <rect x="40" y="315" width="420" height="115" rx="22" fill="#9A3412" />
      <rect x="58" y="290" width="385" height="90" rx="26" fill="#DC2626" />
      <path d="M58 318 Q250 282 443 318 L443 380 L58 380 Z" fill="#EF4444" />

      {/* Pillow & smiling child */}
      <ellipse cx="135" cy="278" rx="68" ry="30" fill="#FFFFFF" />
      <circle cx="148" cy="252" r="42" fill="#E8A986" />
      <path d="M108 242 Q148 198 188 242 Q178 214 148 214 Q118 214 108 242 Z" fill="#1F1B18" />
      <circle cx="134" cy="250" r="4" fill="#1F1B18" />
      <circle cx="162" cy="250" r="4" fill="#1F1B18" />
      <path d="M136 266 Q148 276 160 266" fill="none" stroke="#7C2D12" strokeWidth="3.5" strokeLinecap="round" />

      {/* Warm parent sitting beside bed */}
      <circle cx="322" cy="182" r="48" fill="#E29E78" />
      <path d="M274 176 Q322 118 370 176 Q366 135 322 130 Q278 135 274 176 Z" fill="#181512" />
      <circle cx="306" cy="180" r="4.5" fill="#181512" />
      <circle cx="338" cy="180" r="4.5" fill="#181512" />
      <path d="M308 198 Q322 210 336 198" fill="none" stroke="#7C2D12" strokeWidth="4" strokeLinecap="round" />
      <path d="M258 310 Q276 230 322 230 Q368 230 388 310 Z" fill="#18181B" />

      {/* Floating warm gratitude hearts */}
      <path
        d="M235 162 C235 152, 249 152, 249 162 C249 172, 235 182, 235 182 C235 182, 221 172, 221 162 C221 152, 235 152, 235 162 Z"
        fill="#FBBF24"
        opacity={starPulse}
      />
    </svg>
  );
};

export const KindnessBenchSvg: React.FC = () => {
  const frame = useCurrentFrame();
  const heartBob = Math.sin(frame / 12) * 6;

  return (
    <svg viewBox="0 0 640 460" width="100%" height="100%" style={{ display: "block" }}>
      <defs>
        <linearGradient id="parkSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="100%" stopColor="#FDE68A" />
        </linearGradient>
      </defs>

      <rect width="640" height="460" fill="url(#parkSky)" />
      {/* Soft warm sun & park hill */}
      <circle cx="520" cy="86" r="48" fill="#F59E0B" opacity="0.85" />
      <path d="M0 320 Q320 260 640 320 L640 460 L0 460 Z" fill="#86EFAC" />

      {/* Park / School Bench */}
      <rect x="90" y="260" width="460" height="24" rx="8" fill="#92400E" />
      <rect x="90" y="302" width="460" height="22" rx="8" fill="#B45309" />
      <rect x="130" y="324" width="18" height="90" fill="#451A03" />
      <rect x="492" y="324" width="18" height="90" fill="#451A03" />

      {/* Quiet Child sitting on left */}
      <path d="M180 315 Q225 225 270 315 Z" fill="#3B82F6" />
      <circle cx="225" cy="202" r="42" fill="#E5A27D" />
      <path d="M185 194 Q225 148 265 194 Z" fill="#1F1B18" />
      <circle cx="212" cy="200" r="4" fill="#1F1B18" />
      <circle cx="238" cy="200" r="4" fill="#1F1B18" />
      <path d="M214 216 Q225 224 236 216" fill="none" stroke="#7C2D12" strokeWidth="3.5" strokeLinecap="round" />

      {/* Kind Child sitting beside & sharing warmly */}
      <path d="M345 315 Q395 220 445 315 Z" fill="#DC2626" />
      <circle cx="395" cy="198" r="44" fill="#DF9A74" />
      <path d="M353 190 Q395 140 437 190 Z" fill="#181512" />
      <circle cx="381" cy="196" r="4" fill="#181512" />
      <circle cx="409" cy="196" r="4" fill="#181512" />
      <path d="M381 213 Q395 225 409 213" fill="none" stroke="#7C2D12" strokeWidth="4" strokeLinecap="round" />

      {/* Shared book / heart connection */}
      <rect x="285" y="255" width="52" height="36" rx="6" fill="#FFFFFF" stroke="#181715" strokeWidth="3" />
      <path
        d={`M310 ${126 + heartBob} C310 ${110 + heartBob}, 332 ${110 + heartBob}, 332 ${126 + heartBob} C332 ${142 + heartBob}, 310 ${158 + heartBob}, 310 ${158 + heartBob} C310 ${158 + heartBob}, 288 ${142 + heartBob}, 288 ${126 + heartBob} C288 ${110 + heartBob}, 310 ${110 + heartBob}, 310 ${126 + heartBob} Z`}
        fill="#D81921"
      />
    </svg>
  );
};

export const BedtimeWindowSvg: React.FC = () => {
  const frame = useCurrentFrame();
  const pulse = interpolate(Math.sin(frame / 15), [-1, 1], [0.85, 1.05]);

  return (
    <svg viewBox="0 0 640 460" width="100%" height="100%" style={{ display: "block" }}>
      <defs>
        <radialGradient id="heartAura" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor="#FACC15" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#141824" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="640" height="460" fill="#141824" />
      <circle cx="320" cy="230" r={190 * pulse} fill="url(#heartAura)" />

      {/* Clock / 5-Minute Golden Window Ring */}
      <circle cx="320" cy="220" r="138" fill="none" stroke="rgba(255,255,255,0.16)" strokeWidth="14" />
      <circle
        cx="320"
        cy="220"
        r="138"
        fill="none"
        stroke="#F5B700"
        strokeWidth="14"
        strokeDasharray="280 600"
        strokeLinecap="round"
        transform="rotate(-90 320 220)"
      />

      {/* Glowing Open Heart inside the 5-minute window */}
      <path
        d="M320 182 C320 144, 378 144, 378 186 C378 232, 320 278, 320 278 C320 278, 262 232, 262 186 C262 144, 320 144, 320 182 Z"
        fill="#FACC15"
        transform={`scale(${pulse})`}
        style={{ transformOrigin: "320px 215px" }}
      />
      <circle cx="150" cy="96" r="4" fill="#FDE68A" />
      <circle cx="496" cy="112" r="5" fill="#FDE68A" />
      <circle cx="122" cy="340" r="3" fill="#FDE68A" />
      <circle cx="514" cy="330" r="4" fill="#FDE68A" />
    </svg>
  );
};
