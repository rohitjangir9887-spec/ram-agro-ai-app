import React, { useEffect, useRef, useState } from 'react';
import {
  IconHome,
  IconCommunity,
  IconCamera,
  IconShop,
  IconReports,
  IconBot,
} from './components/Icons';
import Onboarding from './screens/Onboarding';
import HomeScreen from './screens/HomeScreen';
import WeatherScreen from './screens/WeatherScreen';
import ScannerScreen from './screens/ScannerScreen';
import ReportScreen from './screens/ReportScreen';
import LiveMapScreen from './screens/LiveMapScreen';
import CalculatorScreen from './screens/CalculatorScreen';
import TokenScreen from './screens/TokenScreen';
import BazaarScreen from './screens/BazaarScreen';
import MandiScreen from './screens/MandiScreen';
import CommunityScreen from './screens/CommunityScreen';
import AgriGptScreen from './screens/AgriGptScreen';
import ReportsScreen from './screens/ReportsScreen';
import GrainCalcScreen from './screens/GrainCalcScreen';
import { DealersScreen, SchemesScreen, ArticlesScreen, ProfileScreen } from './screens/ExtraScreens';
import {
  OFFLINE_MANDI,
  OFFLINE_PRODUCTS,
  OFFLINE_DEALERS,
  OFFLINE_SCHEMES,
  OFFLINE_ARTICLES,
  OFFLINE_INITIAL_REPORTS,
  OFFLINE_INITIAL_POSTS,
} from './data/agriData';
import {
  reverseGeocode,
  checkBackendHealth,
  fetchWithFallback,
  postJson,
} from './services/api';
import { fetchZeroCostWeather } from './services/zeroCostApis';
import { ensureFaqSeeded } from './db/offlineDb';

const DEFAULT_WEATHER = {
  temp: 22,
  feelsLike: 21,
  humidity: 48,
  wind: 8,
  rainMm: 0,
  rainProb: 8,
  soilMoisture: 14,
  condition: 'साफ़ आसमान',
  maxTemp: 23,
  minTemp: 11,
  sunset: '17:41',
  sprayOk: true,
  forecast: [
    { day: 'गुरु', max: 26, min: 11, rainProb: 0, icon: '🌫️' },
    { day: 'शुक्र', max: 26, min: 12, rainProb: 0, icon: '🌫️' },
    { day: 'शनि', max: 24, min: 10, rainProb: 35, icon: '🌧️' },
    { day: 'रवि', max: 23, min: 9, rainProb: 10, icon: '🌫️' },
    { day: 'सोम', max: 19, min: 8, rainProb: 0, icon: '☀️' },
    { day: 'मंगल', max: 22, min: 9, rainProb: 0, icon: '☀️' },
  ],
};

