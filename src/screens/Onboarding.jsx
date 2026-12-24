import React, { useState } from 'react';
import {
  Leaf,
  Sprout,
  Bell,
  MapPin,
  ChevronLeft,
  ArrowRight,
  Globe,
  UserCheck,
} from 'lucide-react';
import { PrimaryButton, StatusBadge } from '../components/ui/UiKit';

const STEPS = [
  {
    key: 'lang',
    Icon: Globe,
    bg: 'var(--sage-card)',
    titleHi: 'अपनी भाषा चुनें',
    titleEn: 'Choose Your Language',
    descHi: 'आप बाद में सेटिंग्स से कभी भी भाषा बदल सकते हैं।',
    descEn: 'You can change language anytime in Settings.',
  },
  {
    key: 'detect',
    Icon: Leaf,
    bg: 'var(--mint-card)',
    titleHi: 'फ़सल समस्या की जाँच',
    titleEn: 'Check Crop Problems',
    descHi: 'सही फ़सल चुनकर पत्ती की फ़ोटो लें और रोग, कीट, पोषण कमी व खरपतवार की जानकारी पाएं।',
    descEn: 'Verify your crop, snap a leaf photo, and review ICAR-aligned symptom guidance.',
  },
  {
    key: 'natural',
    Icon: Sprout,
    bg: 'var(--sky-card)',
    titleHi: 'प्राकृतिक खेती व रिपोर्ट्स',
    titleEn: 'Natural Farming & Reports',
    descHi: '18 देसी उत्पाद, ऑफ़लाइन KCC/ICAR सलाह और सभी जाँच रिपोर्ट एक जगह सुरक्षित रखें।',
    descEn: '18 natural formulations, offline KCC/ICAR guidance, and saved scan reports.',
  },
  {
    key: 'notif',
    Icon: Bell,
    bg: 'var(--peach)',
    titleHi: 'मौसम व खेती सूचनाएँ',
    titleEn: 'Weather & Reminders',
    descHi: 'बारिश चेतावनी, स्प्रे समय और खेत के ज़रूरी रिमाइंडर पाने के लिए अनुमति दें।',
    descEn: 'Allow notifications for weather alerts and farm reminders.',
  },
  {
    key: 'loc',
    Icon: MapPin,
    bg: 'var(--sky-card)',
    titleHi: 'स्थानीय मौसम व मंडी',
    titleEn: 'Local Weather & Mandi',
    descHi: 'आपके गाँव का मौसम, नज़दीकी मंडी और खेत नापने के लिए लोकेशन उपयोग की जाती है।',
    descEn: 'Used for local forecasts, nearby mandis, and GPS field boundaries.',
  },
  {
    key: 'profile',
    Icon: UserCheck,
    bg: 'var(--pistachio-card)',
    titleHi: 'आपका संक्षिप्त परिचय',
    titleEn: 'Quick Profile Setup',
    descHi: 'यह जानकारी केवल आपके फ़ोन में ऑफ़लाइन सुरक्षित रहती है।',
    descEn: 'Stored safely offline on your device.',
  },
];

