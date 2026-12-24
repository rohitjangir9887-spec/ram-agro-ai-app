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
} from 'lucide-react';
import {
  WheatIcon,
  LeafDiseaseIcon,
  WeedIcon,
  FarmBoundaryIcon,
  WeatherGlyph,
  WeatherHorizonArt,
  NaturalLeafSvg,
} from '../components/AgriIcons';
import { Sprout, Map as MapIcon, Sparkles } from 'lucide-react';
import { SectionHeader, StatusBadge, AudioControls } from '../components/ui/UiKit';
import { buildHonestWeatherSummary } from '../services/zeroCostApis';
import { speakHindi, stopSpeaking, getNimConfig } from '../services/api';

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
    { id: 'pest', hi: 'कीट', en: 'Pest', Icon: Bug },
    { id: 'nutrient', hi: 'पोषण कमी', en: 'Nutrient', Icon: Droplets },
    { id: 'weed', hi: 'खरपतवार', en: 'Weed', Icon: WeedIcon },
  ];

  const sendQuickAi = () => {
    const q = aiQuery.trim();
    setAiQuery('');
    onNavigate('agrigpt', q ? { question: q } : {});
  };

  return (
    <div className="stack screen-in" style={{ paddingBottom: 12 }}>
      {/* SECTION 1 — COMPACT TOP APP BAR (No giant greeting, no Install App in APK) */}
      <header className="ra-header">
        <div className="ra-header-brand">
          <div className="ra-logo-mark"><Leaf size={18} /></div>
          <span className="ra-brand-title truncate">Ram Agro AI</span>
        </div>
        <div className="ra-header-actions">
          <button onClick={() => onNavigate('map')} className="btn-reset ra-icon-btn" aria-label={t('खेत नक्शा', 'Live Map')} title={t('लाइव मैप', 'Live Map')}>
            <MapIcon size={19} color="var(--primary)" />
          </button>
          <button onClick={() => onNavigate('search')} className="btn-reset ra-icon-btn" aria-label={t('खोजें', 'Search')}>
            <Search size={19} />
          </button>
          <button onClick={onToggleLang} className="btn-reset ra-lang-pill" aria-label="Language">
            {lang === 'en' ? 'हिं' : 'EN'}
          </button>
          <button onClick={() => onNavigate('notifications')} className="btn-reset ra-icon-btn" aria-label={t('सूचनाएँ', 'Notifications')}>
            <Bell size={19} />
            {unreadCount > 0 && <span className="ra-dot" />}
          </button>
        </div>
      </header>

      {/* ILLUSTRATED AGRICULTURAL LANDSCAPE HEADER */}
      <section className="ra-hero-banner" aria-label={t('किसान स्वागत', 'Farmer greeting')}>
        <svg className="ra-hero-art" viewBox="0 0 400 60" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 44 Q85 16 185 38 T400 28 L400 60 L0 60 Z" fill="#FFFFFF" />
          <path d="M0 52 Q120 26 240 46 T400 40 L400 60 L0 60 Z" fill="#A7F3D0" />
        </svg>
        <div className="row-between" style={{ position: 'relative', zIndex: 2 }}>
          <div style={{ minWidth: 0 }}>
            <div style={{ fontSize: 16, fontWeight: 700 }} className="truncate">
              {t(`नमस्ते, ${farmerName || 'किसान'}`, `Namaste, ${farmerName || 'Farmer'}`)}
            </div>
            <div style={{ fontSize: 12, opacity: 0.9, marginTop: 2 }} className="row">
              <MapPin size={12} /> <span className="truncate">{locationName}</span>
            </div>
          </div>
          <button
            onClick={() => onNavigate('natural')}
            className="btn-reset"
            style={{
              background: 'rgba(255,255,255,0.18)',
              color: '#FFFFFF',
              padding: '6px 10px',
              borderRadius: 999,
              fontSize: 11.5,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              flexShrink: 0,
            }}
          >
            <Sprout size={13} />
            <span>{t('प्राकृतिक खेती', 'Natural')}</span>
          </button>
        </div>
      </section>

      {/* SECTION 2 — LIVE WEATHER DASHBOARD */}
      <section
        className={`ra-weather-card ${weatherClass}`}
        onClick={() => onNavigate('weather')}
        style={{ cursor: 'pointer' }}
        aria-label={t('लाइव मौसम', 'Live weather')}
      >
        <WeatherHorizonArt />
        <div style={{ position: 'relative', zIndex: 2 }}>
          {/* Top Row: Location + Refresh + Today/4-Day */}
          <div className="row-between" style={{ alignItems: 'flex-start', gap: 6 }}>
            <div className="row" style={{ minWidth: 0, gap: 6 }}>
              <MapPin size={15} style={{ flexShrink: 0, color: 'var(--primary)' }} />
              <div style={{ minWidth: 0 }}>
                <div style={{ fontSize: 13.5, fontWeight: 700 }} className="truncate">{locationName}</div>
                <div className="ra-meta" style={{ fontSize: 11, color: 'inherit', opacity: 0.78 }}>
                  {weather.source || 'MET Norway'} · {weather.live ? t('ताज़ा', 'Live') : t('सहेजा गया', 'Cached')}
                </div>
              </div>
              <button
                onClick={(e) => { e.stopPropagation(); onRefreshWeather?.(); }}
                className="btn-reset ra-icon-btn"
                style={{ minWidth: 32, minHeight: 32 }}
                aria-label={t('रिफ़्रेश', 'Refresh')}
              >
                <RefreshCw size={14} />
              </button>
            </div>
            <div className="ra-wx-toggle" onClick={(e) => e.stopPropagation()}>
              <button className={wxTab === 'today' ? 'active' : ''} onClick={() => setWxTab('today')}>
                {t('आज', 'Today')}
              </button>
              <button className={wxTab === '4day' ? 'active' : ''} onClick={() => setWxTab('4day')}>
                {t('4 दिन', '4-Day')}
              </button>
            </div>
          </div>

          {/* Main Weather Row */}
          <div className="row-between" style={{ marginTop: 10, alignItems: 'center' }}>
            <div className="row" style={{ gap: 10 }}>
              <WeatherGlyph condition={weather.condition} size={36} />
              <div>
                <div className="ra-weather-temp tabular">{weather.temp}°C</div>
                <div style={{ fontSize: 12.5, opacity: 0.86 }}>
                  {weather.condition} · {t(`महसूस ${weather.feelsLike}°`, `Feels ${weather.feelsLike}°`)}
                </div>
              </div>
            </div>
            <div style={{ textAlign: 'right', display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-end' }}>
              <StatusBadge tone={weather.sprayOk ? 'success' : 'warning'}>
                {weather.sprayOk ? t('स्प्रे अनुकूल', 'Spray Ready') : t('हवा/बारिश सावधानी', 'Wind/Rain Caution')}
              </StatusBadge>
              {weather.uvIndex != null && (
                <span style={{ fontSize: 11.5, fontWeight: 600, opacity: 0.85 }}>UV {weather.uvIndex}</span>
              )}
            </div>
          </div>

          {/* Today Metrics or 4-Day Forecast */}
          {wxTab === 'today' ? (
            <div className="ra-wx-metrics">
              <div>
                <div className="ra-wx-metric-lbl"><Droplets size={12} />{t('नमी', 'Humidity')}</div>
                <div className="ra-wx-metric-val tabular">{weather.humidity}%</div>
              </div>
              <div>
                <div className="ra-wx-metric-lbl"><Wind size={12} />{t('हवा', 'Wind')}</div>
                <div className="ra-wx-metric-val tabular">{weather.wind} km/h</div>
              </div>
              <div>
                <div className="ra-wx-metric-lbl"><WheatIcon size={12} />{t('मिट्टी', 'Soil')}</div>
                <div className="ra-wx-metric-val tabular">{weather.soilMoisture != null ? `${weather.soilMoisture}%` : '—'}</div>
              </div>
              <div>
                <div className="ra-wx-metric-lbl"><CloudRain size={12} />{t('बारिश', 'Rain')}</div>
                <div className="ra-wx-metric-val tabular">{weather.rainProb}%</div>
              </div>
            </div>
          ) : (
            <div className="ra-wx-metrics" style={{ gridTemplateColumns: 'repeat(4, minmax(0, 1fr))' }}>
              {(weather.forecast || []).slice(0, 4).map((d, i) => (
                <div key={i} style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 11.5, fontWeight: 600 }}>{d.day}</div>
                  <div style={{ fontSize: 13.5, fontWeight: 700 }} className="tabular">{d.max}°/{d.min}°</div>
                  <div style={{ fontSize: 10.5, opacity: 0.8 }}>{d.rainProb}% {t('बारिश', 'rain')}</div>
                </div>
              ))}
            </div>
          )}

          {/* Compact AI Farming Weather Summary */}
          <div className="ra-wx-summary" onClick={(e) => e.stopPropagation()}>
            <div className="row-between" style={{ marginBottom: 4 }}>
              <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text)' }}>
                {t('खेती मौसम सारांश', 'Farming Weather Summary')}
              </span>
              <AudioControls
                speaking={speaking}
                onToggle={toggleAudio}
                labelListen={t('सुनें', 'Listen')}
                labelStop={t('रोकें', 'Stop')}
              />
            </div>
            <p
              style={{
                fontSize: 12.5,
                color: 'var(--text-2)',
                lineHeight: 1.48,
                display: '-webkit-box',
                WebkitLineClamp: wxExpanded ? 8 : 2,
                WebkitBoxOrient: 'vertical',
                overflow: 'hidden',
              }}
            >
              {summary.replace(/\n+/g, ' ')}
            </p>
            <div className="row-between" style={{ marginTop: 4 }}>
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
        </div>
      </section>

      {/* SECTION 3 — SMART FARM & CROP CARDS (Sage Green + Soft Yellow) */}
      <div className="grid-2">
        <button onClick={() => onNavigate('farms')} className="btn-reset ra-card sage stack-xs" style={{ textAlign: 'left' }}>
          <div className="row-between">
            <FarmBoundaryIcon size={20} />
            <ChevronRight size={16} color="var(--text-2)" />
          </div>
          <div className="ra-card-title">{t('मेरा खेत', 'My Farms')}</div>
          <div className="ra-card-sub tabular">
            {savedFarms.length > 0
              ? `${savedFarms.length} ${t('खेत', 'farms')} · ${totalAreaBigha.toFixed(2)} ${t('बीघा', 'Bigha')}`
              : t('खेत जोड़ें व मापें', 'Add & measure farm')}
          </div>
        </button>

        <button onClick={() => onNavigate('farms')} className="btn-reset ra-card yellow stack-xs" style={{ textAlign: 'left' }}>
          <div className="row-between">
            <WheatIcon size={20} />
            <ChevronRight size={16} color="var(--text-2)" />
          </div>
          <div className="ra-card-title">{t('मेरी फसलें', 'My Crops')}</div>
          <div className="ra-card-sub">
            {primaryFarm?.crop
              ? `${primaryFarm.crop}${daysSinceSowing != null ? ` · ${daysSinceSowing} ${t('दिन', 'days')}` : ''}`
              : t('फ़सल जोड़ें', 'Add your crop')}
          </div>
        </button>
      </div>

      {/* SECTION 4 — SPLIT-LAYOUT PLANT & WEED SCANNER CARD */}
      <section className="stack-xs">
        <div className="ra-scanner-split">
          <div className="ra-scanner-media">
            <NaturalLeafSvg />
          </div>
          <div className="ra-scanner-body">
            <div>
              <h2 className="ra-card-title">{t('फ़सल की जाँच', 'Crop Scanner')}</h2>
              <p className="ra-card-sub" style={{ marginTop: 2 }}>
                {t('पत्ती की फ़ोटो से लक्षण व सही मार्गदर्शन', 'Identify symptoms with leaf photo')}
              </p>
            </div>
            <button onClick={() => onOpenScanner('disease')} className="btn-reset ra-btn dark compact">
              <Camera size={16} />
              <span>{t('कैमरा खोलें', 'Open Camera')}</span>
            </button>
            <button onClick={onUploadPhoto} className="btn-reset ra-btn outline compact">
              <Upload size={15} />
              <span>{t('गैलरी से चुनें', 'Upload Photo')}</span>
            </button>
          </div>
        </div>

        {/* 4 compact scan mode chips */}
        <div className="ra-scan-modes">
          {scanModes.map(({ id, hi, en, Icon }) => (
            <button key={id} onClick={() => onOpenScanner(id)} className="btn-reset ra-chip">
              <Icon size={13} />
              <span className="truncate">{t(hi, en)}</span>
            </button>
          ))}
        </div>

        {/* Natural Farming (18 Products) Highlight Card */}
        <button
          onClick={() => onNavigate('natural')}
          className="btn-reset ra-card mint row-between"
          style={{ textAlign: 'left', padding: '11px 14px' }}
        >
          <div className="row" style={{ gap: 10, minWidth: 0 }}>
            <div style={{ width: 36, height: 36, borderRadius: 10, background: 'var(--primary)', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Sprout size={18} />
            </div>
            <div style={{ minWidth: 0 }}>
              <div className="ra-card-title" style={{ fontSize: 14 }}>{t('प्राकृतिक खेती व देसी खाद (18)', 'Natural Farming (18 Formulations)')}</div>
              <div className="ra-meta truncate">{t('जीवामृत, नीमास्त्र, पंचगव्य — विधि व मात्रा', 'Jeevamrit, Neemastra, Panchagavya & dosage')}</div>
            </div>
          </div>
          <ChevronRight size={17} color="var(--primary)" />
        </button>
      </section>

      {/* SECTION 5 — MAIN SERVICES (Compact 4x2 Grid) */}
      <section>
        <SectionHeader
          title={t('मुख्य सेवाएँ', 'Main Services')}
          actionLabel={t('सभी देखें', 'All')}
          onAction={() => onNavigate('services')}
        />
        <div className="ra-services-grid">
          {services.map(({ id, hi, en, Icon, bg, fg, action }) => (
            <button key={id} onClick={action} className="btn-reset ra-service-tile">
              <div className="ra-service-icon" style={{ background: bg, color: fg, borderRadius: 12 }}><Icon size={20} /></div>
              <span className="ra-service-lbl">{t(hi, en)}</span>
            </button>
          ))}
        </div>
      </section>

      {/* SECTION 6 — MARKET VIEW (Compact Mandi Rates Card) */}
      <section className="ra-card">
        <SectionHeader
          title={t('आज के मंडी भाव', 'Today’s Mandi Rates')}
          actionLabel={t('सभी भाव', 'View all')}
          onAction={() => onNavigate('bazaar', { tab: 'mandi' })}
        />
        <div className="ra-meta" style={{ marginTop: -6, marginBottom: 6 }}>
          {mandiSource === 'data.gov.in' ? t('AGMARKNET लाइव स्रोत', 'AGMARKNET Live') : t('सहेजे गए संदर्भ भाव — e-NAM पर सत्यापित करें', 'Cached reference rates — verify on e-NAM')}
        </div>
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
                  {sign}{Math.abs(m.change || 0).toFixed(2)}%
                </span>
              </div>
            </button>
          );
        })}
      </section>

      {/* SECTION 7 — TODAY'S ADVICE & TASKS */}
      <div className="grid-2">
        <button onClick={() => onNavigate('weather')} className="btn-reset ra-card mint stack-xs" style={{ textAlign: 'left' }}>
          <Lightbulb size={18} color="var(--primary)" />
          <div className="ra-card-title">{t('आज की सलाह', 'Today’s Advice')}</div>
          <p className="ra-card-sub">
            {weather.sprayOk
              ? t('हवा कम है — सुबह छिड़काव हेतु मौसम उपयुक्त।', 'Calm wind — suitable for morning spray.')
              : t('तेज़ हवा/बारिश संभावना — सिंचाई व स्प्रे जांचें।', 'Check wind/rain before field operations.')}
          </p>
        </button>

        <button onClick={() => onNavigate('farms')} className="btn-reset ra-card sky stack-xs" style={{ textAlign: 'left' }}>
          <ClipboardList size={18} color="var(--info)" />
          <div className="ra-card-title">{t('आज के काम', 'Today’s Tasks')}</div>
          <p className="ra-card-sub">
            {primaryFarm
              ? `${primaryFarm.name}: ${t('फ़सल व नमी जाँच करें।', 'Inspect crop & moisture.')}`
              : t('अपना पहला खेत और बुवाई तारीख जोड़ें।', 'Add your first farm and sowing date.')}
          </p>
        </button>
      </div>

      {/* SECTION 8 — LIVE FARM MAP PREVIEW */}
      <section className="ra-card stack-sm">
        <SectionHeader
          title={t('खेत का नक्शा', 'Farm Map')}
          actionLabel={t('नक्शा खोलें', 'Open Map')}
          onAction={() => onNavigate('map')}
        />
        <div
          onClick={() => onNavigate('map')}
          style={{ height: 108, borderRadius: 12, overflow: 'hidden', border: '1px solid var(--divider)', cursor: 'pointer', position: 'relative', background: 'var(--pistachio-card)' }}
        >
          <svg viewBox="0 0 380 110" style={{ width: '100%', height: '100%', display: 'block' }}>
            <rect width="380" height="110" fill="var(--pistachio-card)" />
            <rect x="20" y="14" width="76" height="40" rx="4" fill="var(--sage-card)" />
            <rect x="114" y="10" width="84" height="44" rx="4" fill="var(--green-tint)" />
            <rect x="218" y="14" width="90" height="40" rx="4" fill="var(--sage-card)" />
            <path d="M0 64 Q140 54 240 66 T380 54" stroke="var(--surface)" strokeWidth="6" fill="none" />
            <path d="M196 0 Q206 50 188 110" stroke="var(--sky-card)" strokeWidth="5" fill="none" />
            <polygon points="88,42 146,34 162,76 102,86" fill="rgba(0,135,90,0.18)" stroke="#00875A" strokeWidth="2" />
          </svg>
          <div style={{ position: 'absolute', bottom: 8, left: 10, background: 'var(--surface)', border: '1px solid var(--border)', borderRadius: 8, padding: '3px 9px', fontSize: 11.5, fontWeight: 600 }}>
            {savedFarms.length > 0 ? `${totalAreaBigha.toFixed(2)} ${t('बीघा सहेजा गया', 'Bigha saved')}` : t('GPS से खेत सीमा मापें', 'Measure boundary with GPS')}
          </div>
        </div>
        <div className="grid-2">
          <button onClick={() => onNavigate('map')} className="btn-reset ra-btn outline compact">
            <MapPin size={15} /> {t('नक्शा देखें', 'Open Map')}
          </button>
          <button onClick={() => onNavigate('map', { measure: true })} className="btn-reset ra-btn soft compact">
            <FarmBoundaryIcon size={15} /> {t('खेत नापें', 'Measure')}
          </button>
        </div>
      </section>

      {/* SECTION 9 — AI MODEL & FARMER ASSISTANT FEATURE CARD */}
      <section className="ra-card sky stack-xs">
        <div className="row-between">
          <div className="row" style={{ gap: 8 }}>
            <div style={{ width: 32, height: 32, borderRadius: 99, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Sparkles size={16} />
            </div>
            <div>
              <div className="ra-card-title" style={{ fontSize: 14.5 }}>{t('Ram Agro AI सलाहकार', 'Ram Agro AI Assistant')}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>
                {getNimConfig().apiKey ? 'NVIDIA NIM + ICAR FAQ' : t('ऑफ़लाइन KCC / ICAR AI मॉडल', 'Offline KCC / ICAR AI Model')}
              </div>
            </div>
          </div>
          <button onClick={() => onNavigate('agrigpt')} className="btn-reset ra-section-link">{t('चैट खोलें', 'Open AI')}</button>
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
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

        <div className="ra-search">
          <input
            value={aiQuery}
            onChange={(e) => setAiQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && sendQuickAi()}
            placeholder={t('खेती से जुड़ा सवाल पूछें...', 'Ask a farming question...')}
          />
          <button onClick={() => onNavigate('agrigpt')} className="btn-reset ra-icon-btn" style={{ minWidth: 34, minHeight: 34 }} aria-label="Voice">
            <Mic size={17} color="var(--text-2)" />
          </button>
          <button onClick={sendQuickAi} className="btn-reset" style={{ width: 34, height: 34, borderRadius: 9, background: 'var(--primary)', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Send">
            <Send size={15} />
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
          <button onClick={() => onNavigate('reports')} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left' }}>
            <FileText size={18} color="var(--primary)" />
            <div className="ra-card-title">{t('मेरी रिपोर्ट', 'My Reports')}</div>
            <div className="ra-meta">{t('स्कैन, टोकन व गणना', 'Scans, tokens & calcs')}</div>
          </button>
          <button onClick={() => onNavigate('schemes')} className="btn-reset ra-card stack-xs" style={{ textAlign: 'left' }}>
            <Landmark size={18} color="var(--primary)" />
            <div className="ra-card-title">{t('सरकारी योजनाएँ', 'Govt Schemes')}</div>
            <div className="ra-meta">{t('PM-KISAN, PMFBY, KCC', 'Official links')}</div>
          </button>
        </div>
        {articles.slice(0, 2).map((a) => (
          <button key={a.id} onClick={() => onNavigate('articles', { openId: a.id })} className="btn-reset ra-card row-between" style={{ textAlign: 'left' }}>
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
