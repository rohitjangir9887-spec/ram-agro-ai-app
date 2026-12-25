import React from 'react';

const base = (size = 22) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const WheatIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M12 21V6" />
    <path d="M12 10c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4Z" />
    <path d="M12 10c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4Z" />
    <path d="M12 15c-2.5 0-4-1.5-4-4 2.5 0 4 1.5 4 4Z" />
    <path d="M12 15c2.5 0 4-1.5 4-4-2.5 0-4 1.5-4 4Z" />
  </svg>
);

export const LeafDiseaseIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
    <path d="M2 21c0-3 1.85-5.36 5.08-6" />
    <circle cx="13" cy="11" r="1.4" />
    <circle cx="16.2" cy="8.5" r="0.9" />
  </svg>
);

export const WeedIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M12 21V9" />
    <path d="M12 15c-3 0-5-2.5-6-6 3.5 0 5.5 2.5 6 6Z" />
    <path d="M12 15c3 0 5-2.5 6-6-3.5 0-5.5 2.5-6 6Z" />
    <path d="M7 21h10" />
  </svg>
);

export const FertilizerBagIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <path d="M8 5h8l2 4v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V9l2-4Z" />
    <path d="M9 5V3h6v2" />
    <path d="M9 13h6" />
    <path d="M10.5 16h3" />
  </svg>
);

export const FarmBoundaryIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <polygon points="4 8 13 4 20 11 16 19 6 18 4 8" />
    <circle cx="4" cy="8" r="1.3" fill="currentColor" />
    <circle cx="13" cy="4" r="1.3" fill="currentColor" />
    <circle cx="20" cy="11" r="1.3" fill="currentColor" />
    <circle cx="16" cy="19" r="1.3" fill="currentColor" />
    <circle cx="6" cy="18" r="1.3" fill="currentColor" />
  </svg>
);

export const SprayIcon = ({ size = 22 }) => (
  <svg {...base(size)}>
    <rect x="6" y="10" width="9" height="11" rx="2" />
    <path d="M9 10V7h3v3" />
    <path d="M12 7h4" />
    <path d="M18 5h.01M20 7h.01M18 9h.01" />
  </svg>
);

export const WeatherGlyph = ({ condition = '', size = 56 }) => {
  const c = (condition || '').toLowerCase();
  const isRain = c.includes('बारिश') || c.includes('rain') || c.includes('फुहार') || c.includes('shower');
  const isClear = c.includes('साफ़') || c.includes('साफ') || c.includes('clear') || c.includes('sunny') || c.includes('धूप');
  const isCloudOnly = (c.includes('बादल') || c.includes('cloud') || c.includes('कोहरा') || c.includes('fog')) && !(c.includes('आंशिक') || c.includes('partly') || c.includes('fair'));

  if (isRain) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 56" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="rgCloud" x1="16" y1="8" x2="46" y2="38" gradientUnits="userSpaceOnUse">
            <stop stopColor="#F1F5F9" />
            <stop offset="1" stopColor="#BFD0DE" />
          </linearGradient>
        </defs>
        <path d="M18 36h28a10 10 0 0 0 1.4-19.9A13.5 13.5 0 0 0 21.5 13a8.5 8.5 0 0 0-3.5 23Z" fill="url(#rgCloud)" />
        <g stroke="#3B82F6" strokeWidth="3" strokeLinecap="round">
          <line x1="22" y1="41" x2="19" y2="49" />
          <line x1="33" y1="41" x2="30" y2="49" />
          <line x1="44" y1="41" x2="41" y2="49" />
        </g>
      </svg>
    );
  }

  if (isClear) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 56" fill="none" aria-hidden="true">
        <defs>
          <radialGradient id="sgSun" cx="35%" cy="35%" r="65%">
            <stop stopColor="#FFF08A" />
            <stop offset="0.6" stopColor="#FACC15" />
            <stop offset="1" stopColor="#F59E0B" />
          </radialGradient>
        </defs>
        <g stroke="#FBBF24" strokeWidth="3.2" strokeLinecap="round">
          <line x1="32" y1="4" x2="32" y2="9" />
          <line x1="32" y1="47" x2="32" y2="52" />
          <line x1="8" y1="28" x2="13" y2="28" />
          <line x1="51" y1="28" x2="56" y2="28" />
          <line x1="15" y1="11" x2="18.6" y2="14.6" />
          <line x1="45.4" y1="41.4" x2="49" y2="45" />
          <line x1="49" y1="11" x2="45.4" y2="14.6" />
          <line x1="18.6" y1="41.4" x2="15" y2="45" />
        </g>
        <circle cx="32" cy="28" r="14" fill="url(#sgSun)" />
      </svg>
    );
  }

  if (isCloudOnly) {
    return (
      <svg width={size} height={size} viewBox="0 0 64 56" fill="none" aria-hidden="true">
        <defs>
          <linearGradient id="cgOnly" x1="16" y1="12" x2="46" y2="46" gradientUnits="userSpaceOnUse">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#C8D6E2" />
          </linearGradient>
        </defs>
        <path d="M16 44h32a11 11 0 0 0 1.4-21.9A14.5 14.5 0 0 0 21.8 18 9.5 9.5 0 0 0 16 44Z" fill="url(#cgOnly)" />
      </svg>
    );
  }

  // Default / Partly Cloudy (soft 3D sun behind fluffy white cloud)
  return (
    <svg width={size} height={size} viewBox="0 0 68 56" fill="none" aria-hidden="true">
      <defs>
        <radialGradient id="pcSun" cx="35%" cy="35%" r="65%">
          <stop stopColor="#FFF08A" />
          <stop offset="0.55" stopColor="#FACC15" />
          <stop offset="1" stopColor="#F59E0B" />
        </radialGradient>
        <linearGradient id="pcCloud" x1="20" y1="22" x2="50" y2="52" gradientUnits="userSpaceOnUse">
          <stop stopColor="#FFFFFF" />
          <stop offset="0.65" stopColor="#EBF2F7" />
          <stop offset="1" stopColor="#C8D8E6" />
        </linearGradient>
      </defs>
      <g stroke="#FBBF24" strokeWidth="2.8" strokeLinecap="round">
        <line x1="27" y1="3" x2="27" y2="7" />
        <line x1="11" y1="10" x2="14" y2="13" />
        <line x1="43" y1="10" x2="40" y2="13" />
        <line x1="5" y1="24" x2="9" y2="24" />
        <line x1="49" y1="24" x2="45" y2="24" />
        <line x1="11" y1="38" x2="14" y2="35" />
      </g>
      <circle cx="27" cy="24" r="12.5" fill="url(#pcSun)" />
      <path
        d="M21 50h30a10 10 0 0 0 1.2-19.9A13.5 13.5 0 0 0 26.5 27a8.8 8.8 0 0 0-5.5 23Z"
        fill="url(#pcCloud)"
        filter="drop-shadow(0px 3px 4px rgba(15, 23, 42, 0.10))"
      />
    </svg>
  );
};

