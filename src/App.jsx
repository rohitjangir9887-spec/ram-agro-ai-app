import React, { useEffect, useRef, useState } from 'react';
import {
  IconHome,
  IconCommunity,
  IconScanFrame,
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
import MarketStoreScreen from './screens/MarketStoreScreen';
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
  soilMoisture: null,
  condition: 'साफ़ आसमान',
  maxTemp: 23,
  minTemp: 11,
  sunset: '—',
  sprayOk: true,
  forecast: [
    { day: 'गुरु', max: 26, min: 11, rainProb: 0, icon: '🌫️' },
    { day: 'शुक्र', max: 26, min: 12, rainProb: 0, icon: '🌫️' },
    { day: 'शनि', max: 24, min: 10, rainProb: 35, icon: '🌧️' },
    { day: 'रवि', max: 23, min: 9, rainProb: 10, icon: '🌫️' },
    { day: 'सोम', max: 19, min: 8, rainProb: 0, icon: '☀️' },
    { day: 'मंगल', max: 22, min: 9, rainProb: 0, icon: '☀️' },
  ],
  source: 'MET Norway (api.met.no)',
};

export default function App() {
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem('ram_agro_onboarded') === '1');
  const [lang, setLang] = useState(() => localStorage.getItem('ram_agro_lang') || 'en');
  const [farmerName, setFarmerName] = useState(() => localStorage.getItem('ram_agro_farmer_name') || 'रोहित');
  const [screen, setScreen] = useState('home');
  const [screenMeta, setScreenMeta] = useState({});
  const [coords, setCoords] = useState({ lat: 26.9124, lng: 75.7873 });
  const [locationName, setLocationName] = useState('Jaipur, RJ');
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
  const [cart, setCart] = useState({});
  const [toast, setToast] = useState('');
  const homeUploadRef = useRef(null);
  const toastTimerRef = useRef(null);
  const mainRef = useRef(null);

  const showToast = (msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2500);
  };

  const handleAddToCart = (product) => {
    setCart((prev) => ({ ...prev, [product.id]: (prev[product.id] || 0) + 1 }));
    showToast(lang === 'hi' ? `${product.brand} सूची में जुड़ा` : `Added ${product.brand}`);
  };

  const handleDecCart = (id) => {
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] || 0) <= 1) delete next[id];
      else next[id] -= 1;
      return next;
    });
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

  const navigate = (target, meta = {}) => {
    setScreenMeta(meta);
    setScreen(target);
    if (mainRef.current) mainRef.current.scrollTop = 0;
    window.scrollTo(0, 0);
  };

  const openScanner = (mode = 'disease', initialImage = '') => navigate('scanner', { mode, initialImage });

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
  const showFloatingFaq = screen === 'home';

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

        {(screen === 'bazaar' || screen === 'mandi') && (
          <MarketStoreScreen
            key={screenMeta.tab || screen}
            lang={lang}
            initialTab={screenMeta.tab || (screen === 'mandi' ? 'mandi' : 'mandi')}
            mandiItems={mandi.items}
            mandiSource={mandi.source}
            products={products}
            dealers={dealers}
            cart={cart}
            onAddToCart={handleAddToCart}
            onDecCart={handleDecCart}
            onOpenProfile={() => navigate('profile')}
          />
        )}

        {screen === 'weather' && (
          <WeatherScreen lang={lang} locationName={locationName} weather={weather} onBack={() => navigate('home')} onShowToast={showToast} />
        )}

        {screen === 'grain' && (
          <GrainCalcScreen lang={lang} coords={coords} weather={weather} onBack={() => navigate('home')} onShowToast={showToast} />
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
          <TokenScreen lang={lang} farmerName={farmerName} prefill={screenMeta.prefill} onBack={() => navigate('home')} onShowToast={showToast} />
        )}

        {screen === 'community' && (
          <CommunityScreen lang={lang} farmerName={farmerName} locationName={locationName} posts={posts} setPosts={setPosts} onShowToast={showToast} />
        )}

        {screen === 'agrigpt' && (
          <AgriGptScreen lang={lang} locationName={locationName} initialQuestion={screenMeta.question || ''} onBack={() => navigate('home')} onShowToast={showToast} />
        )}

        {screen === 'reports' && (
          <ReportsScreen lang={lang} reports={reports} onOpenReport={(r) => { setActiveReport(r); navigate('report'); }} />
        )}

        {screen === 'dealers' && <DealersScreen lang={lang} dealers={dealers} onBack={() => navigate('home')} />}
        {screen === 'schemes' && <SchemesScreen lang={lang} schemes={schemes} onBack={() => navigate('home')} />}
        {screen === 'articles' && <ArticlesScreen lang={lang} articles={articles} onBack={() => navigate('home')} />}
        {screen === 'profile' && (
          <ProfileScreen lang={lang} farmerName={farmerName} setFarmerName={setFarmerName} health={health} onBack={() => navigate('home')} onRefreshHealth={refreshHealth} onShowToast={showToast} />
        )}
      </main>

      {screen === 'scanner' && (
        <ScannerScreen
          lang={lang}
          initialMode={screenMeta.mode || 'disease'}
          initialImage={screenMeta.initialImage || ''}
          locationName={locationName}
          onClose={() => navigate('home')}
          onShowToast={showToast}
          onResult={(rep) => { setActiveReport(rep); navigate('report'); }}
        />
      )}

      {(screen === 'bazaar' || screen === 'mandi') && (() => {
        let count = 0;
        let total = 0;
        const lines = [];
        for (const [id, qty] of Object.entries(cart)) {
          const item = (products || []).find((p) => p.id === id);
          if (!item) continue;
          count += qty;
          total += item.price * qty;
          lines.push(`${item.name} × ${qty} (₹${item.price * qty})`);
        }
        if (!count) return null;
        const orderOnWhatsApp = () => {
          const msg = `नमस्ते, मुझे Ram Agro बाज़ार से इन उत्पादों की उपलब्धता/दाम चाहिए:\n${lines.join('\n')}\nकुल अनुमानित: ₹${total}`;
          window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
        };
        return (
          <div className="flat-cart-bar">
            <span>
              {count} {lang === 'hi' ? 'उत्पाद' : count === 1 ? 'item' : 'items'} · ₹{total.toLocaleString('en-IN')}
            </span>
            <button onClick={orderOnWhatsApp} className="flat-btn" style={{ color: '#FFFFFF', fontWeight: 700, fontSize: 13 }}>
              {lang === 'hi' ? 'ऑर्डर पूछताछ ›' : 'Order Inquiry ›'}
            </button>
          </div>
        );
      })()}

      {/* Standard Flat Android Material 3 Bottom Nav Bar (exact mockup!) */}
      {!hideDock && (
        <nav className="m3-bottom-nav" aria-label="Primary navigation">
          <button onClick={() => navigate('home')} className={`m3-nav-item ${screen === 'home' ? 'active' : ''}`}>
            <span className="m3-nav-pill"><IconHome size={20} filled={screen === 'home'} /></span>
            <span>{lang === 'hi' ? 'होम' : 'Home'}</span>
          </button>
          <button onClick={() => navigate('community')} className={`m3-nav-item ${screen === 'community' ? 'active' : ''}`}>
            <span className="m3-nav-pill"><IconCommunity size={20} /></span>
            <span>{lang === 'hi' ? 'समुदाय' : 'Community'}</span>
          </button>
          <button onClick={() => openScanner('disease')} className={`m3-nav-item ${screen === 'scanner' ? 'active' : ''}`}>
            <span className="m3-nav-pill"><IconScanFrame size={20} /></span>
            <span>{lang === 'hi' ? 'स्कैन' : 'Scan'}</span>
          </button>
          <button onClick={() => navigate('bazaar', { tab: 'mandi' })} className={`m3-nav-item ${screen === 'bazaar' || screen === 'mandi' ? 'active' : ''}`}>
            <span className="m3-nav-pill"><IconShop size={20} filled={screen === 'bazaar' || screen === 'mandi'} /></span>
            <span>{lang === 'hi' ? 'बाज़ार' : 'Bazaar'}</span>
          </button>
          <button onClick={() => navigate('reports')} className={`m3-nav-item ${screen === 'reports' ? 'active' : ''}`}>
            <span className="m3-nav-pill"><IconReports size={20} /></span>
            <span>{lang === 'hi' ? 'रिपोर्ट' : 'Reports'}</span>
          </button>
        </nav>
      )}

      <input ref={homeUploadRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleHomeUpload} />
      {toast && <div className="toast">{toast}</div>}
    </div>
  );
}
