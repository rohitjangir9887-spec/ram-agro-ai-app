import React, { useState } from 'react';
import {
  Leaf,
  Search,
  Bell,
  User,
  MapPin,
  RefreshCw,
  Camera,
  Upload,
  Bug,
  Droplets,
  Wind,
  CloudRain,
  Sun,
  Sunrise,
  Sunset,
  ChevronDown,
  Calculator,
  QrCode,
  TrendingUp,
  Landmark,
  Store,
  ChevronRight,
  Mic,
  Send,
  BookOpen,
  FileText,
  ClipboardList,
  Lightbulb,
  ExternalLink,
} from 'lucide-react';
import {
  WheatIcon,
  LeafDiseaseIcon,
  WeedIcon,
  FarmBoundaryIcon,
  WeatherGlyph,
  RamAiBotIcon,
} from '../components/AgriIcons';
import { Sprout, Map as MapIcon, Sparkles } from 'lucide-react';
import { SectionHeader, AudioControls } from '../components/ui/UiKit';
import { buildHonestWeatherSummary } from '../services/zeroCostApis';
import { speakHindi, stopSpeaking } from '../services/api';
import farmerMascot from '../assets/farmer-mascot.webp';
import scannerLeafPhoto from '../assets/scanner-leaf.webp';

export default function HomeScreen({
  lang,
  onToggleLang,
  farmerName = '',
  locationName,
  weather,
  savedFarms = [],
  mandiItems = [],
  mandiSource,
  articles = [],
  unreadCount = 0,
  onNavigate,
  onOpenScanner,
  onUploadPhoto,
  onRefreshWeather,
  onShowToast,
}) {
  const [wxTab, setWxTab] = useState('today');
  const [speaking, setSpeaking] = useState(false);
  const [wxExpanded, setWxExpanded] = useState(false);
  const [aiQuery, setAiQuery] = useState('');

  const t = (hi, en) => (lang === 'en' ? en : hi);

  const weatherClass = (() => {
    const c = (weather.condition || '').toLowerCase();
    const h = new Date().getHours();
    if (h >= 20 || h < 5) return 'night';
    if (c.includes('बारिश') || c.includes('rain')) return 'rain';
    if (c.includes('बादल') || c.includes('cloud') || c.includes('कोहरा')) return 'cloudy';
    if (weather.temp >= 28) return 'sunny';
    return 'clear';
  })();

  const totalAreaBigha = savedFarms.reduce((s, f) => s + Number(f.areaBigha || 0), 0);
  const primaryFarm = savedFarms[0];
  const daysSinceSowing = primaryFarm?.sowingDate
    ? Math.max(0, Math.floor((Date.now() - new Date(primaryFarm.sowingDate).getTime()) / 86400000))
    : null;

  const summary = buildHonestWeatherSummary({
    location: locationName,
    temp: weather.temp,
    wind: weather.wind,
    rainProb: weather.rainProb,
    soilMoisture: weather.soilMoisture,
    source: weather.source,
    lang,
  });

  const toggleAudio = (e) => {
    e.stopPropagation();
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    setSpeaking(true);
    speakHindi(summary, lang, () => setSpeaking(false));
  };

  const services = [
    { id: 'farms', hi: 'मेरा खेत', en: 'My Farms', Icon: FarmBoundaryIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', action: () => onNavigate('farms') },
    { id: 'calc', hi: 'खाद गणना', en: 'Fertilizer', Icon: Calculator, bg: 'var(--yellow-card)', fg: 'var(--warning)', action: () => onNavigate('calculator') },
    { id: 'grain', hi: 'दाना हिसाब', en: 'Seed Calc', Icon: WheatIcon, bg: 'var(--green-tint)', fg: 'var(--primary)', action: () => onNavigate('grain') },
    { id: 'weather', hi: 'मौसम', en: 'Weather', Icon: Sun, bg: 'var(--sky-card)', fg: 'var(--info)', action: () => onNavigate('weather') },
    { id: 'mandi', hi: 'मंडी भाव', en: 'Mandi', Icon: TrendingUp, bg: 'var(--green-tint)', fg: 'var(--primary)', action: () => onNavigate('bazaar', { tab: 'mandi' }) },
    { id: 'token', hi: 'खाद टोकन', en: 'QR Token', Icon: QrCode, bg: 'var(--sky-card)', fg: 'var(--info)', action: () => onNavigate('token') },
    { id: 'schemes', hi: 'योजनाएँ', en: 'Schemes', Icon: Landmark, bg: 'var(--yellow-card)', fg: 'var(--warning)', action: () => onNavigate('schemes') },
    { id: 'dealers', hi: 'डीलर', en: 'Dealers', Icon: Store, bg: 'var(--peach)', fg: 'var(--warning)', action: () => onNavigate('dealers') },
  ];

  const scanModes = [
    { id: 'disease', hi: 'फ़सल रोग', en: 'Disease', Icon: LeafDiseaseIcon },
    { id: 'plant', hi: 'पौधा पहचान', en: 'Plant ID', Icon: Sprout },
  ];

  // Calculate real sun progress along the sunrise->sunset arc when times exist (e.g. "07:12" / "17:58")
  const sunProgress = (() => {
    const parseHm = (str) => {
      const m = String(str || '').match(/(\d{1,2}):(\d{2})/);
      if (!m) return null;
      return Number(m[1]) * 60 + Number(m[2]);
    };
    const sr = parseHm(weather?.sunrise);
    const ss = parseHm(weather?.sunset);
    if (sr == null || ss == null || ss <= sr) return 0.5;
    const now = new Date();
    const cur = now.getHours() * 60 + now.getMinutes();
    return Math.min(0.95, Math.max(0.05, (cur - sr) / (ss - sr)));
  })();
  // Point on quadratic Bezier M 10 34 Q 80 -8 150 34
  const arcX = Math.round((1 - sunProgress) * (1 - sunProgress) * 10 + 2 * (1 - sunProgress) * sunProgress * 80 + sunProgress * sunProgress * 150);
  const arcY = Math.round((1 - sunProgress) * (1 - sunProgress) * 34 + 2 * (1 - sunProgress) * sunProgress * -8 + sunProgress * sunProgress * 34);

  const rainDisplay = typeof weather?.rainMm === 'number' && Number.isFinite(weather.rainMm)
    ? `${weather.rainMm} mm`
    : typeof weather?.rainProb === 'number' && Number.isFinite(weather.rainProb)
      ? `${weather.rainProb}%`
      : '—';

  const sendQuickAi = () => {
    const q = aiQuery.trim();
    setAiQuery('');
    onNavigate('agrigpt', q ? { question: q } : {});
  };

  return (
    <div className="stack screen-in" style={{ paddingBottom: 12 }}>
      {/* COMBINED OLIVE-GREEN TOP BAR + BOTANICAL LEAVES + FARMER MASCOT HERO */}
      <section className="ra-top-hero" aria-label={t('किसान स्वागत', 'Farmer greeting')}>
        {/* Rich Layered Botanical Leaf Effects */}
        <div className="ra-top-hero-leaves" aria-hidden="true">
          {/* Top-left cascading veined leaf branch */}
          <svg className="ra-leaf-sway-alt" style={{ position: 'absolute', left: -22, top: -16, width: 162, height: 122, opacity: 0.34 }} viewBox="0 0 162 122" fill="none">
            <path d="M4 6C56 10 92 38 118 82C66 80 28 54 4 6Z" fill="#9EE344" />
            <path d="M10 10C48 30 82 54 114 78" stroke="#2D4219" strokeWidth="2.2" strokeLinecap="round" opacity="0.55" />
            <path d="M36 28C48 26 58 26 68 30" stroke="#2D4219" strokeWidth="1.2" strokeLinecap="round" opacity="0.4" />
            <path d="M58 46C70 42 80 42 88 46" stroke="#2D4219" strokeWidth="1.2" strokeLinecap="round" opacity="0.38" />
            <path d="M48 8C92 2 128 18 154 48C116 56 76 44 48 8Z" fill="#78BD2A" opacity="0.88" />
            <path d="M54 12C90 18 120 32 148 46" stroke="#2D4219" strokeWidth="1.8" strokeLinecap="round" opacity="0.48" />
            <path d="M16 44C22 72 40 94 70 108C68 78 50 52 16 44Z" fill="#B6EC60" opacity="0.72" />
            <path d="M20 48C34 70 50 88 66 104" stroke="#2D4219" strokeWidth="1.4" strokeLinecap="round" opacity="0.42" />
          </svg>
          {/* Upper-center soft overhanging leaf sprig */}
          <svg className="ra-leaf-sway" style={{ position: 'absolute', left: '42%', top: -18, width: 96, height: 64, opacity: 0.24, transform: 'rotate(8deg)' }} viewBox="0 0 96 64" fill="none">
            <path d="M8 2C42 2 70 18 88 48C56 48 26 32 8 2Z" fill="#A5E24A" />
            <path d="M12 6C38 18 62 32 84 46" stroke="#2D4219" strokeWidth="1.6" strokeLinecap="round" opacity="0.5" />
            <path d="M46 4C66 2 84 10 94 24C74 28 58 20 46 4Z" fill="#74B72E" opacity="0.8" />
          </svg>
          {/* Bottom-left lush ground foliage cluster */}
          <svg style={{ position: 'absolute', left: -20, bottom: -16, width: 156, height: 94, opacity: 0.28 }} viewBox="0 0 156 94" fill="none">
            <path d="M0 88C20 38 56 14 108 14C90 58 54 84 0 88Z" fill="#A5D854" />
            <path d="M10 82C40 52 70 32 100 18" stroke="#2B3F17" strokeWidth="2" strokeLinecap="round" opacity="0.52" />
            <path d="M36 94C58 62 94 42 142 42C122 76 84 94 36 94Z" fill="#74B72E" opacity="0.85" />
            <path d="M44 88C74 68 104 54 134 46" stroke="#2B3F17" strokeWidth="1.5" strokeLinecap="round" opacity="0.45" />
          </svg>
          {/* Mid-center & left floating botanical leaves */}
          <svg className="ra-leaf-sway-alt" style={{ position: 'absolute', right: 122, top: 48, width: 48, height: 38, opacity: 0.34, transform: 'rotate(-16deg)' }} viewBox="0 0 48 38" fill="none">
            <path d="M4 32C6 12 22 2 44 4C40 22 24 32 4 32Z" fill="#B6EC60" />
            <path d="M8 28C20 17 30 11 41 6" stroke="#334B1C" strokeWidth="1.5" strokeLinecap="round" opacity="0.55" />
          </svg>
          <svg className="ra-leaf-sway" style={{ position: 'absolute', left: 168, bottom: 10, width: 38, height: 30, opacity: 0.24, transform: 'rotate(24deg)' }} viewBox="0 0 44 36" fill="none">
            <path d="M4 30C6 12 20 3 40 4C36 20 22 30 4 30Z" fill="#9DE332" />
            <path d="M7 27C18 17 28 11 38 6" stroke="#334B1C" strokeWidth="1.3" strokeLinecap="round" opacity="0.5" />
          </svg>
          {/* Translucent morning dew sparkles */}
          <svg style={{ position: 'absolute', right: 108, top: 18, width: 196, height: 156, opacity: 0.28 }} viewBox="0 0 196 156" fill="none">
            <circle cx="28" cy="48" r="3.2" fill="#D5FA8C" />
            <circle cx="64" cy="86" r="2.4" fill="#D5FA8C" />
            <circle cx="14" cy="116" r="2.2" fill="#B6EC60" />
            <circle cx="116" cy="30" r="2" fill="#E3FFAA" />
            <circle cx="94" cy="126" r="2.5" fill="#B6EC60" />
          </svg>
        </div>

        <div className="ra-top-hero-bar">
          <div className="ra-top-hero-brand">
            <svg width="28" height="24" viewBox="0 0 32 26" fill="none" aria-hidden="true" style={{ flexShrink: 0 }}>
              <path d="M16 22C8 22 2 16 2 7c6 0 11 2 14 7 3-5 8-7 14-7 0 9-6 15-14 15Z" fill="#9DE332" />
              <path d="M16 22C16 14 20 8 28 5c-1 8-5 15-12 17Z" fill="#6BBF23" />
              <path d="M16 22V12" stroke="#3E5425" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
            <span className="ra-top-hero-title truncate">RamAgro AI</span>
          </div>
          <div className="ra-hero-controls">
            <button
              onClick={() => onNavigate('reports')}
              className="btn-reset ra-hero-pill-btn"
              aria-label={t('रिपोर्ट', 'Reports')}
              title={t('रिपोर्ट', 'Reports')}
            >
              <FileText size={17} />
            </button>
            <button
              onClick={() => onNavigate('notifications')}
              className="btn-reset ra-hero-pill-btn"
              aria-label={t('सूचनाएँ', 'Notifications')}
            >
              <Bell size={17} />
              {unreadCount > 0 && <span className="ra-dot" style={{ top: 6, right: 6, borderColor: '#4B632E' }} />}
            </button>
            <button
              onClick={onToggleLang}
              className="btn-reset ra-hero-pill-btn"
              aria-label="Language"
              style={{ padding: '0 10px' }}
            >
              <span>{lang === 'en' ? 'EN' : 'हिं'}</span>
              <ChevronDown size={14} />
            </button>
          </div>
        </div>

        <div className="ra-hero-body">
          <div className="ra-hero-greet">
            <h1 className="truncate">
              {t(`नमस्ते, ${farmerName || 'किसान'}`, `Namaste, ${farmerName || 'farmer'}`)}
            </h1>
            <button
              onClick={() => onNavigate('weather')}
              className="btn-reset ra-hero-loc"
              aria-label={t('स्थान चुनें', 'Choose location')}
            >
              <MapPin size={14} style={{ flexShrink: 0, color: '#C6F474' }} />
              <span className="truncate">{locationName || t('स्थान चुनें', 'Choose location')}</span>
            </button>
          </div>

          <div className="ra-hero-mascot-wrap" aria-hidden="true">
            {/* Lush layered foliage framing the farmer mascot */}
            <svg className="ra-hero-leaf-bg ra-leaf-sway" style={{ right: 64, bottom: -8, width: 92, height: 96, opacity: 0.34 }} viewBox="0 0 92 96" fill="none">
              <path d="M10 92C8 46 32 14 78 6C80 50 56 84 10 92Z" fill="#7DC132" />
              <path d="M16 86C36 56 56 32 74 12" stroke="#2D4219" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
            </svg>
            <svg className="ra-hero-leaf-bg ra-leaf-sway-alt" style={{ right: -22, bottom: 16, width: 96, height: 96, opacity: 0.32 }} viewBox="0 0 96 96" fill="none">
              <path d="M84 92C86 44 60 14 14 6C12 52 38 84 84 92Z" fill="#9EE344" />
              <path d="M78 86C56 56 38 32 18 12" stroke="#2D4219" strokeWidth="2.2" strokeLinecap="round" opacity="0.4" />
            </svg>
            <svg className="ra-hero-leaf-bg" style={{ right: -8, bottom: -10, width: 70, height: 52, opacity: 0.42 }} viewBox="0 0 70 52" fill="none">
              <path d="M68 50C54 20 30 6 2 8C14 38 40 50 68 50Z" fill="#B5EE5C" />
            </svg>
            <img src={farmerMascot} alt="" className="ra-hero-mascot" />
          </div>
        </div>
      </section>

      {/* CLEAN WHITE WEATHER CARD (Reference Design) */}
      <section
        className="ra-wx-v2"
        onClick={() => onNavigate('weather')}
        style={{ cursor: 'pointer' }}
        aria-label={t('लाइव मौसम', 'Live weather')}
      >
        {/* Top Row: Temp & Condition | 3D Weather Glyph | 4-day forecast pill */}
        <div className="ra-wx-v2-top">
          <div style={{ minWidth: 0 }}>
            <div className="ra-wx-v2-temp tabular">
              {weather?.temp != null && weather.temp !== '—' ? `${weather.temp}°C` : '—°C'}
            </div>
            <div className="ra-wx-v2-cond">
              {weather?.live ? weather.condition : t('मौसम उपलब्ध नहीं', 'Unavailable')}
            </div>
          </div>

          <WeatherGlyph condition={weather?.condition} size={62} />

          <button
            onClick={(e) => {
              e.stopPropagation();
              setWxTab((v) => (v === 'today' ? '4day' : 'today'));
            }}
            className="btn-reset ra-wx-forecast-pill"
          >
            <span>{wxTab === 'today' ? t('4-दिन मौसम', '4-day forecast') : t('आज का मौसम', 'Today')}</span>
            <ChevronRight size={14} />
          </button>
        </div>

        <div className="ra-wx-v2-divider" />

        {/* Middle Row: 4-Column Metrics OR Inline 4-Day Forecast */}
        {wxTab === 'today' ? (
          <div className="ra-wx-v2-metrics">
            <div className="ra-wx-v2-metric">
              <Droplets size={15} className="ra-wx-v2-metric-ico" />
              <div style={{ minWidth: 0 }}>
                <div className="ra-wx-v2-metric-lbl">{t('नमी', 'Humidity')}</div>
                <div className="ra-wx-v2-metric-val tabular">{weather?.humidity != null && weather.humidity !== '—' ? `${weather.humidity}%` : '—'}</div>
              </div>
            </div>
            <div className="ra-wx-v2-metric">
              <Wind size={15} className="ra-wx-v2-metric-ico" />
              <div style={{ minWidth: 0 }}>
                <div className="ra-wx-v2-metric-lbl">{t('हवा', 'Wind')}</div>
                <div className="ra-wx-v2-metric-val tabular">{weather?.wind != null && weather.wind !== '—' ? `${weather.wind} km/h` : '—'}</div>
              </div>
            </div>
            <div className="ra-wx-v2-metric">
              <CloudRain size={15} className="ra-wx-v2-metric-ico" />
              <div style={{ minWidth: 0 }}>
                <div className="ra-wx-v2-metric-lbl">{t('बारिश', 'Rain')}</div>
                <div className="ra-wx-v2-metric-val tabular">{rainDisplay}</div>
              </div>
            </div>
            <div className="ra-wx-v2-metric">
              <Sprout size={15} className="ra-wx-v2-metric-ico" />
              <div style={{ minWidth: 0 }}>
                <div className="ra-wx-v2-metric-lbl">{t('मिट्टी', 'Soil')}</div>
                <div className="ra-wx-v2-metric-val tabular">{weather?.soilMoisture != null ? `${weather.soilMoisture}%` : '—'}</div>
              </div>
            </div>
          </div>
        ) : (
          <div className="ra-wx-v2-metrics">
            {(weather?.forecast || []).slice(0, 4).length > 0 ? (
              (weather.forecast || []).slice(0, 4).map((d, i) => (
                <div key={i} className="ra-wx-v2-metric" style={{ flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                  <div className="ra-wx-v2-metric-lbl" style={{ fontWeight: 600 }}>{d.day}</div>
                  <div className="ra-wx-v2-metric-val tabular">{d.max}°/{d.min}°</div>
                  <div className="ra-wx-v2-metric-lbl">{d.rainProb}%</div>
                </div>
              ))
            ) : (
              <div className="ra-meta" style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '4px 0' }}>
                {t('4-दिन पूर्वानुमान अभी उपलब्ध नहीं है।', '4-day forecast unavailable.')}
              </div>
            )}
          </div>
        )}

        <div className="ra-wx-v2-divider" />

        {/* Bottom Row: Sunrise — Dashed Arc — Sunset */}
        <div className="ra-wx-arc-row">
          <div className="ra-wx-sun-item">
            <Sunrise size={20} color="#C9A800" />
            <div>
              <div className="ra-wx-sun-lbl">{t('सूर्योदय', 'Sunrise')}</div>
              <div className="ra-wx-sun-val tabular">{weather?.sunrise || '—'}</div>
            </div>
          </div>

          <svg viewBox="0 0 160 40" className="ra-wx-arc-svg" aria-hidden="true">
            <path d="M 10 34 Q 80 -8 150 34" fill="none" stroke="#8BC34A" strokeWidth="1.8" strokeDasharray="3.5 3.5" />
            <circle cx="10" cy="34" r="3.2" fill="#8BC34A" />
            <circle cx="150" cy="34" r="3.2" fill="#8BC34A" />
            <circle cx={arcX} cy={arcY} r="8" fill="#FACC15" opacity="0.24" />
            <circle cx={arcX} cy={arcY} r="4.5" fill="#F59E0B" />
          </svg>

          <div className="ra-wx-sun-item">
            <Sunset size={20} color="#C9A800" />
            <div>
              <div className="ra-wx-sun-lbl">{t('सूर्यास्त', 'Sunset')}</div>
              <div className="ra-wx-sun-val tabular">{weather?.sunset || '—'}</div>
            </div>
          </div>
        </div>

        {/* Compact Summary & Controls Footer (preserves audio + refresh + source transparency) */}
        <div className="ra-wx-v2-summary" onClick={(e) => e.stopPropagation()}>
          <div className="row-between" style={{ gap: 6 }}>
            <div className="row" style={{ gap: 6, minWidth: 0 }}>
              <button
                onClick={(e) => { e.stopPropagation(); onRefreshWeather?.(); }}
                className="btn-reset ra-icon-btn"
                style={{ minWidth: 28, minHeight: 28, padding: 0 }}
                aria-label={t('रिफ़्रेश', 'Refresh')}
              >
                <RefreshCw size={13} color="var(--primary)" />
              </button>
              <span className="ra-meta truncate" style={{ fontWeight: 600 }}>
                {weather?.live ? `${weather.source || 'MET Norway'} · ${t('ताज़ा', 'Live')}` : t('मौसम स्रोत उपलब्ध नहीं', 'Weather source unavailable')}
              </span>
            </div>
            <AudioControls
              speaking={speaking}
              onToggle={toggleAudio}
              labelListen={t('सुनें', 'Listen')}
              labelStop={t('रोकें', 'Stop')}
            />
          </div>
          <p
            style={{
              fontSize: 12,
              color: 'var(--text-2)',
              lineHeight: 1.45,
              marginTop: 4,
              display: '-webkit-box',
              WebkitLineClamp: wxExpanded ? 8 : 2,
              WebkitBoxOrient: 'vertical',
              overflow: 'hidden',
            }}
          >
            {summary.replace(/\n+/g, ' ')}
          </p>
          <div className="row-between" style={{ marginTop: 3 }}>
            <button
              onClick={() => setWxExpanded((v) => !v)}
              className="btn-reset"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--primary)' }}
            >
              {wxExpanded ? t('कम देखें', 'Less') : t('विस्तार से देखें', 'Read more')}
            </button>
            <button
              onClick={() => onNavigate('weather')}
              className="btn-reset"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--text-2)' }}
            >
              {t('पूरा मौसम ›', 'Full forecast ›')}
            </button>
          </div>
        </div>
      </section>

      {/* SECTION 3 — SMART FARM & CROP CARDS (Elevated Sage + Warm Cream) */}
      <div className="grid-2">
        <button onClick={() => onNavigate('farms')} className="btn-reset ra-farm-tile sage stack-xs">
          <svg className="ra-farm-watermark" viewBox="0 0 60 60" fill="none" aria-hidden="true">
            <path d="M8 54C10 24 28 8 54 8C52 36 34 52 8 54Z" fill="#2E6B28" />
          </svg>
          <div className="row-between" style={{ position: 'relative', zIndex: 2 }}>
            <div className="ra-farm-tile-icon"><FarmBoundaryIcon size={18} /></div>
            <ChevronRight size={16} color="var(--text-2)" />
          </div>
          <div className="ra-card-title" style={{ position: 'relative', zIndex: 2 }}>{t('मेरा खेत', 'My Farms')}</div>
          <div className="ra-card-sub tabular" style={{ position: 'relative', zIndex: 2 }}>
            {savedFarms.length > 0
              ? `${savedFarms.length} ${t('खेत', 'farms')} · ${totalAreaBigha.toFixed(2)} ${t('बीघा', 'Bigha')}`
              : t('खेत जोड़ें व मापें', 'Add & measure farm')}
          </div>
        </button>

        <button onClick={() => onNavigate('farms')} className="btn-reset ra-farm-tile yellow stack-xs">
          <svg className="ra-farm-watermark" viewBox="0 0 60 60" fill="none" aria-hidden="true">
            <path d="M52 54C50 24 32 8 6 8C8 36 26 52 52 54Z" fill="#B68A00" />
          </svg>
          <div className="row-between" style={{ position: 'relative', zIndex: 2 }}>
            <div className="ra-farm-tile-icon" style={{ color: '#9A6700' }}><WheatIcon size={18} /></div>
            <ChevronRight size={16} color="var(--text-2)" />
          </div>
          <div className="ra-card-title" style={{ position: 'relative', zIndex: 2 }}>{t('मेरी फसलें', 'My Crops')}</div>
          <div className="ra-card-sub" style={{ position: 'relative', zIndex: 2 }}>
            {primaryFarm?.crop
              ? `${primaryFarm.crop}${daysSinceSowing != null ? ` · ${daysSinceSowing} ${t('दिन', 'days')}` : ''}`
              : t('फ़सल जोड़ें', 'Add your crop')}
          </div>
        </button>
      </div>

      {/* SECTION 4 — SPLIT-LAYOUT CROP SCANNER WITH REAL DEWDROP LEAF PHOTO */}
      <section className="stack-sm">
        <div className="ra-scanner-split" style={{ borderRadius: 20, boxShadow: '0 2px 12px rgba(23, 33, 27, 0.05)' }}>
          <div className="ra-scanner-media" style={{ minHeight: 162 }}>
            <img src={scannerLeafPhoto} alt={t('हरी फसल पत्ती', 'Fresh crop leaf')} />
            <div className="ra-scanner-reticle" aria-hidden="true">
              <span className="tl" /><span className="tr" /><span className="bl" /><span className="br" />
            </div>
            <span className="ra-scanner-photo-badge">{t('HD स्कैन', 'HD Scan')}</span>
          </div>
          <div className="ra-scanner-body">
            <div>
              <h2 className="ra-card-title" style={{ fontSize: 16 }}>{t('फ़सल की जाँच', 'Crop Scanner')}</h2>
              <p className="ra-card-sub" style={{ marginTop: 2 }}>
                {t('पत्ती की फ़ोटो से रोग, पौधा व सही मार्गदर्शन', 'Identify symptoms with leaf photo')}
              </p>
            </div>
            <button
              onClick={() => onOpenScanner('disease')}
              className="btn-reset ra-btn compact"
              style={{ background: 'linear-gradient(135deg, #3D5B26 0%, #244720 100%)', color: '#FFFFFF', borderRadius: 12 }}
            >
              <Camera size={16} />
              <span>{t('कैमरा खोलें', 'Open Camera')}</span>
            </button>
            <button onClick={onUploadPhoto} className="btn-reset ra-btn outline compact" style={{ borderRadius: 12 }}>
              <Upload size={15} />
              <span>{t('गैलरी से चुनें', 'Upload Photo')}</span>
            </button>
          </div>
        </div>

        {/* 2 concise scan mode chips */}
        <div className="grid-2" style={{ gap: 8 }}>
          {scanModes.map(({ id, hi, en, Icon }) => (
            <button key={id} onClick={() => onOpenScanner(id)} className="btn-reset ra-chip" style={{ justifyContent: 'center', padding: '8px 12px' }}>
              <Icon size={14} color="var(--primary)" />
              <span className="truncate">{t(hi, en)}</span>
            </button>
          ))}
        </div>

        {/* Natural Farming (18 Products) Botanical Highlight Banner */}
        <button
          onClick={() => onNavigate('natural')}
          className="btn-reset ra-natural-banner row-between"
        >
          <svg style={{ position: 'absolute', right: -12, bottom: -16, width: 92, height: 76, opacity: 0.2, pointerEvents: 'none' }} viewBox="0 0 92 76" fill="none" aria-hidden="true">
            <path d="M88 74C84 32 56 8 10 6C14 48 44 72 88 74Z" fill="#B5EE5C" />
            <path d="M82 68C58 46 36 26 16 12" stroke="#1E3514" strokeWidth="2" strokeLinecap="round" opacity="0.5" />
          </svg>
          <div className="row" style={{ gap: 11, minWidth: 0, position: 'relative', zIndex: 2 }}>
            <div className="ra-natural-banner-ico">
              <Sprout size={20} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div style={{ fontSize: 14.5, fontWeight: 700, color: '#FFFFFF' }}>{t('प्राकृतिक खेती व देसी खाद (18)', 'Natural Farming (18 Formulations)')}</div>
              <div style={{ fontSize: 11.5, color: 'rgba(255,255,255,0.84)', marginTop: 1 }} className="truncate">{t('जीवामृत, नीमास्त्र, पंचगव्य — विधि व मात्रा', 'Jeevamrit, Neemastra, Panchagavya & dosage')}</div>
            </div>
          </div>
          <ChevronRight size={18} color="#C7F57A" style={{ position: 'relative', zIndex: 2, flexShrink: 0 }} />
        </button>
      </section>

      {/* PRIME SPOT — RAM AI BOT ASSISTANT CARD */}
      <section className="ra-bot-card" aria-label={t('Ram AI Bot सलाहकार', 'Ram AI Bot Assistant')}>
        <svg style={{ position: 'absolute', right: -12, top: -16, width: 92, height: 76, opacity: 0.14, pointerEvents: 'none' }} viewBox="0 0 92 76" fill="none" aria-hidden="true">
          <path d="M88 6C48 8 16 28 6 70C46 68 78 46 88 6Z" fill="#4B632E" />
          <path d="M82 12C54 32 32 50 12 64" stroke="#2D4219" strokeWidth="1.8" strokeLinecap="round" opacity="0.5" />
        </svg>
        <div className="row-between" style={{ position: 'relative', zIndex: 2, gap: 8 }}>
          <div className="row" style={{ gap: 10, minWidth: 0 }}>
            <div className="ra-bot-avatar">
              <RamAiBotIcon size={26} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="ra-card-title truncate" style={{ fontSize: 15.5 }}>{t('Ram AI Bot सलाहकार', 'Ram AI Bot')}</div>
              <div className="ra-meta truncate" style={{ fontSize: 11.2 }}>
                {t('खेती, रोग, खाद व योजना पर तुरंत पूछें', 'Ask about crops, diseases & schemes')}
              </div>
            </div>
          </div>
          <button
            onClick={() => onNavigate('agrigpt')}
            className="btn-reset ra-bot-open-pill"
          >
            {t('चैट खोलें', 'Chat')}
          </button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, position: 'relative', zIndex: 2 }}>
          {[
            { hi: 'गेहूँ पीला रतुआ', en: 'Wheat yellow rust' },
            { hi: 'सरसों माहू उपाय', en: 'Mustard aphids' },
            { hi: 'खाद की सही मात्रा', en: 'Fertilizer dose' },
          ].map((chip) => (
            <button
              key={chip.hi}
              onClick={() => onNavigate('agrigpt', { question: t(chip.hi, chip.en) })}
              className="btn-reset ra-chip"
              style={{ borderRadius: 999, fontSize: 11.5, padding: '5px 10px' }}
            >
              {t(chip.hi, chip.en)}
            </button>
          ))}
        </div>

        <div className="ra-bot-composer-mini" style={{ position: 'relative', zIndex: 2 }}>
          <input
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendQuickAi()}
            placeholder={t('Ram AI से खेती का सवाल पूछें...', 'Ask Ram AI a farming question...')}
          />
          <button onClick={() => onNavigate('agrigpt')} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32 }} aria-label="Voice">
            <Mic size={16} color="var(--text-2)" />
          </button>
          <button onClick={sendQuickAi} className="btn-reset" style={{ width: 34, height: 34, borderRadius: 10, background: 'linear-gradient(135deg, #4B632E 0%, #2B4B1E 100%)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }} aria-label="Send">
            <Send size={15} />
          </button>
        </div>
      </section>

      {/* SECTION 5 — MAIN SERVICES (Grouped Clean White 4x2 Panel) */}
      <section className="ra-services-panel">
        <div style={{ padding: '0 4px' }}>
          <SectionHeader
            title={t('मुख्य सेवाएँ', 'Main Services')}
            actionLabel={t('सभी देखें', 'All')}
            onAction={() => onNavigate('services')}
          />
        </div>
        <div className="ra-services-grid">
          {services.map(({ id, hi, en, Icon, bg, fg, action }) => (
            <button key={id} onClick={action} className="btn-reset ra-service-tile">
              <div className="ra-service-icon" style={{ background: bg, color: fg, borderRadius: 15, width: 48, height: 48, border: 'none' }}><Icon size={21} /></div>
              <span className="ra-service-lbl" style={{ fontWeight: 600 }}>{t(hi, en)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 6 — MARKET VIEW (Compact Mandi Rates Card) */}
      <section className="ra-card" style={{ borderRadius: 20 }}>
        <SectionHeader
          title={t('आज के मंडी भाव', 'Today’s Mandi Rates')}
          actionLabel={t('सभी भाव', 'View all')}
          onAction={() => onNavigate('bazaar', { tab: 'mandi' })}
        />
        <div className="row-between" style={{ marginTop: -4, marginBottom: 6 }}>
          <span className="ra-meta">
            {mandiSource === 'data.gov.in' ? t('AGMARKNET लाइव स्रोत', 'AGMARKNET Live') : t('लाइव भाव उपलब्ध नहीं', 'Live rates unavailable')}
          </span>
          {!mandiItems.length && (
            <a
              href="https://www.enam.gov.in/web/dashboard/live_price"
              target="_blank"
              rel="noreferrer"
              className="ra-badge success"
              style={{ textDecoration: 'none', fontSize: 11 }}
            >
              e-NAM <ExternalLink size={11} />
            </a>
          )}
        </div>
        {!mandiItems.length && (
          <div className="ra-meta" style={{ background: 'var(--bg)', padding: '10px 12px', borderRadius: 12, border: '1px solid var(--divider)' }}>
            {t('मंडी स्रोत कनेक्ट नहीं है — आधिकारिक भाव देखने के लिए ऊपर e-NAM पर टैप करें।', 'Mandi source not connected — tap e-NAM above for official live prices.')}
          </div>
        )}
        {mandiItems.slice(0, 4).map((m) => {
          const tone = m.change > 0 ? 'ra-price-up' : m.change < 0 ? 'ra-price-down' : 'ra-price-flat';
          const sign = m.change > 0 ? '+' : m.change < 0 ? '-' : '';
          return (
            <button
              key={m.id}
              onClick={() => onNavigate('bazaar', { tab: 'mandi' })}
              className="btn-reset ra-row-item"
            >
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 14, fontWeight: 600 }}>{m.commodity}</div>
                <div className="ra-meta">{m.market} · {m.date}</div>
              </div>
              <div className="row" style={{ gap: 8 }}>
                <span className="tabular" style={{ fontSize: 14.5, fontWeight: 700 }}>
                  ₹{Number(m.price).toLocaleString('en-IN')}<span className="ra-meta">/{m.unit || 'Q'}</span>
                </span>
                <span className={`ra-badge ${tone}`} style={{ minWidth: 58, justifyContent: 'center' }}>
                  {Number.isFinite(m.change) ? sign + Math.abs(m.change).toFixed(2) + '%' : '—'}
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* SECTION 7 — TODAY'S ADVICE & TASKS */}
      <div className="grid-2">
        <button onClick={() => onNavigate('weather')} className="btn-reset ra-farm-tile sage stack-xs">
          <div className="ra-farm-tile-icon"><Lightbulb size={18} /></div>
          <div className="ra-card-title">{t('आज की सलाह', 'Today’s Advice')}</div>
          <p className="ra-card-sub">
            {weather?.sprayOk
              ? t('हवा कम है — सुबह छिड़काव हेतु मौसम उपयुक्त।', 'Calm wind — suitable for morning spray.')
              : t('तेज़ हवा/बारिश संभावना — सिंचाई व स्प्रे जांचें।', 'Check wind/rain before field operations.')}
          </p>
        </button>

        <button onClick={() => onNavigate('farms')} className="btn-reset ra-card sky stack-xs" style={{ textAlign: 'left', borderRadius: 18 }}>
          <div className="ra-farm-tile-icon" style={{ color: 'var(--info)' }}><ClipboardList size={18} /></div>
          <div className="ra-card-title">{t('आज के काम', 'Today’s Tasks')}</div>
          <p className="ra-card-sub">
            {primaryFarm
              ? `${primaryFarm.name}: ${t('फ़सल व नमी जाँच करें।', 'Inspect crop & moisture.')}`
              : t('अपना पहला खेत और बुवाई तारीख जोड़ें।', 'Add your first farm and sowing date.')}
          </p>
        </button>
      </div>

      {/* SECTION 8 — RICH LIVE FARM MAP PREVIEW */}
      <section className="ra-card stack-sm" style={{ borderRadius: 20 }}>
        <SectionHeader
          title={t('खेत का नक्शा', 'Farm Map')}
          actionLabel={t('नक्शा खोलें', 'Open Map')}
          onAction={() => onNavigate('map')}
        />
        <div
          onClick={() => onNavigate('map')}
          style={{ height: 118, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--divider)', cursor: 'pointer', position: 'relative', background: '#E5EFE0' }}
        >
          <svg viewBox="0 0 380 118" style={{ width: '100%', height: '100%', display: 'block' }} preserveAspectRatio="xMidYMid slice">
            <rect width="380" height="118" fill="#E3EDDD" />
            <rect x="14" y="10" width="84" height="46" rx="6" fill="#C9DFBD" stroke="#B7D2A8" strokeWidth="1" />
            <rect x="110" y="8" width="90" height="48" rx="6" fill="#D4E8C7" stroke="#BDD6AD" strokeWidth="1" />
            <rect x="214" y="10" width="102" height="44" rx="6" fill="#C3D8B6" stroke="#B2CA9F" strokeWidth="1" />
            <rect x="326" y="12" width="46" height="44" rx="6" fill="#CEE2C1" stroke="#B8D0A8" strokeWidth="1" />
            <rect x="20" y="72" width="100" height="38" rx="6" fill="#C6DBB8" stroke="#B4CB9F" strokeWidth="1" />
            <rect x="220" y="68" width="118" height="42" rx="6" fill="#D1E4C3" stroke="#BCD3AB" strokeWidth="1" />
            {/* Subtle crop row lines */}
            <path d="M22 22H90 M22 33H90 M22 44H90 M222 22H308 M222 34H308 M228 82H330 M228 94H330" stroke="#9EC08C" strokeWidth="1" opacity="0.45" />
            {/* Farm roads & irrigation canal */}
            <path d="M0 64 Q140 54 240 66 T380 54" stroke="#FFFFFF" strokeWidth="6" fill="none" />
            <path d="M204 0 Q212 56 196 118" stroke="#A7D6EE" strokeWidth="6" fill="none" />
            {/* Measured GPS boundary polygon */}
            <polygon points="88,42 152,32 174,78 104,90" fill="rgba(59, 98, 41, 0.24)" stroke="#3B6229" strokeWidth="2.4" strokeDasharray="5 3" />
            <circle cx="88" cy="42" r="4" fill="#3B6229" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="152" cy="32" r="4" fill="#3B6229" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="174" cy="78" r="4" fill="#3B6229" stroke="#FFFFFF" strokeWidth="1.5" />
            <circle cx="104" cy="90" r="4" fill="#3B6229" stroke="#FFFFFF" strokeWidth="1.5" />
          </svg>
          <div style={{ position: 'absolute', bottom: 8, left: 10, background: 'rgba(255,255,255,0.94)', color: '#17211B', border: '1px solid #D3E4C9', borderRadius: 999, padding: '3px 10px', fontSize: 11, fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: 4 }}>
            <MapPin size={12} color="#3B6229" />
            {savedFarms.length > 0 ? `${totalAreaBigha.toFixed(2)} ${t('बीघा सहेजा गया', 'Bigha saved')}` : t('GPS से खेत सीमा मापें', 'Measure boundary with GPS')}
          </div>
        </div>
        <div className="grid-2">
          <button onClick={() => onNavigate('map')} className="btn-reset ra-btn outline compact" style={{ borderRadius: 12 }}>
            <MapPin size={15} /> {t('नक्शा देखें', 'Open Map')}
          </button>
          <button onClick={() => onNavigate('map', { measure: true })} className="btn-reset ra-btn soft compact" style={{ borderRadius: 12 }}>
            <FarmBoundaryIcon size={15} /> {t('खेत नापें', 'Measure')}
          </button>
        </div>
      </section>

      {/* SECTION 10 — REPORTS, SCHEMES & LEARNING PREVIEWS */}
      <section className="stack-xs">
        <SectionHeader
          title={t('योजनाएँ व खेती ज्ञान', 'Schemes & Learning')}
          actionLabel={t('सभी लेख', 'Articles')}
          onAction={() => onNavigate('articles')}
        />
        <div className="grid-2">
          <button onClick={() => onNavigate('reports')} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left', borderRadius: 18 }}>
            <div className="ra-farm-tile-icon" style={{ background: 'var(--green-tint)' }}><FileText size={17} /></div>
            <div className="ra-card-title">{t('मेरी रिपोर्ट', 'My Reports')}</div>
            <div className="ra-meta">{t('स्कैन, टोकन व गणना', 'Scans, tokens & calcs')}</div>
          </button>
          <button onClick={() => onNavigate('schemes')} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left', borderRadius: 18 }}>
            <div className="ra-farm-tile-icon" style={{ background: 'var(--yellow-card)', color: '#9A6700' }}><Landmark size={17} /></div>
            <div className="ra-card-title">{t('सरकारी योजनाएँ', 'Govt Schemes')}</div>
            <div className="ra-meta">{t('PM-KISAN, PMFBY, KCC', 'Official links')}</div>
          </button>
        </div>
        {articles.slice(0, 2).map((a) => (
          <button key={a.id} onClick={() => onNavigate('articles', { openId: a.id })} className="btn-reset ra-card row-between" style={{ textAlign: 'left', borderRadius: 16 }}>
            <div style={{ minWidth: 0 }}>
              <div className="row" style={{ gap: 6, marginBottom: 2 }}>
                <BookOpen size={13} color="var(--primary)" />
                <span className="ra-meta">{a.tag} · {a.readTime}</span>
              </div>
              <div style={{ fontSize: 13.5, fontWeight: 600 }}>{a.title}</div>
            </div>
            <ChevronRight size={17} color="var(--text-muted)" />
          </button>
        ))}
      </section>
    </div>
  );
}
