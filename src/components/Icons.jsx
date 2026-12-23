import React from 'react';

// Strictly uniform 2D flat Material/Lucide line icons (stroke 1.8, zero 3D, zero gloss)
const S = (size, sw = 1.9) => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: sw,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
});

export const IconLeaf = ({ size = 22 }) => (
  <svg {...S(size)}><path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" /><path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" /></svg>
);

export const IconCamera = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z" /><circle cx="12" cy="13" r="3" /></svg>
);

export const IconGallery = ({ size = 20 }) => (
  <svg {...S(size)}><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="9" cy="9" r="2" /><path d="m21 15-3.086-3.086a2 2 0 0 0-2.828 0L6 21" /></svg>
);

export const IconHome = ({ size = 20, filled = false }) =>
  filled ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M12 3 3 11h2.5v9h5v-5.5h3V20h5v-9H21L12 3Z" /></svg>
  ) : (
    <svg {...S(size)}><path d="m3 10 9-7 9 7v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" /><polyline points="9 22 9 12 15 12 15 22" /></svg>
  );

export const IconMap = ({ size = 20 }) => (
  <svg {...S(size)}><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21" /><line x1="9" y1="3" x2="9" y2="18" /><line x1="15" y1="6" x2="15" y2="21" /></svg>
);

export const IconShop = ({ size = 20, filled = false }) =>
  filled ? (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4H6Zm6 12a4 4 0 0 1-4-4h2a2 2 0 1 0 4 0h2a4 4 0 0 1-4 4Z" /></svg>
  ) : (
    <svg {...S(size)}><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z" /><line x1="3" y1="6" x2="21" y2="6" /><path d="M16 10a4 4 0 0 1-8 0" /></svg>
  );

export const IconCommunity = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M22 21v-2a4 4 0 0 0-3-3.87" /><path d="M16 3.13a4 4 0 0 1 0 7.75" /></svg>
);

export const IconReports = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="8" y1="13" x2="16" y2="13" /><line x1="8" y1="17" x2="13" y2="17" /></svg>
);

export const IconBell = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" /><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" /></svg>
);

export const IconPin = ({ size = 14 }) => (
  <svg {...S(size)}><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z" /><circle cx="12" cy="10" r="3" /></svg>
);

export const IconUser = ({ size = 20 }) => (
  <svg {...S(size)}><circle cx="12" cy="8" r="4" /><path d="M20 21a8 8 0 0 0-16 0" /></svg>
);

export const IconShield = ({ size = 16 }) => (
  <svg {...S(size)}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" /><path d="m9 12 2 2 4-4" /></svg>
);

export const IconBug = ({ size = 20 }) => (
  <svg {...S(size)}><rect x="8" y="6" width="8" height="14" rx="4" /><path d="m19 7-3 2M5 7l3 2M19 19l-3-2M5 19l3-2M20 13h-4M4 13h4M10 4l1 2M14 4l-1 2" /></svg>
);

export const IconCalc = ({ size = 20 }) => (
  <svg {...S(size)}><rect x="4" y="2" width="16" height="20" rx="2" /><line x1="8" y1="6" x2="16" y2="6" /><line x1="8" y1="12" x2="10" y2="12" /><line x1="14" y1="12" x2="16" y2="12" /><line x1="8" y1="16" x2="10" y2="16" /><line x1="14" y1="16" x2="16" y2="16" /></svg>
);

export const IconQr = ({ size = 20 }) => (
  <svg {...S(size)}><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3" /></svg>
);

export const IconTrend = ({ size = 20 }) => (
  <svg {...S(size)}><polyline points="22 7 13.5 15.5 8.5 10.5 2 17" /><polyline points="16 7 22 7 22 13" /></svg>
);

export const IconSeed = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M12 22V12" /><path d="M12 12C12 7 16 3 21 3c0 5-4 9-9 9Z" /><path d="M12 15C12 10 8 6 3 6c0 5 4 9 9 9Z" /></svg>
);

export const IconDoc = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><path d="M14 2v6h6M9 15l2 2 4-4" /></svg>
);

export const IconBottle = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M10 2h4M10 2v4l-3 3v11a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2V9l-3-3V2" /><line x1="7" y1="14" x2="17" y2="14" /></svg>
);

export const IconBag = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M7 6V4h10v2l2 3v11a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V9l2-3Z" /><path d="M9 14c1.5-2 4.5-2 6 0" /></svg>
);

export const IconAlertShield = ({ size = 20 }) => <IconLeaf size={size} />;
export const IconDrop = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" /></svg>
);
export const IconGrass = ({ size = 20 }) => <IconSeed size={size} />;
export const IconBot = ({ size = 18 }) => (
  <svg {...S(size)}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" /></svg>
);
export const IconBack = ({ size = 20 }) => (
  <svg {...S(size, 2.1)}><path d="m15 18-6-6 6-6" /></svg>
);
export const IconSearch = ({ size = 18 }) => (
  <svg {...S(size)}><circle cx="11" cy="11" r="8" /><line x1="21" y1="21" x2="16.65" y2="16.65" /></svg>
);
export const IconSpeaker = ({ size = 16 }) => (
  <svg {...S(size)}><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" /><path d="M15.54 8.46a5 5 0 0 1 0 7.07" /></svg>
);
export const IconMic = ({ size = 18 }) => (
  <svg {...S(size)}><path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z" /><path d="M19 10v2a7 7 0 0 1-14 0v-2" /><line x1="12" y1="19" x2="12" y2="22" /></svg>
);

export const IconScanFrame = ({ size = 20 }) => (
  <svg {...S(size)}><path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2" /><circle cx="12" cy="12" r="3" /></svg>
);

export const IconInfo = ({ size = 20 }) => (
  <svg {...S(size)}><circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" /></svg>
);

export const SunCloudAnimated = ({ size = 40 }) => (
  <svg width={size} height={size} viewBox="0 0 36 36" fill="none">
    <circle cx="18" cy="18" r="7.5" fill="#F9AB00" />
    <g stroke="#F9AB00" strokeWidth="2.4" strokeLinecap="round">
      <line x1="18" y1="3" x2="18" y2="6.2" />
      <line x1="18" y1="29.8" x2="18" y2="33" />
      <line x1="3" y1="18" x2="6.2" y2="18" />
      <line x1="29.8" y1="18" x2="33" y2="18" />
      <line x1="7.4" y1="7.4" x2="9.7" y2="9.7" />
      <line x1="26.3" y1="26.3" x2="28.6" y2="28.6" />
      <line x1="28.6" y1="7.4" x2="26.3" y2="9.7" />
      <line x1="9.7" y1="26.3" x2="7.4" y2="28.6" />
    </g>
  </svg>
);
