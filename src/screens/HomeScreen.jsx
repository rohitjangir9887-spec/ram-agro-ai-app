import React, { useState } from 'react';
import {
  IconLeaf,
  IconPin,
  IconBell,
  IconCamera,
  IconGallery,
  IconShield,
  IconAlertShield,
  IconBug,
  IconDrop,
  IconGrass,
  SunCloudAnimated,
} from '../components/Icons';

function getGreeting(lang) {
  const h = new Date().getHours();
  if (lang === 'en') return h < 12 ? 'Good Morning' : h < 17 ? 'Good Afternoon' : 'Good Evening';
  return h < 12 ? 'शुभ प्रभात' : h < 17 ? 'शुभ दोपहर' : 'शुभ संध्या';
}

export default function HomeScreen({
  lang,
  onToggleLang,
  farmerName,
  locationName,
  weather,
  mandiItems,
  onNavigate,
  onOpenScanner,
  onUploadPhoto,
  onShowToast,
}) {
  const [wTab, setWTab] = useState('today');

  const services = [
    { id: 'field', labelHi: 'मेरा खेत / QR', labelEn: 'My Field', icon: '🏡', bg: '#FFF7ED', action: () => onNavigate('map', { measure: true }) },
    { id: 'soil', labelHi: 'दाना / मिट्टी', labelEn: 'Grain & Soil', icon: '🌾', bg: '#FDF2F8', action: () => onNavigate('grain') },
    { id: 'fert', labelHi: 'उर्वरक कैल.', labelEn: 'Fertilizer', icon: '🧮', bg: '#ECFEFF', action: () => onNavigate('calculator') },
    { id: 'token', labelHi: 'खाद टोकन', labelEn: 'QR Token', icon: '🎫', bg: '#ECFDF3', action: () => onNavigate('token') },
    { id: 'disease', labelHi: 'फ़सल रोग', labelEn: 'Crop Disease', icon: '🔬', bg: '#E0F2FE', action: () => onOpenScanner('disease') },
    { id: 'mandi', labelHi: 'मंडी भाव', labelEn: 'Mandi Rates', icon: '📈', bg: '#F3E8FF', action: () => onNavigate('mandi') },
    { id: 'dealer', labelHi: 'नज़दीकी डीलर', labelEn: 'Dealers', icon: '🏪', bg: '#FEF9C3', action: () => onNavigate('dealers') },
    { id: 'scheme', labelHi: 'सरकारी योजनाएं', labelEn: 'Schemes', icon: '🏛️', bg: '#FFF1F2', action: () => onNavigate('schemes') },
  ];

  const topMandi = (mandiItems || []).slice(0, 3);

  return (
    <div className="stack screen-in">
      {/* Top Personalized Greeting Bar */}
      <header className="app-header">
        <div className="brand-wrap">
          <div className="brand-logo">
            <IconLeaf size={23} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="greeting-title">
              {getGreeting(lang)}, {farmerName}
            </h1>
            <div className="loc-sub">
              <span style={{ color: '#16A34A', display: 'inline-flex' }}><IconPin size={12} /></span>
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {locationName}
              </span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={onToggleLang} className="spring-btn pill-btn" aria-label="Toggle language">
            {lang === 'hi' ? 'EN' : 'हिं'}
          </button>
          <button
            onClick={() => onShowToast(lang === 'hi' ? 'आज सुबह 7–10 बजे स्प्रे के लिए अच्छा समय है।' : 'Good spray window today 7–10 AM.')}
            className="spring-btn icon-circle-btn"
            aria-label="Notifications"
          >
            <IconBell size={19} />
            <span className="red-dot" />
          </button>
          <button
            onClick={() => onNavigate('profile')}
            className="spring-btn icon-circle-btn"
            style={{ background: 'linear-gradient(135deg,#FDE68A,#F59E0B)', color: '#fff', fontWeight: 800, fontSize: 13 }}
            aria-label="Profile"
          >
            {(farmerName || 'R')[0].toUpperCase()}
          </button>
        </div>
      </header>

      {/* 1. Daylight Sky Weather Hero Card */}
      <div className="weather-hero" onClick={() => onNavigate('weather')} style={{ cursor: 'pointer' }}>
        <svg className="cloud-bg cloud-a" style={{ top: -4, right: 34 }} width="92" height="44" viewBox="0 0 86 40" fill="#fff">
          <path d="M22 36h44a14 14 0 0 0 2-27.8A18 18 0 0 0 34 10a13 13 0 0 0-12 26Z" />
        </svg>
        <div className="row-between" style={{ position: 'relative', zIndex: 2, alignItems: 'flex-start' }}>
          <div className="row" style={{ gap: 10 }}>
            <SunCloudAnimated size={54} />
            <div>
              <div className="weather-temp">{weather.temp}°</div>
              <div className="weather-cond">
                {weather.condition} · {lang === 'hi' ? `महसूस ${weather.feelsLike}°` : `Feels ${weather.feelsLike}°`}
              </div>
            </div>
          </div>
          <div className="seg-glass" onClick={(e) => e.stopPropagation()}>
            <button className={wTab === 'today' ? 'active' : ''} onClick={() => setWTab('today')}>
              {lang === 'hi' ? 'आज' : 'Today'}
            </button>
            <button className={wTab === '6day' ? 'active' : ''} onClick={() => setWTab('6day')}>
              {lang === 'hi' ? '6 दिन' : '6-Day'}
            </button>
          </div>
        </div>

        {wTab === 'today' ? (
          <div className="weather-grid">
            <div className="w-pill">
              <div style={{ fontSize: 13 }}>💧</div>
              <div className="w-pill-val">{weather.humidity}%</div>
              <div className="w-pill-lbl">{lang === 'hi' ? 'नमी' : 'Humidity'}</div>
            </div>
            <div className="w-pill">
              <div style={{ fontSize: 13 }}>🌬️</div>
              <div className="w-pill-val">{weather.wind} km/h</div>
              <div className="w-pill-lbl">{lang === 'hi' ? 'हवा' : 'Wind'}</div>
            </div>
            <div className="w-pill">
              <div style={{ fontSize: 13 }}>🌱</div>
              <div className="w-pill-val">{weather.soilMoisture != null ? `${weather.soilMoisture}%` : '—'}</div>
              <div className="w-pill-lbl">{lang === 'hi' ? 'मिट्टी' : 'Soil'}</div>
            </div>
            <div className="w-pill">
              <div style={{ fontSize: 13 }}>🌧️</div>
              <div className="w-pill-val">{weather.rainProb}%</div>
              <div className="w-pill-lbl">{lang === 'hi' ? 'बारिश' : 'Rain'}</div>
            </div>
          </div>
        ) : (
          <div className="weather-grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)', gap: 4 }}>
            {(weather.forecast || []).slice(0, 6).map((d, i) => (
              <div key={i} className="w-pill" style={{ padding: '7px 2px' }}>
                <div className="w-pill-lbl" style={{ fontWeight: 800 }}>{d.day}</div>
                <div style={{ fontSize: 15, margin: '2px 0' }}>{d.icon}</div>
                <div style={{ fontSize: 11, fontWeight: 800 }}>{d.max}°</div>
              </div>
            ))}
          </div>
        )}

        <div className="weather-advice-strip">
          <span className="weather-advice-badge"><IconShield size={13} /></span>
          <span style={{ flex: 1 }}>
            {weather.sprayOk
              ? lang === 'hi'
                ? 'सुबह 7–10 बजे स्प्रे के लिए अच्छा समय · AI सारांश पढ़ें'
                : 'Good spray window 7–10 AM · Tap for AI summary'
              : lang === 'hi'
              ? 'तेज़ हवा या बारिश संभावना — अभी स्प्रे टालें'
              : 'Wind or rain risk — postpone spraying'}
          </span>
          <span style={{ color: '#16A34A', fontWeight: 900 }}>›</span>
        </div>
      </div>

      {/* 2. Primary Crop Scanner & Photo Upload Card */}
      <div className="card stack-sm">
        <div className="row" style={{ gap: 12 }}>
          <div
            className="squircle icon-float"
            style={{ width: 48, height: 48, background: 'linear-gradient(135deg, #22C55E, #15803D)' }}
          >
            <IconCamera size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>
              {lang === 'hi' ? 'फ़सल की जाँच करें' : 'Check Your Crop'}
            </h2>
            <p style={{ fontSize: 12, color: '#64748B', fontWeight: 500, marginTop: 1 }}>
              {lang === 'hi' ? 'रोग, कीट, खाद कमी व खरपतवार तुरंत पहचानें' : 'Detect disease, pests, nutrients & weeds'}
            </p>
          </div>
        </div>
        <button onClick={() => onOpenScanner('disease')} className="spring-btn btn-primary">
          <IconCamera size={20} />
          {lang === 'hi' ? 'कैमरा से पौधा स्कैन करें' : 'Scan Plant with Camera'}
        </button>
        <button onClick={onUploadPhoto} className="spring-btn btn-soft">
          <IconGallery size={19} />
          {lang === 'hi' ? 'गैलरी से फोटो अपलोड करें' : 'Upload Photo from Gallery'}
        </button>
      </div>

      {/* 3. Plump Rounded Colorful Problem Quick Tiles */}
      <div className="quick-4">
        <button onClick={() => onOpenScanner('disease')} className="spring-tile quick-tile" style={{ background: '#FFF1F0' }}>
          <div className="squircle" style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#FB7185,#E11D48)' }}>
            <IconAlertShield size={21} />
          </div>
          <span className="quick-tile-lbl" style={{ color: '#9F1239' }}>{lang === 'hi' ? 'रोग' : 'Disease'}</span>
        </button>
        <button onClick={() => onOpenScanner('pest')} className="spring-tile quick-tile" style={{ background: '#FFFBEB' }}>
          <div className="squircle" style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#FBBF24,#D97706)' }}>
            <IconBug size={21} />
          </div>
          <span className="quick-tile-lbl" style={{ color: '#92400E' }}>{lang === 'hi' ? 'कीट' : 'Pests'}</span>
        </button>
        <button onClick={() => onOpenScanner('nutrient')} className="spring-tile quick-tile" style={{ background: '#ECFEFF' }}>
          <div className="squircle" style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#22D3EE,#0284C7)' }}>
            <IconDrop size={21} />
          </div>
          <span className="quick-tile-lbl" style={{ color: '#075985' }}>{lang === 'hi' ? 'पोषण' : 'Nutrient'}</span>
        </button>
        <button onClick={() => onOpenScanner('weed')} className="spring-tile quick-tile" style={{ background: '#F0FDF4' }}>
          <div className="squircle" style={{ width: 42, height: 42, background: 'linear-gradient(135deg,#84CC16,#16A34A)' }}>
            <IconGrass size={21} />
          </div>
          <span className="quick-tile-lbl" style={{ color: '#166534' }}>{lang === 'hi' ? 'खरपतवार' : 'Weeds'}</span>
        </button>
      </div>

      {/* 4. Live Field Map Preview Card */}
      <div className="card spring-tile" onClick={() => onNavigate('map')} style={{ padding: 13, cursor: 'pointer', textAlign: 'left' }}>
        <div className="row-between" style={{ marginBottom: 9 }}>
          <div className="row" style={{ gap: 8 }}>
            <span style={{ fontSize: 18 }}>🗺️</span>
            <span style={{ fontSize: 15, fontWeight: 800, color: '#0F172A' }}>
              {lang === 'hi' ? 'लाइव खेत मैप' : 'Live Field Map'}
            </span>
            <span className="badge moderate">{lang === 'hi' ? '3 अलर्ट' : '3 Alerts'}</span>
          </div>
          <span style={{ width: 28, height: 28, borderRadius: 99, background: '#16924A', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 900 }}>
            ›
          </span>
        </div>
        <div style={{ position: 'relative', height: 106, borderRadius: 17, overflow: 'hidden', background: '#EEF6E8' }}>
          <svg viewBox="0 0 380 110" style={{ width: '100%', height: '100%', display: 'block' }}>
            <rect width="380" height="110" fill="#EEF6E8" />
            <rect x="16" y="10" width="70" height="40" rx="8" fill="#D5ECCB" />
            <rect x="102" y="12" width="82" height="42" rx="8" fill="#CBE7BE" />
            <rect x="208" y="8" width="96" height="44" rx="8" fill="#DCF0D2" />
            <rect x="34" y="64" width="114" height="36" rx="8" fill="#C4E4B4" />
            <rect x="168" y="62" width="110" height="38" rx="8" fill="#D8EFCF" />
            <rect x="294" y="56" width="72" height="44" rx="8" fill="#CCE7BF" />
            <path d="M0 58 Q130 50 220 60 T380 48" stroke="#fff" strokeWidth="6" fill="none" />
            <path d="M188 0 Q198 48 184 110" stroke="#7DD3FC" strokeWidth="5" fill="none" />
          </svg>
          <div style={{ position: 'absolute', top: 20, right: 78 }} className="alert-marker-wrap">
            <span className="alert-marker-ring" />
            <span className="alert-marker-core">!</span>
          </div>
          <div style={{ position: 'absolute', bottom: 12, left: 16, background: 'rgba(255,255,255,0.96)', padding: '5px 10px', borderRadius: 99, fontSize: 11, fontWeight: 800, color: '#14532D', boxShadow: '0 3px 10px rgba(0,0,0,0.08)' }}>
            ● {lang === 'hi' ? 'रोग अलर्ट · बारिश रडार · खेत माप' : 'Alerts · Rain Radar · Measure'}
          </div>
        </div>
      </div>

      {/* 5. Main Services 4×2 Grid (matching Screenshot 10) */}
      <div>
        <div className="section-head">
          <h3 className="section-title">{lang === 'hi' ? 'मुख्य सेवाएं' : 'Main Services'}</h3>
          <button className="section-link" onClick={() => onNavigate('articles')}>
            {lang === 'hi' ? 'लेख व समाचार ›' : 'News ›'}
          </button>
        </div>
        <div className="services-grid">
          {services.map((s) => (
            <button key={s.id} onClick={s.action} className="spring-tile service-card" style={{ background: s.bg }}>
              <span style={{ fontSize: 25, lineHeight: 1 }}>{s.icon}</span>
              <span className="service-card-lbl">{lang === 'hi' ? s.labelHi : s.labelEn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 6. Market View / Live Mandi Card (matching Screenshot 9) */}
      <div className="mandi-card">
        <div className="mandi-banner">
          <span>📈 {lang === 'hi' ? 'मार्केट व्यू (मंडी भाव)' : 'Market View (Mandi)'}</span>
          <button onClick={() => onNavigate('mandi')} className="spring-btn" style={{ background: 'rgba(255,255,255,0.2)', color: '#fff', padding: '4px 10px', borderRadius: 99, fontSize: 11, fontWeight: 800 }}>
            {lang === 'hi' ? 'सारे भाव ›' : 'View All ›'}
          </button>
        </div>
        {topMandi.map((m) => {
          const cls = m.change > 0 ? 'up' : m.change < 0 ? 'down' : 'flat';
          const arrow = m.change > 0 ? '↑' : m.change < 0 ? '↓' : '↔';
          return (
            <div key={m.id} className="mandi-row" onClick={() => onNavigate('mandi')} style={{ cursor: 'pointer' }}>
              <div>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#0F172A' }}>{m.commodity}</div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{m.market} · {m.date}</div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div className="mandi-price">₹ {m.price} / {m.unit}</div>
                <span className={`mandi-change ${cls}`}>{arrow} {Math.abs(m.change).toFixed(2)}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
