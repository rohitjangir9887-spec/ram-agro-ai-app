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

export const WeatherGlyph = ({ condition = '', size = 34 }) => {
  const c = (condition || '').toLowerCase();
  const isRain = c.includes('बारिश') || c.includes('rain') || c.includes('फुहार');
  const isCloud = c.includes('बादल') || c.includes('cloud') || c.includes('कोहरा') || c.includes('fog');
  if (isRain) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <path d="M10 22h16a6 6 0 0 0 .8-11.9A8 8 0 0 0 11.4 9.5a5.5 5.5 0 0 0-1.4 12.5Z" fill="#7CA7C9" />
        <line x1="13" y1="26" x2="11.5" y2="30" stroke="#225A97" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="19" y1="26" x2="17.5" y2="30" stroke="#225A97" strokeWidth="2.2" strokeLinecap="round" />
        <line x1="25" y1="26" x2="23.5" y2="30" stroke="#225A97" strokeWidth="2.2" strokeLinecap="round" />
      </svg>
    );
  }
  if (isCloud) {
    return (
      <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
        <circle cx="24" cy="13" r="5" fill="#E6B422" />
        <path d="M9 25h17a5.5 5.5 0 0 0 .7-10.9A7.5 7.5 0 0 0 12.2 13a5 5 0 0 0-3.2 12Z" fill="#C4D3DC" />
      </svg>
    );
  }
  return (
    <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
      <circle cx="18" cy="18" r="7" fill="#D9A100" />
      <g stroke="#D9A100" strokeWidth="2.2" strokeLinecap="round">
        <line x1="18" y1="4.5" x2="18" y2="7.5" />
        <line x1="18" y1="28.5" x2="18" y2="31.5" />
        <line x1="4.5" y1="18" x2="7.5" y2="18" />
        <line x1="28.5" y1="18" x2="31.5" y2="18" />
        <line x1="8.4" y1="8.4" x2="10.6" y2="10.6" />
        <line x1="25.4" y1="25.4" x2="27.6" y2="27.6" />
        <line x1="27.6" y1="8.4" x2="25.4" y2="10.6" />
        <line x1="10.6" y1="25.4" x2="8.4" y2="27.6" />
      </g>
    </svg>
  );
};

// Clean natural 2D landscape strip for bottom of weather card (non-busy)
export const WeatherHorizonArt = () => (
  <svg viewBox="0 0 400 28" preserveAspectRatio="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, width: '100%', height: 22, opacity: 0.2, pointerEvents: 'none' }}>
    <path d="M0 28 L0 16 Q70 2 160 15 T320 12 Q365 8 400 18 L400 28 Z" fill="#176B43" />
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