export default function App() {
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem('ram_agro_onboarded') === '1');
  const [lang, setLang] = useState(() => localStorage.getItem('ram_agro_lang') || 'hi');
  const [farmerName, setFarmerName] = useState(() => localStorage.getItem('ram_agro_farmer_name') || 'रोहित');
  const [screen, setScreen] = useState('home');
  const [screenMeta, setScreenMeta] = useState({});
  const [coords, setCoords] = useState({ lat: 26.9124, lng: 75.7873 }); // Jaipur, RJ default
  const [locationName, setLocationName] = useState('जयपुर, राजस्थान');
  const [weather, setWeather] = useState(DEFAULT_WEATHER);
  const [health, setHealth] = useState(null);

  const [reports, setReports] = useState(() => {
    try { return JSON.parse(localStorage.getItem('ram_agro_reports')) || OFFLINE_INITIAL_REPORTS; } catch { return OFFLINE_INITIAL_REPORTS; }
  });
  const [posts, setPosts] = useState(OFFLINE_INITIAL_POSTS);
  const [mandi, setMandi] = useState({ items: OFFLINE_MANDI, source: 'cached' });
  const [products, setProducts] = useState(OFFLINE_PRODUCTS);
  const [dealers, setDealers] = useState(OFFLINE_DEALERS);
  const [schemes, setSchemes] = useState(OFFLINE_SCHEMES);
  const [articles, setArticles] = useState(OFFLINE_ARTICLES);
  const [activeReport, setActiveReport] = useState(null);
  const [toast, setToast] = useState('');
  const homeUploadRef = useRef(null);
  const toastTimerRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2600);
  };

  const toggleLang = () => {
    const next = lang === 'hi' ? 'en' : 'hi';
    setLang(next);
    localStorage.setItem('ram_agro_lang', next);
  };

  const refreshHealth = () => checkBackendHealth().then((h) => h && setHealth(h));

  const requestLocation = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setCoords(next);
        reverseGeocode(next.lat, next.lng, lang).then((name) => name && setLocationName(name));
      },
      () => {},
      { timeout: 6000 }
    );
  };

  // Load ₹0-first MET Norway (fallback Open-Meteo) weather
  useEffect(() => {
    fetchZeroCostWeather(coords.lat, coords.lng, lang).then(setWeather).catch(() => {});
  }, [coords.lat, coords.lng, lang]);

  useEffect(() => {
    ensureFaqSeeded().catch(() => {});
    refreshHealth();
    fetchWithFallback('/api/mandi', OFFLINE_MANDI).then((j) => setMandi({ items: j.items, source: j.source }));
    fetchWithFallback('/api/marketplace', OFFLINE_PRODUCTS).then((j) => setProducts(j.items));
    fetchWithFallback('/api/dealers', OFFLINE_DEALERS).then((j) => setDealers(j.items));
    fetchWithFallback('/api/schemes', OFFLINE_SCHEMES).then((j) => setSchemes(j.items));
    fetchWithFallback('/api/articles', OFFLINE_ARTICLES).then((j) => setArticles(j.items));
    fetchWithFallback('/api/community', OFFLINE_INITIAL_POSTS).then((j) => setPosts(j.items));
    fetchWithFallback('/api/reports', OFFLINE_INITIAL_REPORTS).then((j) => {
      if (j.items?.length) setReports(j.items);
    });
  }, []);

  useEffect(() => {
    try { localStorage.setItem('ram_agro_reports', JSON.stringify(reports.slice(0, 30))); } catch {}
  }, [reports]);

  const mainRef = useRef(null);

  const navigate = (target, meta = {}) => {
    setScreenMeta(meta);
    setScreen(target);
    if (mainRef.current) mainRef.current.scrollTop = 0;
    window.scrollTo(0, 0);
  };

  const openScanner = (mode = 'disease', initialImage = '') => {
    navigate('scanner', { mode, initialImage });
  };

  const handleHomeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => openScanner('disease', reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveReport = async (rep) => {
    const saved = { ...rep, id: rep.id || 'rep_' + Date.now(), createdAt: new Date().toISOString() };
    setReports((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
    await postJson('/api/reports', saved);
    showToast(lang === 'hi' ? 'रिपोर्ट सेव हो गई ✓' : 'Report saved ✓');
  };

  if (!onboarded) {
    return (
      <div className="app-shell">
        <Onboarding
          lang={lang}
          onRequestLocation={requestLocation}
          onComplete={() => {
            localStorage.setItem('ram_agro_onboarded', '1');
            setOnboarded(true);
          }}
        />
      </div>
    );
  }

  const hideDock = screen === 'scanner';
  const showFloatingGpt = !['scanner', 'agrigpt', 'map'].includes(screen);

  return (
    <div className="app-shell">
      <main ref={mainRef} className={`screen-scroll ${screen === 'map' || screen === 'agrigpt' ? 'no-pad' : ''}`}>
        {screen === 'home' && (
          <HomeScreen
            lang={lang}
            onToggleLang={toggleLang}
            farmerName={farmerName}
            locationName={locationName}
            weather={weather}
            mandiItems={mandi.items}
            onNavigate={navigate}
            onOpenScanner={(m) => openScanner(m)}
            onUploadPhoto={() => homeUploadRef.current?.click()}
            onShowToast={showToast}
          />
        )}

        {screen === 'weather' && (
          <WeatherScreen
            lang={lang}
            locationName={locationName}
            weather={weather}
            onBack={() => navigate('home')}
            onShowToast={showToast}
          />
        )}

        {screen === 'grain' && (
          <GrainCalcScreen
            lang={lang}
            coords={coords}
            weather={weather}
            onBack={() => navigate('home')}
            onShowToast={showToast}
          />
        )}

        {screen === 'report' && (
          <ReportScreen
            lang={lang}
            report={activeReport}
            onBack={() => navigate('home')}
            onSave={handleSaveReport}
            onAskGpt={(topic) => navigate('agrigpt', { question: `${topic} का सही इलाज व 15L टंकी की मात्रा बताएँ?` })}
          />
        )}

        {screen === 'map' && (
          <LiveMapScreen
            lang={lang}
            coords={coords}
            initialMeasure={!!screenMeta.measure}
            onBack={() => navigate('home')}
            onUseAreaForCalc={(areaBigha) => navigate('calculator', { area: areaBigha })}
            onShowToast={showToast}
          />
        )}

        {screen === 'calculator' && (
          <CalculatorScreen
            lang={lang}
            initialArea={screenMeta.area || 1.0}
            onBack={() => navigate('home')}
            onOpenMeasure={() => navigate('map', { measure: true })}
            onBookToken={(prefill) => navigate('token', { prefill })}
          />
        )}

        {screen === 'token' && (
          <TokenScreen
            lang={lang}
            farmerName={farmerName}
            prefill={screenMeta.prefill}
            onBack={() => navigate('home')}
            onShowToast={showToast}
          />
        )}

        {screen === 'bazaar' && (
          <BazaarScreen lang={lang} products={products} onShowToast={showToast} />
        )}

        {screen === 'mandi' && (
          <MandiScreen lang={lang} items={mandi.items} source={mandi.source} onBack={() => navigate('home')} />
        )}

        {screen === 'community' && (
          <CommunityScreen
            lang={lang}
            farmerName={farmerName}
            locationName={locationName}
            posts={posts}
            setPosts={setPosts}
            onShowToast={showToast}
          />
        )}

        {screen === 'agrigpt' && (
          <AgriGptScreen
            lang={lang}
            locationName={locationName}
            initialQuestion={screenMeta.question || ''}
            onBack={() => navigate('home')}
            onShowToast={showToast}
          />
        )}

        {screen === 'reports' && (
          <ReportsScreen
            lang={lang}
            reports={reports}
            onOpenReport={(r) => { setActiveReport(r); navigate('report'); }}
          />
        )}

        {screen === 'dealers' && <DealersScreen lang={lang} dealers={dealers} onBack={() => navigate('home')} />}
        {screen === 'schemes' && <SchemesScreen lang={lang} schemes={schemes} onBack={() => navigate('home')} />}
        {screen === 'articles' && <ArticlesScreen lang={lang} articles={articles} onBack={() => navigate('home')} />}
        {screen === 'profile' && (
          <ProfileScreen
            lang={lang}
            farmerName={farmerName}
            setFarmerName={setFarmerName}
            health={health}
            onBack={() => navigate('home')}
            onRefreshHealth={refreshHealth}
            onShowToast={showToast}
          />
        )}
      </main>

      {/* Fullscreen Camera Scanner */}
      {screen === 'scanner' && (
        <ScannerScreen
          lang={lang}
          initialMode={screenMeta.mode || 'disease'}
          initialImage={screenMeta.initialImage || ''}
          locationName={locationName}
          onClose={() => navigate('home')}
          onShowToast={showToast}
          onResult={(rep) => {
            setActiveReport(rep);
            navigate('report');
          }}
        />
      )}

      {/* Floating Offline KCC / ICAR FAQ Button */}
      {showFloatingGpt && (
        <button
          onClick={() => navigate('agrigpt')}
          className="floating-gpt chat-bob spring-btn"
          aria-label="Open Certified KCC/ICAR FAQ"
          title="KCC / ICAR ऑफ़लाइन FAQ"
        >
          <IconBot size={26} />
        </button>
      )}

      {/* Floating Pill Bottom Navigation Dock */}
      {!hideDock && (
        <nav className="bottom-dock" aria-label="Primary navigation">
          <button onClick={() => navigate('home')} className={`dock-item ${screen === 'home' ? 'active' : ''}`}>
            <IconHome />
            <span>{lang === 'hi' ? 'होम' : 'Home'}</span>
          </button>
          <button onClick={() => navigate('community')} className={`dock-item ${screen === 'community' ? 'active' : ''}`}>
            <IconCommunity />
            <span>{lang === 'hi' ? 'समुदाय' : 'Feed'}</span>
          </button>
          <button onClick={() => openScanner('disease')} className="dock-fab spring-btn" aria-label="Scan plant">
            <IconCamera size={27} />
          </button>
          <button onClick={() => navigate('bazaar')} className={`dock-item ${screen === 'bazaar' ? 'active' : ''}`}>
            <IconShop />
            <span>{lang === 'hi' ? 'बाज़ार' : 'Shop'}</span>
          </button>
          <button onClick={() => navigate('reports')} className={`dock-item ${screen === 'reports' ? 'active' : ''}`}>
            <IconReports />
            <span>{lang === 'hi' ? 'रिपोर्ट' : 'Reports'}</span>
          </button>
        </nav>
      )}

      {/* Hidden Gallery Upload Picker from Home */}
      <input ref={homeUploadRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleHomeUpload} />

      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