// Clean natural 2D landscape strip for bottom of weather card (non-busy)
export const WeatherHorizonArt = () => (
  <svg viewBox="0 0 400 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 22, opacity: 0.2, pointerEvents: 'none' }}>
    <path d="M0 28 L0 16 Q70 2 160 15 T320 12 Q365 8 400 18 L400 28 Z" fill="#00875A" />
    <path d="M0 28 L0 21 Q110 11 220 20 T400 17 L400 28 Z" fill="#124D34" />
  </svg>
);

// Clean 2D flat leaf photo fallback for Scanner split card
export const NaturalLeafSvg = () => (
  <svg viewBox="0 0 160 180" style={{ width: '100%', height: '100%', display: 'block' }} preserveAspectRatio="xMidYMid slice">
    <rect width="160" height="180" fill="#DCE9C8" />
    <ellipse cx="32" cy="40" rx="46" ry="32" fill="#CBE0B0" />
    <ellipse cx="136" cy="148" rx="54" ry="38" fill="#C4DBA8" />
    <g transform="translate(80 92) rotate(-18)">
      <path d="M0 -68 C46 -48 56 -6 36 48 C18 72 0 78 0 78 C0 78 -18 72 -36 48 C-56 -6 -46 -48 0 -68 Z" fill="#2A7A49" />
      <path d="M0 -62 L0 76" stroke="#B6DFC1" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M0 -30 Q18 -20 30 -12" stroke="#B6DFC1" strokeWidth="1.5" fill="none" />
      <path d="M0 -6 Q-20 4 -32 16" stroke="#B6DFC1" strokeWidth="1.5" fill="none" />
      <path d="M0 18 Q18 28 28 40" stroke="#B6DFC1" strokeWidth="1.5" fill="none" />
      <circle cx="14" cy="-12" r="5" fill="#9A5B13" opacity="0.88" />
      <circle cx="-12" cy="14" r="4" fill="#9A5B13" opacity="0.82" />
      <circle cx="8" cy="34" r="3" fill="#B5751C" opacity="0.8" />
    </g>
  </svg>
);

// Refined 2D Ram AI Bot emblem (leaf sprout antenna + friendly minimalist face)
export const RamAiBotIcon = ({ size = 24 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none" aria-hidden="true">
    {/* Sprout leaf antenna */}
    <path d="M18 11V7" stroke="#D5FA8C" strokeWidth="2.1" strokeLinecap="round" />
    <path d="M18 8C15 5 11.5 4.5 9.5 6C11 9 14.5 9.5 18 8Z" fill="#9EE344" />
    <path d="M18 8C21 5 24.5 4.5 26.5 6C25 9 21.5 9.5 18 8Z" fill="#C7F57A" />
    {/* Minimalist rounded head */}
    <rect x="6" y="11" width="24" height="19" rx="7" fill="rgba(255,255,255,0.16)" stroke="#D7FA95" strokeWidth="1.9" />
    {/* Side ears */}
    <rect x="3" y="17.5" width="3" height="6" rx="1.5" fill="#C7F57A" />
    <rect x="30" y="17.5" width="3" height="6" rx="1.5" fill="#C7F57A" />
    {/* Friendly eyes & smile */}
    <circle cx="13.5" cy="19.5" r="2" fill="#FFFFFF" />
    <circle cx="22.5" cy="19.5" r="2" fill="#FFFFFF" />
    <path d="M14 24.2C15.2 25.6 16.5 26.1 18 26.1C19.5 26.1 20.8 25.6 22 24.2" stroke="#D7FA95" strokeWidth="1.9" strokeLinecap="round" />
  </svg>
);

