import React, { useState } from 'react';

const SLIDES = [
  {
    key: 'detect',
    titleHi: 'तुरंत रोग का पता लगाना',
    titleEn: 'Instant Disease Detection',
    descHi: 'सिर्फ़ एक फ़ोटो खींचें और फ़सल रोग, कीट, पोषण कमी व खरपतवार का सही इलाज जानें।',
    descEn: 'Snap a photo to identify crop diseases, pests, deficiencies, and weeds in seconds.',
    bg: '#ECFDF3',
    emoji: '🌿',
    subIcon: '📷',
    ctaHi: 'आगे देखें',
    ctaEn: 'Next',
  },
  {
    key: 'community',
    titleHi: 'सहायक कृषि समुदाय',
    titleEn: 'Helpful Farmer Community',
    descHi: 'लाखों किसान भाइयों और कृषि विशेषज्ञों से सवाल पूछें और अपना अनुभव बाँटें।',
    descEn: 'Connect with fellow farmers and agri experts to solve crop problems faster.',
    bg: '#FEF9C3',
    emoji: '👨‍🌾',
    subIcon: '💬',
    ctaHi: 'आगे देखें',
    ctaEn: 'Next',
  },
  {
    key: 'notif',
    titleHi: 'सूचनाओं की अनुमति दें',
    titleEn: 'Enable Weather & Disease Alerts',
    descHi: 'महत्वपूर्ण रोग रुझान, बारिश चेतावनी और उपयोगी खेती सुझाव समय पर पाने के लिए।',
    descEn: 'Get timely disease outbreaks, rain warnings, and spray window alerts.',
    bg: '#FFF1F2',
    emoji: '🔔',
    subIcon: '🌦️',
    ctaHi: 'अनुमति दें',
    ctaEn: 'Allow',
  },
  {
    key: 'loc',
    titleHi: 'लोकेशन एक्सेस की अनुमति दें',
    titleEn: 'Enable Location Access',
    descHi: 'आपको अपने गाँव का सटीक मौसम, मंडी भाव और नज़दीकी विक्रेता दिखाने के लिए।',
    descEn: 'Used by Ram Agro AI to provide accurate local weather, mandi rates & dealers.',
    bg: '#E0F2FE',
    emoji: '📍',
    subIcon: '🗺️',
    ctaHi: 'शुरू करें',
    ctaEn: 'Get Started',
  },
];

export default function Onboarding({ lang, onComplete, onRequestLocation }) {
  const [step, setStep] = useState(0);
  const slide = SLIDES[step];

  const handleNext = () => {
    if (slide.key === 'notif' && typeof Notification !== 'undefined' && Notification.requestPermission) {
      Notification.requestPermission().catch(() => {});
    }
    if (slide.key === 'loc') {
      onRequestLocation?.();
      onComplete();
      return;
    }
    if (step < SLIDES.length - 1) setStep(step + 1);
    else onComplete();
  };

  return (
    <div className="onboard-screen screen-in">
      <div className="row-between">
        <span style={{ fontWeight: 800, fontSize: 15, color: '#14532D' }}>Ram Agro AI</span>
        <span className="badge treated">{lang === 'hi' ? '100% मुफ़्त' : '100% Free'}</span>
      </div>

      <div style={{ padding: '20px 0' }}>
        <div
          style={{
            width: 196,
            height: 196,
            borderRadius: '42%',
            background: slide.bg,
            margin: '0 auto 28px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            position: 'relative',
            boxShadow: '0 18px 40px -18px rgba(15,23,42,0.18)',
          }}
          className="icon-float"
        >
          <span style={{ fontSize: 78 }}>{slide.emoji}</span>
          <span
            style={{
              position: 'absolute',
              right: 8,
              bottom: 12,
              width: 54,
              height: 54,
              borderRadius: 18,
              background: '#fff',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 28,
              boxShadow: '0 10px 22px rgba(15,23,42,0.12)',
            }}
          >
            {slide.subIcon}
          </span>
        </div>

        <h1 style={{ fontSize: 23, fontWeight: 800, color: '#0F172A', marginBottom: 10, lineHeight: 1.3 }}>
          {lang === 'hi' ? slide.titleHi : slide.titleEn}
        </h1>
        <p style={{ fontSize: 14, color: '#64748B', lineHeight: 1.6, maxWidth: 320, margin: '0 auto' }}>
          {lang === 'hi' ? slide.descHi : slide.descEn}
        </p>

        <div className="onboard-dots">
          {SLIDES.map((s, idx) => (
            <span key={s.key} className={idx === step ? 'active' : ''} />
          ))}
        </div>
      </div>

      <div className="row-between" style={{ gap: 12 }}>
        <button
          onClick={onComplete}
          className="spring-btn"
          style={{
            background: 'transparent',
            color: '#64748B',
            fontWeight: 800,
            fontSize: 14,
            padding: '12px 16px',
          }}
        >
          {lang === 'hi' ? 'छोड़ें' : 'Skip'}
        </button>
        <button
          onClick={handleNext}
          className="spring-btn btn-primary"
          style={{ width: 'auto', minWidth: 168, padding: '0 26px', borderRadius: 999 }}
        >
          {lang === 'hi' ? slide.ctaHi : slide.ctaEn} →
        </button>
      </div>
    </div>
  );
}
