import React, { useState } from 'react';
import {
  IconLeaf,
  IconPin,
  IconBell,
  IconCamera,
  IconGallery,
  IconBug,
  IconCalc,
  IconQr,
  IconMap,
  IconTrend,
  IconSeed,
  IconDoc,
  IconBot,
  SunCloudAnimated,
} from '../components/Icons';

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

  // Strict 2D uniform Material vector icons (zero emojis!)
  const services = [
    { id: 'disease', labelHi: 'रोग जाँच', labelEn: 'Disease', Icon: IconLeaf, action: () => onOpenScanner('disease') },
    { id: 'pest', labelHi: 'कीट', labelEn: 'Pest', Icon: IconBug, action: () => onOpenScanner('pest') },
    { id: 'fert', labelHi: 'उर्वरक', labelEn: 'Fertilizer', Icon: IconCalc, action: () => onNavigate('calculator') },
    { id: 'grain', labelHi: 'दाना हिसाब', labelEn: 'Seed Calc', Icon: IconSeed, action: () => onNavigate('grain') },
    { id: 'map', labelHi: 'लाइव मैप', labelEn: 'Live Map', Icon: IconMap, action: () => onNavigate('map', { measure: true }) },
    { id: 'token', labelHi: 'QR टोकन', labelEn: 'QR Token', Icon: IconQr, action: () => onNavigate('token') },
    { id: 'mandi', labelHi: 'मंडी भाव', labelEn: 'Mandi', Icon: IconTrend, action: () => onNavigate('bazaar', { tab: 'mandi' }) },
    { id: 'scheme', labelHi: 'योजनाएं', labelEn: 'Schemes', Icon: IconDoc, action: () => onNavigate('schemes') },
  ];

  const topMandi = (mandiItems || []).slice(0, 3);

  return (
    <div className="stack screen-in">
      {/* Crisp Flat Top App Bar */}
      <header className="app-header">
        <div className="brand-wrap">
          <div className="brand-logo">
            <IconLeaf size={24} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h1 className="greeting-title">Ram Agro</h1>
            <div className="loc-sub">
              <IconPin size={12} />
              <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {locationName}
              </span>
            </div>
          </div>
        </div>
        <div className="header-actions">
          <button onClick={() => onNavigate('agrigpt')} className="flat-btn icon-circle-btn" aria-label="Certified FAQ" title="KCC/ICAR FAQ">
            <IconBot size={19} />
          </button>
          <button onClick={onToggleLang} className="flat-btn pill-btn" aria-label="Toggle language">
            {lang === 'hi' ? 'EN' : 'हिं'}
          </button>
          <button
            onClick={() => onShowToast(lang === 'hi' ? 'आज सुबह 7–10 बजे स्प्रे के लिए अनुकूल समय है।' : 'Spray window: 7–10 AM today.')}
            className="flat-btn icon-circle-btn"
            aria-label="Notifications"
          >
            <IconBell size={19} />
            <span className="red-dot" />
          </button>
          <button
            onClick={() => onNavigate('profile')}
            className="flat-btn icon-circle-btn"
            style={{ background: '#E6F4EA', color: '#137333', fontWeight: 700, fontSize: 13 }}
            aria-label="Profile"
          >
            {(farmerName || 'R')[0].toUpperCase()}
          </button>
        </div>
      </header>

      {/* Flat 2D Solid Weather Bar */}
      <div className="weather-hero" onClick={() => onNavigate('weather')} style={{ cursor: 'pointer' }}>
        <div className="row-between">
          <div className="row" style={{ gap: 10 }}>
            <SunCloudAnimated size={38} />
            <div>
              <div className="weather-temp">{weather.temp}°C</div>
              <div className="weather-cond">{weather.condition} · {locationName.split(',')[0]}</div>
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
              <div className="w-pill-lbl">{lang === 'hi' ? 'नमी' : 'Humidity'}</div>
              <div className="w-pill-val">{weather.humidity}%</div>
            </div>
            <div className="w-pill">
              <div className="w-pill-lbl">{lang === 'hi' ? 'हवा' : 'Wind'}</div>
              <div className="w-pill-val">{weather.wind} km/h</div>
            </div>
            <div className="w-pill">
              <div className="w-pill-lbl">{lang === 'hi' ? 'मिट्टी' : 'Soil'}</div>
              <div className="w-pill-val">{weather.soilMoisture != null ? `${weather.soilMoisture}%` : '—'}</div>
            </div>
            <div className="w-pill">
              <div className="w-pill-lbl">{lang === 'hi' ? 'बारिश' : 'Rain'}</div>
              <div className="w-pill-val">{weather.rainProb}%</div>
            </div>
          </div>
        ) : (
          <div className="weather-grid" style={{ gridTemplateColumns: 'repeat(6, 1fr)' }}>
            {(weather.forecast || []).slice(0, 6).map((d, i) => (
              <div key={i} className="w-pill" style={{ textAlign: 'center', borderRight: 'none', padding: '0 2px' }}>
                <div className="w-pill-lbl">{d.day}</div>
                <div className="w-pill-val">{d.max}°</div>
              </div>
            ))}
          </div>
        )}

        <div className="weather-advice-strip">
          <span>
            {weather.sprayOk
              ? lang === 'hi' ? 'छिड़काव समय: सुबह 7–10 बजे (अनुकूल)' : 'Spray window: 7–10 AM (Safe)'
              : lang === 'hi' ? 'तेज़ हवा / बारिश संभावना — छिड़काव टालें' : 'Wind/rain risk — postpone spray'}
          </span>
        </div>
      </div>

      {/* Primary Flat Crop Diagnosis Card */}
      <div className="card stack-sm">
        <div>
          <h2 style={{ fontSize: 15.5, fontWeight: 700, color: '#111827' }}>
            {lang === 'hi' ? 'फ़सल स्वास्थ्य जाँच' : 'Crop Health Check'}
          </h2>
          <p style={{ fontSize: 12.5, color: '#5F6368', marginTop: 2 }}>
            {lang === 'hi' ? 'रोग, कीट, पोषण कमी व खरपतवार मार्गदर्शन' : 'Disease, pest, nutrient & weed guide'}
          </p>
        </div>
        <button onClick={() => onOpenScanner('disease')} className="flat-btn btn-primary">
          <IconCamera size={18} />
          {lang === 'hi' ? 'कैमरा से पत्ती स्कैन करें' : 'Scan Leaf with Camera'}
        </button>
        <button onClick={onUploadPhoto} className="flat-btn btn-outline">
          <IconGallery size={18} />
          {lang === 'hi' ? 'गैलरी से फोटो अपलोड करें' : 'Upload Photo from Gallery'}
        </button>
      </div>

      {/* Uniform 2D Flat Services Grid (exact ramagro_2d_home style!) */}
      <div>
        <div className="section-head">
          <h3 className="section-title">{lang === 'hi' ? 'सेवाएं' : 'Services'}</h3>
          <button className="section-link" onClick={() => onNavigate('articles')}>
            {lang === 'hi' ? 'लेख व समाचार ›' : 'See all ›'}
          </button>
        </div>
        <div className="services-grid">
          {services.map(({ id, labelHi, labelEn, Icon, action }) => (
            <button key={id} onClick={action} className="flat-btn service-card">
              <div className="service-icon-well"><Icon size={21} /></div>
              <span className="service-card-lbl">{lang === 'hi' ? labelHi : labelEn}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Clean Groww-style Mandi Watchlist (NO nested card boxes!) */}
      <div style={{ borderTop: '1px solid #EAECEF', paddingTop: 14 }}>
        <div className="section-head" style={{ marginBottom: 4 }}>
          <h3 className="section-title">{lang === 'hi' ? 'मंडी भाव' : 'Mandi Rates'}</h3>
          <button className="section-link" onClick={() => onNavigate('bazaar', { tab: 'mandi' })}>
            {lang === 'hi' ? 'सभी भाव ›' : 'View all ›'}
          </button>
        </div>
        <div className="mandi-list">
          {topMandi.map((m) => {
            const cls = m.change > 0 ? 'up' : m.change < 0 ? 'down' : 'flat';
            const sign = m.change > 0 ? '+' : m.change < 0 ? '-' : '';
            return (
              <button
                key={m.id}
                onClick={() => onNavigate('bazaar', { tab: 'mandi' })}
                className="mandi-row flat-btn"
                style={{ width: '100%', textAlign: 'left' }}
              >
                <div>
                  <div className="mandi-name">{m.commodity}</div>
                  <div className="mandi-meta">{m.market} · {m.date}</div>
                </div>
                <div className="mandi-price-wrap">
                  <span className="mandi-price">₹{Number(m.price).toLocaleString('en-IN')}</span>
                  <span className={`mandi-change ${cls}`}>{sign}{Math.abs(m.change || 0).toFixed(2)}%</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
