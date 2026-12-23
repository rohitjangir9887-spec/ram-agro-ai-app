import React, { useEffect, useState } from 'react';
import { IconBack, IconSpeaker, SunCloudAnimated } from '../components/Icons';
import { speakHindi, stopSpeaking } from '../services/api';
import { buildHonestWeatherSummary } from '../services/zeroCostApis';

export default function WeatherScreen({ lang, locationName, weather, onBack, onShowToast }) {
  const [speaking, setSpeaking] = useState(false);
  const [dailyAlert, setDailyAlert] = useState(() => localStorage.getItem('ram_agro_weather_alert') === '1');

  const summary = buildHonestWeatherSummary({
    location: locationName,
    temp: weather.temp,
    wind: weather.wind,
    rainProb: weather.rainProb,
    soilMoisture: weather.soilMoisture,
    source: weather.source,
    lang,
  });

  useEffect(() => () => stopSpeaking(), []);

  const toggleSpeak = () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    speakHindi(summary, lang, () => setSpeaking(false));
  };

  const toggleDailyAlert = () => {
    const next = !dailyAlert;
    setDailyAlert(next);
    localStorage.setItem('ram_agro_weather_alert', next ? '1' : '0');
    onShowToast(next ? (lang === 'hi' ? 'दैनिक मौसम सूचना चालू ✓' : 'Daily alert enabled') : (lang === 'hi' ? 'सूचना बंद की गई' : 'Alerts paused'));
  };

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'मौसम और सारांश' : 'Weather & Summary'}</h2>
        <div style={{ width: 36 }} />
      </div>

      <div className="weather-hero">
        <div className="row-between">
          <div>
            <div style={{ fontSize: 13.5, fontWeight: 700, opacity: 0.95 }}>{locationName}</div>
            <div className="weather-temp" style={{ fontSize: 44, marginTop: 4 }}>{weather.temp}°C</div>
            <div className="weather-cond">
              {weather.maxTemp}° / {weather.minTemp}° · {lang === 'hi' ? `सूर्यास्त ${weather.sunset}` : `Sunset ${weather.sunset}`}
            </div>
            <div style={{ marginTop: 6, fontSize: 11.5, fontWeight: 700 }}>
              🌧️ {weather.rainProb}% · 🌬️ {weather.wind} km/h{weather.soilMoisture != null ? ` · 🌱 ${weather.soilMoisture}%` : ''}
            </div>
            <div style={{ marginTop: 4, fontSize: 10, opacity: 0.85 }}>स्रोत: {weather.source || 'MET Norway (Free)'}</div>
          </div>
          <SunCloudAnimated size={74} />
        </div>
      </div>

      {/* Zero-error honest summary card */}
      <div className="card stack-sm" style={{ border: '1.5px solid #BFDBFE' }}>
        <div className="row-between">
          <div className="row" style={{ gap: 7 }}>
            <span style={{ fontSize: 17 }}>✨</span>
            <h3 style={{ fontSize: 15, fontWeight: 800 }}>{lang === 'hi' ? 'खेती सारांश' : 'Farming Summary'}</h3>
          </div>
          <button onClick={toggleSpeak} className="spring-btn" style={{ background: speaking ? '#16924A' : '#EFF6FF', color: speaking ? '#fff' : '#1D4ED8', padding: '6px 13px', borderRadius: 99, fontSize: 12, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 6 }}>
            {speaking ? <span className="eq-bars"><span /><span /><span /><span /></span> : <IconSpeaker size={15} />}
            {speaking ? (lang === 'hi' ? 'रोकें' : 'Stop') : (lang === 'hi' ? 'सुनें' : 'Listen')}
          </button>
        </div>
        <p style={{ fontSize: 13.5, lineHeight: 1.65, color: '#334155', whiteSpace: 'pre-wrap' }}>{summary}</p>
      </div>

      <div className="card row-between" style={{ padding: '13px 15px' }}>
        <span style={{ fontSize: 13, fontWeight: 700 }}>{lang === 'hi' ? 'इसे दैनिक सूचना के रूप में प्राप्त करें' : 'Daily alert'}</span>
        <button onClick={toggleDailyAlert} className="spring-btn" style={{ width: 48, height: 28, borderRadius: 99, background: dailyAlert ? '#16924A' : '#CBD5E1', padding: 3, display: 'flex', justifyContent: dailyAlert ? 'flex-end' : 'flex-start' }}>
          <span style={{ width: 22, height: 22, borderRadius: 99, background: '#fff', boxShadow: '0 2px 4px rgba(0,0,0,0.2)' }} />
        </button>
      </div>

      <div>
        <h3 className="section-title" style={{ marginBottom: 9 }}>{lang === 'hi' ? 'अगले 6 दिन' : 'Next 6 Days'}</h3>
        <div className="card" style={{ display: 'grid', gridTemplateColumns: 'repeat(6, 1fr)', gap: 6, textAlign: 'center', padding: '14px 8px' }}>
          {(weather.forecast || []).map((d, i) => (
            <div key={i}>
              <div style={{ fontSize: 11.5, fontWeight: 800, color: '#475569' }}>{d.day}</div>
              <div style={{ fontSize: 22, margin: '8px 0' }}>{d.icon}</div>
              <div style={{ fontSize: 12.5, fontWeight: 800 }}>{d.max}°</div>
              <div style={{ fontSize: 10.5, color: '#64748B', fontWeight: 600 }}>{d.rainProb}%</div>
            </div>
          ))}
        </div>
      </div>

      <div className="card stack-sm">
        <h3 className="section-title">{lang === 'hi' ? 'छिड़काव का समय' : 'Spray Window'}</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center' }}>
          <div style={{ background: weather.sprayOk ? '#ECFDF3' : '#FFF1F2', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: weather.sprayOk ? '#15803D' : '#BE123C' }}>6–9 AM</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569', marginTop: 3 }}>{weather.sprayOk ? (lang === 'hi' ? 'उत्तम' : 'Good') : (lang === 'hi' ? 'सावधान' : 'Caution')}</div>
          </div>
          <div style={{ background: '#FFFBEB', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#B45309' }}>12–3 PM</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569', marginTop: 3 }}>{lang === 'hi' ? 'तेज़ धूप' : 'Avoid'}</div>
          </div>
          <div style={{ background: '#ECFDF3', borderRadius: 16, padding: 10 }}>
            <div style={{ fontSize: 12, fontWeight: 800, color: '#15803D' }}>4–6 PM</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#475569', marginTop: 3 }}>{lang === 'hi' ? 'अच्छा' : 'Good'}</div>
          </div>
        </div>
      </div>

      <a href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer" className="spring-btn btn-soft" style={{ textDecoration: 'none' }}>
        ⚠️ {lang === 'hi' ? 'आधिकारिक IMD जिला चेतावनी देखें ›' : 'Official IMD District Alerts ›'}
      </a>
    </div>
  );
}
