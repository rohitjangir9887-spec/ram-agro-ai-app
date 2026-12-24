import React, { useEffect, useState } from 'react';
import {
  MapPin,
  Droplets,
  Wind,
  CloudRain,
  Sun,
  Sunrise,
  Sunset,
  ExternalLink,
  AlertTriangle,
  Search,
} from 'lucide-react';
import { AppHeader, AudioControls, StatusBadge, SectionHeader } from '../components/ui/UiKit';
import { WeatherGlyph, WheatIcon } from '../components/AgriIcons';
import { buildHonestWeatherSummary } from '../services/zeroCostApis';
import { speakHindi, stopSpeaking } from '../services/api';

export default function WeatherScreen({ lang, locationName, weather, onBack, onSearchLocation, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [speaking, setSpeaking] = useState(false);
  const [range, setRange] = useState('6day');
  const [placeQuery, setPlaceQuery] = useState('');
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

  const toggleAlert = () => {
    const next = !dailyAlert;
    setDailyAlert(next);
    localStorage.setItem('ram_agro_weather_alert', next ? '1' : '0');
    onShowToast(next ? t('दैनिक मौसम सूचना प्राथमिकता सेव हुई', 'Daily alert preference saved') : t('दैनिक मौसम सूचना बंद', 'Daily alert disabled'));
  };

  const submitSearch = () => {
    const q = placeQuery.trim();
    if (!q) return;
    onSearchLocation?.(q);
  };

  const days = range === '4day' ? (weather.forecast || []).slice(0, 4) : (weather.forecast || []);

  return (
    <div className="stack screen-in">
      <AppHeader title={t('मौसम विवरण', 'Weather Details')} onBack={onBack} />

      {/* Location search */}
      <div className="ra-search">
        <Search size={17} color="var(--text-muted)" />
        <input
          value={placeQuery}
          onChange={(e) => setPlaceQuery(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submitSearch()}
          placeholder={t('शहर या गाँव खोजें (जैसे सीकर, जयपुर)...', 'Search city or village...')}
        />
        <button onClick={submitSearch} className="btn-reset ra-section-link">{t('खोजें', 'Go')}</button>
      </div>

      {/* Main Weather Overview */}
      <section className="ra-weather-card">
        <div className="row-between" style={{ alignItems: 'flex-start' }}>
          <div>
            <div className="row" style={{ gap: 5, fontSize: 13.5, fontWeight: 700 }}>
              <MapPin size={14} color="var(--primary)" /> {locationName}
            </div>
            <div className="ra-weather-temp tabular" style={{ marginTop: 6 }}>{weather.temp}°C</div>
            <div className="ra-card-sub">
              {weather.condition} · {t(`महसूस ${weather.feelsLike}°C`, `Feels ${weather.feelsLike}°C`)}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <WeatherGlyph condition={weather.condition} size={46} />
            <div style={{ marginTop: 6 }}>
              <StatusBadge tone={weather.live ? 'success' : 'warning'}>
                {weather.live ? t('पूर्वानुमान (Live)', 'Live Forecast') : t('डेटा उपलब्ध नहीं', 'Unavailable')}
              </StatusBadge>
            </div>
          </div>
        </div>

        <div className="ra-wx-metrics">
          <div><div className="ra-wx-metric-lbl"><Droplets size={12} />{t('नमी', 'Humidity')}</div><div className="ra-wx-metric-val tabular">{weather.humidity}%</div></div>
          <div><div className="ra-wx-metric-lbl"><Wind size={12} />{t('हवा', 'Wind')}</div><div className="ra-wx-metric-val tabular">{weather.wind} km/h</div></div>
          <div><div className="ra-wx-metric-lbl"><WheatIcon size={12} />{t('मिट्टी', 'Soil*')}</div><div className="ra-wx-metric-val tabular">{weather.soilMoisture != null ? `${weather.soilMoisture}%` : t('अनुपलब्ध', 'N/A')}</div></div>
          <div><div className="ra-wx-metric-lbl"><CloudRain size={12} />{t('बारिश', 'Rain')}</div><div className="ra-wx-metric-val tabular">{weather.rainProb}%</div></div>
        </div>

        <div className="row-between" style={{ marginTop: 10, paddingTop: 10, borderTop: '1px solid rgba(24,26,23,0.08)', fontSize: 12 }}>
          <span className="row" style={{ gap: 4 }}><Sunrise size={14} /> {weather.sunrise || '—'}</span>
          <span className="row" style={{ gap: 4 }}><Sunset size={14} /> {weather.sunset || '—'}</span>
          <span className="row" style={{ gap: 4 }}><Sun size={14} /> {weather.maxTemp}° / {weather.minTemp}°</span>
        </div>
      </section>

      {/* AI Weather Summary */}
      <section className="ra-card stack-sm">
        <div className="row-between">
          <h2 className="ra-card-title">{t('खेती मौसम सारांश', 'Farming Weather Summary')}</h2>
          <AudioControls speaking={speaking} onToggle={toggleSpeak} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
        </div>
        <p style={{ fontSize: 13.5, color: 'var(--text-2)', lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>{summary}</p>
        <div className="ra-meta">
          {t('नोट: स्प्रे की अनुकूलता केवल मौसम पर आधारित है — दवा निर्णय फ़सल जाँच के बाद लें।', 'Note: Spray suitability reflects weather only; base treatment on verified crop diagnosis.')}
        </div>
      </section>

      {/* Forecast Toggle */}
      <section className="ra-card stack-sm">
        <div className="row-between">
          <h2 className="ra-card-title">{t('दैनिक पूर्वानुमान', 'Forecast')}</h2>
          <div className="ra-seg" style={{ width: 150 }}>
            <button className={range === '4day' ? 'active' : ''} onClick={() => setRange('4day')}>{t('4 दिन', '4-Day')}</button>
            <button className={range === '6day' ? 'active' : ''} onClick={() => setRange('6day')}>{t('6 दिन', '6-Day')}</button>
          </div>
        </div>
        <div>
          {days.map((d, i) => (
            <div key={i} className="ra-row-item">
              <div style={{ width: 52, fontWeight: 600 }}>{d.day}</div>
              <div className="row" style={{ gap: 6, color: 'var(--text-2)', fontSize: 12.5 }}>
                <CloudRain size={14} /> <span className="tabular">{d.rainProb}%</span>
              </div>
              <div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>
                {d.max}° <span className="ra-meta" style={{ fontWeight: 400 }}>/ {d.min}°</span>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Weather Data Transparency Legend */}
      <section className="ra-card sand stack-xs">
        <div className="ra-card-title" style={{ fontSize: 13.5 }}>{t('डेटा स्रोत व पारदर्शिता', 'Data Sources')}</div>
        <div className="ra-card-sub">
          • {t('पूर्वानुमान स्रोत', 'Forecast')}: <strong>{weather.source || 'MET Norway (api.met.no)'}</strong><br />
          • {t('*मिट्टी नमी अनुमानित है (जहाँ उपलब्ध हो); वास्तविक जाँच खेत में करें।', '*Soil moisture is estimated where available; verify in field.')}
        </div>
      </section>

      {/* Daily alert toggle */}
      <div className="ra-card row-between">
        <div>
          <div className="ra-card-title" style={{ fontSize: 14 }}>{t('दैनिक मौसम सूचना', 'Daily Weather Alert')}</div>
          <div className="ra-meta">{t('स्थानीय रिमाइंडर प्राथमिकता', 'Local reminder preference')}</div>
        </div>
        <button
          onClick={toggleAlert}
          className="btn-reset"
          style={{
            width: 48, height: 28, borderRadius: 99, padding: 3,
            background: dailyAlert ? 'var(--primary)' : 'var(--border)',
            display: 'flex', justifyContent: dailyAlert ? 'flex-end' : 'flex-start',
          }}
          aria-pressed={dailyAlert}
        >
          <span style={{ width: 22, height: 22, borderRadius: 99, background: '#fff' }} />
        </button>
      </div>

      {/* Spray Suitability Windows */}
      <section>
        <SectionHeader title={t('मौसम के अनुसार स्प्रे समय', 'Weather Spray Suitability')} />
        <div className="grid-3">
          <div className={`ra-card ${weather.sprayOk ? 'mint' : 'peach'}`} style={{ textAlign: 'center', padding: 10 }}>
            <div className="tabular" style={{ fontSize: 13, fontWeight: 700 }}>6–9 AM</div>
            <div className="ra-meta" style={{ marginTop: 2 }}>{weather.sprayOk ? t('अनुकूल', 'Suitable') : t('सावधान', 'Caution')}</div>
          </div>
          <div className="ra-card yellow-pale" style={{ textAlign: 'center', padding: 10 }}>
            <div className="tabular" style={{ fontSize: 13, fontWeight: 700 }}>12–3 PM</div>
            <div className="ra-meta" style={{ marginTop: 2 }}>{t('तेज़ धूप', 'Avoid')}</div>
          </div>
          <div className="ra-card mint" style={{ textAlign: 'center', padding: 10 }}>
            <div className="tabular" style={{ fontSize: 13, fontWeight: 700 }}>4–6 PM</div>
            <div className="ra-meta" style={{ marginTop: 2 }}>{t('उपयुक्त', 'Good')}</div>
          </div>
        </div>
      </section>

      <a href="https://mausam.imd.gov.in/" target="_blank" rel="noreferrer" className="ra-btn soft">
        <AlertTriangle size={16} />
        <span>{t('आधिकारिक IMD जिला चेतावनी', 'Official IMD District Alerts')}</span>
        <ExternalLink size={14} />
      </a>
    </div>
  );
}