export default function Onboarding({ lang, onSetLang, farmerName, onSaveName, onComplete, onRequestLocation }) {
  const [step, setStep] = useState(0);
  const [nameDraft, setNameDraft] = useState(farmerName || '');
  const s = STEPS[step];
  const Icon = s.Icon;

  const next = () => {
    if (s.key === 'notif' && typeof Notification !== 'undefined' && Notification.requestPermission) {
      Notification.requestPermission().catch(() => {});
    }
    if (s.key === 'loc') {
      onRequestLocation?.();
    }
    if (s.key === 'profile') {
      if (nameDraft.trim()) onSaveName(nameDraft.trim());
      onComplete();
      return;
    }
    setStep((x) => Math.min(STEPS.length - 1, x + 1));
  };

  return (
    <div className="ra-onboard screen-in">
      <div className="row-between">
        <div className="row" style={{ gap: 8 }}>
          {step > 0 ? (
            <button onClick={() => setStep((x) => x - 1)} className="btn-reset ra-icon-btn" aria-label="Back">
              <ChevronLeft size={22} />
            </button>
          ) : (
            <div className="ra-logo-mark"><Leaf size={18} /></div>
          )}
          <span style={{ fontWeight: 700, fontSize: 16 }}>Ram Agro AI</span>
        </div>
        <StatusBadge tone="success">{lang === 'en' ? '₹0 Offline-First' : '₹0 ऑफ़लाइन-प्रथम'}</StatusBadge>
      </div>

      <div style={{ textAlign: 'center', padding: '16px 0' }} className="stack">
        <div
          style={{
            width: 148,
            height: 148,
            borderRadius: 36,
            background: s.bg,
            color: 'var(--primary)',
            margin: '0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: '1px solid var(--border)',
          }}
        >
          <Icon size={64} strokeWidth={1.5} />
        </div>

        <div className="stack-xs">
          <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text)', lineHeight: 1.35 }}>
            {lang === 'en' ? s.titleEn : s.titleHi}
          </h1>
          <p className="ra-card-sub" style={{ maxWidth: 320, margin: '0 auto', fontSize: 14 }}>
            {lang === 'en' ? s.descEn : s.descHi}
          </p>
        </div>

        {s.key === 'lang' && (
          <div className="grid-2" style={{ maxWidth: 300, margin: '0 auto', width: '100%' }}>
            <button
              onClick={() => onSetLang('hi')}
              className={`btn-reset ra-card ${lang === 'hi' ? 'sage' : ''}`}
              style={{ textAlign: 'center', border: lang === 'hi' ? '1.5px solid var(--primary)' : '1px solid var(--border)' }}
            >
              <div className="ra-card-title">हिंदी</div>
              <div className="ra-meta">प्राथमिक भाषा</div>
            </button>
            <button
              onClick={() => onSetLang('en')}
              className={`btn-reset ra-card ${lang === 'en' ? 'sage' : ''}`}
              style={{ textAlign: 'center', border: lang === 'en' ? '1.5px solid var(--primary)' : '1px solid var(--border)' }}
            >
              <div className="ra-card-title">English</div>
              <div className="ra-meta">Standard</div>
            </button>
          </div>
        )}

        {s.key === 'profile' && (
          <div style={{ maxWidth: 320, margin: '0 auto', width: '100%', textAlign: 'left' }}>
            <label className="ra-label">{lang === 'en' ? 'Your Name (Optional)' : 'आपका नाम (वैकल्पिक)'}</label>
            <input
              className="ra-input"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder={lang === 'en' ? 'e.g. Rohit' : 'जैसे रोहित'}
            />
          </div>
        )}

        <div className="ra-onboard-dots">
          {STEPS.map((st, idx) => <span key={st.key} className={idx === step ? 'active' : ''} />)}
        </div>
      </div>

      <div className="row-between" style={{ gap: 12 }}>
        <button
          onClick={onComplete}
          className="btn-reset"
          style={{ color: 'var(--text-2)', fontWeight: 600, fontSize: 14, padding: '12px 14px', minHeight: 46 }}
        >
          {lang === 'en' ? 'Skip' : 'छोड़ें'}
        </button>
        <PrimaryButton onClick={next} style={{ width: 'auto', minWidth: 168, padding: '0 22px' }}>
          <span>
            {s.key === 'profile'
              ? lang === 'en' ? 'Open App' : 'ऐप शुरू करें'
              : s.key === 'notif' || s.key === 'loc'
              ? lang === 'en' ? 'Allow & Continue' : 'अनुमति दें'
              : lang === 'en' ? 'Continue' : 'आगे बढ़ें'}
          </span>
          <ArrowRight size={17} />
        </PrimaryButton>
      </div>
    </div>
  );
}
