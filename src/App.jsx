import React, { useCallback, useEffect, useRef, useState, lazy, Suspense } from 'react';
import { BottomNavigation, OfflineBanner } from './components/ui/UiKit';
import Onboarding from './screens/Onboarding';
import HomeScreen from './screens/HomeScreen';
import WeatherScreen from './screens/WeatherScreen';
const ScannerScreen=lazy(()=>import('./screens/ScannerScreen'));
import ReportScreen from './screens/ReportScreen';
const LiveMapScreen=lazy(()=>import('./screens/LiveMapScreen'));
import MyFarmsScreen from './screens/MyFarmsScreen';
import CalculatorScreen from './screens/CalculatorScreen';
import TokenScreen from './screens/TokenScreen';
import MarketStoreScreen from './screens/MarketStoreScreen';
import AdminScreen from './screens/AdminScreen';
import { FileText, Bell, Leaf } from 'lucide-react';
const AgriGptScreen=lazy(()=>import('./screens/AgriGptScreen'));
import ReportsScreen from './screens/ReportsScreen';
import GrainCalcScreen from './screens/GrainCalcScreen';
import { DealersScreen, SchemesScreen, ArticlesScreen, ProfileScreen } from './screens/ExtraScreens';
import { NotificationsScreen, GlobalSearchScreen, AllServicesScreen } from './screens/UtilityScreens';
const NaturalFarmingScreen=lazy(()=>import('./screens/NaturalFarmingScreen'));
import {
  OFFLINE_MANDI,
  OFFLINE_PRODUCTS,
  OFFLINE_DEALERS,
  OFFLINE_SCHEMES,
  OFFLINE_ARTICLES,
  OFFLINE_INITIAL_REPORTS,
} from './data/agriData';
import {
  reverseGeocode,
  checkBackendHealth,
  fetchWithFallback,
  postJson,
} from './services/api';
import { fetchZeroCostWeather } from './services/zeroCostApis';
import { db, ensureFaqSeeded } from './db/offlineDb';

const DEFAULT_WEATHER = {temp:'—',feelsLike:'—',humidity:'—',wind:'—',rainMm:'—',rainProb:'—',soilMoisture:null,condition:'मौसम उपलब्ध नहीं',maxTemp:'—',minTemp:'—',sunrise:'—',sunset:'—',sprayOk:false,forecast:[],source:'Unavailable',live:false};

class ScreenErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidUpdate(prevProps) { if (prevProps.screenKey !== this.props.screenKey && this.state.error) this.setState({ error: null }); }
  render() {
    if (this.state.error) {
      return (
        <div className="ra-card stack-sm" style={{ margin: 16 }}>
          <div className="ra-card-title" style={{ color: 'var(--error)' }}>Screen Error</div>
          <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap', color: 'var(--text-2)' }}>{String(this.state.error?.message || this.state.error)}</pre>
          <button onClick={() => { this.setState({ error: null }); this.props.onReset?.(); }} className="btn-reset ra-btn primary compact">होम पर जाएँ</button>
        </div>
      );
    }
    return this.props.children;
  }
}

export default function App() {
  const [onboarded, setOnboarded] = useState(() => localStorage.getItem('ram_agro_onboarded') === '1');
  const [lang, setLang] = useState(() => localStorage.getItem('ram_agro_lang') || 'hi');
  const [farmerName, setFarmerName] = useState(() => localStorage.getItem('ram_agro_farmer_name') || '');
  const [screen, setScreen] = useState('home');
  const [screenMeta, setScreenMeta] = useState({});
  const [coords, setCoords] = useState({ lat: null, lng: null });
  const [locationName, setLocationName] = useState('');
  const [weather, setWeather] = useState(DEFAULT_WEATHER);
  const [health, setHealth] = useState(null);
  const [isOnline, setIsOnline] = useState(() => (typeof navigator !== 'undefined' ? navigator.onLine : true));

  const [savedFarms, setSavedFarms] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [reports, setReports] = useState(() => {
    try {
      return (JSON.parse(localStorage.getItem('ram_agro_reports')) || []).filter(r => r.source && !/demo|offline_icar|reference/i.test(r.source));
    } catch {
      return OFFLINE_INITIAL_REPORTS;
    }
  });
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
  const historyRef = useRef([]);

  const showToast = useCallback((msg) => {
    setToast(msg);
    clearTimeout(toastTimerRef.current);
    toastTimerRef.current = setTimeout(() => setToast(''), 2600);
  }, []);

  const refreshFarms = useCallback(async () => {
    try {
      const list = await db.farms.orderBy('id').reverse().toArray();
      setSavedFarms(list);
    } catch {}
  }, []);

  const refreshUnread = useCallback(async () => {
    try {
      const cnt = await db.notifications.where('read').equals(0).count();
      setUnreadCount(cnt);
    } catch {}
  }, []);

  const handleSetLang = (next) => {
    setLang(next);
    localStorage.setItem('ram_agro_lang', next);
  };

  const toggleLang = () => handleSetLang(lang === 'hi' ? 'en' : 'hi');

  const handleSaveFarmerName = (val) => {
    setFarmerName(val);
    localStorage.setItem('ram_agro_farmer_name', val);
  };

  const handleAddToCart = (product) => {
    setCart((prev) => ({ ...prev, [product.id]: (prev[product.id] || 0) + 1 }));
    showToast(lang === 'en' ? `Added ${product.brand}` : `${product.brand} सूची में जुड़ा`);
  };

  const handleDecCart = (id) => {
    setCart((prev) => {
      const next = { ...prev };
      if ((next[id] || 0) <= 1) delete next[id];
      else next[id] -= 1;
      return next;
    });
  };

  const refreshHealth = () => checkBackendHealth().then((h) => h && setHealth(h));

  const loadWeather = useCallback(
    async (lat, lng, showFeedback = false) => {
      try {
        if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;
        const w = await fetchZeroCostWeather(lat, lng, lang);
        setWeather(w);
        if (showFeedback) {
          showToast(lang === 'en' ? 'Weather updated' : 'मौसम अपडेट हो गया');
        }
      } catch {
        setWeather(DEFAULT_WEATHER);
        if (showFeedback) {
          showToast(lang === 'en' ? 'Weather unavailable' : 'मौसम उपलब्ध नहीं');
        }
      }
    },
    [lang, showToast]
  );

  const requestLocation = useCallback(() => {
    if (!navigator.geolocation) {
      showToast(lang === 'en' ? 'GPS not supported on this device' : 'इस फ़ोन में GPS उपलब्ध नहीं है');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const next = { lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy };
        setCoords(next);
        setLocationName(next.lat.toFixed(4)+', '+next.lng.toFixed(4));
        reverseGeocode(next.lat, next.lng, lang).then((name) => name && setLocationName(name));
        showToast(lang === 'en' ? 'Location updated' : 'लोकेशन अपडेट हो गई');
      },
      () => {
        showToast(lang === 'en' ? 'Location permission denied' : 'लोकेशन अनुमति नहीं मिली');
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [lang, showToast]);

  const handleSearchLocation = async (query) => {
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
      const res = await fetch(url);
      if (!res.ok) throw new Error('search failed');
      const data = await res.json();
      if (!data?.length) {
        showToast(lang === 'en' ? 'Place not found' : 'स्थान नहीं मिला');
        return;
      }
      const item = data[0];
      const lat = Number(item.lat);
      const lng = Number(item.lon);
      const shortName = item.display_name ? item.display_name.split(',').slice(0, 2).join(', ') : query;
      setCoords({ lat, lng });
      setLocationName(shortName);
      loadWeather(lat, lng, true);
    } catch {
      showToast(lang === 'en' ? 'Location search unavailable offline' : 'ऑफ़लाइन में स्थान खोज उपलब्ध नहीं');
    }
  };

  useEffect(() => { if (onboarded && navigator.permissions) navigator.permissions.query({name:'geolocation'}).then(p=>{if(p.state==='granted') requestLocation()}).catch(()=>{}); }, [onboarded]);
  useEffect(() => {
    loadWeather(coords.lat, coords.lng, false);
  }, [coords.lat, coords.lng, lang, loadWeather]);

  useEffect(() => {
    const goOn = () => setIsOnline(true);
    const goOff = () => setIsOnline(false);
    window.addEventListener('online', goOn);
    window.addEventListener('offline', goOff);
    return () => {
      window.removeEventListener('online', goOn);
      window.removeEventListener('offline', goOff);
    };
  }, []);

  useEffect(() => {
    ensureFaqSeeded()
      .then(() => refreshUnread())
      .catch(() => {});
    refreshFarms();
    db.reports.toArray().then(rows=>setReports(prev=>Array.from(new Map([...prev,...rows.filter(r=>r.source&&!/demo|offline_icar|reference/i.test(r.source))].map(r=>[r.id,r])).values()))).catch(()=>{});
    refreshHealth();
    fetchWithFallback('/api/mandi', OFFLINE_MANDI).then((j) => setMandi({ items: j.source === 'data.gov.in' ? j.items : [], source: j.source }));
    fetchWithFallback('/api/marketplace', OFFLINE_PRODUCTS).then((j) => setProducts(j.items.filter(p=>!/^p\d+$/.test(p.id))));
    fetchWithFallback('/api/dealers', OFFLINE_DEALERS).then((j) => setDealers(j.items.filter(p=>!/^d\d+$/.test(p.id))));
    fetchWithFallback('/api/schemes', OFFLINE_SCHEMES).then((j) => setSchemes(OFFLINE_SCHEMES));
    fetchWithFallback('/api/articles', OFFLINE_ARTICLES).then((j) => setArticles(j.items.filter(p=>!/^a\d+$/.test(p.id))));
  }, [refreshFarms, refreshUnread]);

  useEffect(() => {
    try {
      localStorage.setItem('ram_agro_reports', JSON.stringify(reports.slice(0, 30).map(({imageUrl,...r})=>r)));
    } catch {}
  }, [reports]);

  const navigate = useCallback(
    (target, meta = {}) => {
      if (target !== screen && screen !== 'scanner') {
        historyRef.current = [...historyRef.current.slice(-12), { screen, meta: screenMeta }];
      }
      if (target === 'home' || target === 'farms') {
        refreshFarms();
        refreshUnread();
      }
      setScreenMeta(meta);
      setScreen(target);
      if (mainRef.current) mainRef.current.scrollTop = 0;
      window.scrollTo(0, 0);
    },
    [screen, screenMeta, refreshFarms, refreshUnread]
  );

  const goBack = useCallback(() => {
    const prev = historyRef.current.pop();
    if (prev && prev.screen && prev.screen !== screen) {
      if (prev.screen === 'home' || prev.screen === 'farms') {
        refreshFarms();
        refreshUnread();
      }
      setScreenMeta(prev.meta || {});
      setScreen(prev.screen);
    } else {
      navigate('home');
    }
    if (mainRef.current) mainRef.current.scrollTop = 0;
    window.scrollTo(0, 0);
  }, [screen, navigate, refreshFarms, refreshUnread]);

  // Support Android hardware/browser back button cleanly
  useEffect(() => {
    const onPop = () => {
      if (screen !== 'home') goBack();
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [screen, goBack]);

  const openScanner = (mode = 'auto', initialImage = '') => navigate('scanner', { mode, initialImage });

  const handleHomeUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => openScanner('auto', reader.result);
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSaveReport = async (rep) => {
    const saved = { ...rep, id: rep.id || 'rep_' + Date.now(), createdAt: new Date().toISOString() };
    setReports((prev) => [saved, ...prev.filter((r) => r.id !== saved.id)]);
    try {
      await db.reports.put({
        ...saved,
        crop: saved.crop || '',
        category: saved.category || 'disease',
        diseaseName: saved.diseaseName || '',
        severity: saved.severity || 'moderate',
        createdAt: saved.createdAt,
      });
    } catch {}
    // Personal reports stay on the device.
    showToast(lang === 'en' ? 'Report saved offline' : 'रिपोर्ट सेव हो गई');
  };

  const handleDeleteReport = (id) => {
    setReports((prev) => prev.filter((r) => r.id !== id));
    db.reports.delete(id).catch(()=>{});
    showToast(lang === 'en' ? 'Report deleted' : 'रिपोर्ट हटाई गई');
  };

  if (!onboarded) {
    return (
      <div className="app-shell">
        <Onboarding
          lang={lang}
          onSetLang={handleSetLang}
          farmerName={farmerName}
          onSaveName={handleSaveFarmerName}
          onRequestLocation={requestLocation}
          onComplete={() => {
            localStorage.setItem('ram_agro_onboarded', '1');
            setOnboarded(true);
            refreshFarms();
            refreshUnread();
          }}
        />
        {toast && <div className="ra-toast">{toast}</div>}
      </div>
    );
  }

  const hideDock = screen === 'scanner';

  return (
    <div className="app-shell">
      {!isOnline && <OfflineBanner lang={lang} />}

      {screen !== 'scanner' && screen !== 'home' && screen !== 'agrigpt' && <div className="premium-topbar"><span><Leaf size={19}/> Ram Agro <b>AI</b></span><button className="btn-reset" onClick={()=>navigate('reports')} aria-label="Reports"><FileText size={20}/></button><button className="btn-reset" onClick={()=>navigate('notifications')} aria-label="Notifications"><Bell size={20}/></button></div>}
      <Suspense fallback={<div className="ra-card" role="status">{lang==='en'?'Loading…':'लोड हो रहा है…'}</div>}><main ref={mainRef} className={`screen-scroll ${screen === 'map' || screen === 'agrigpt' ? 'no-pad' : ''}`}>
        <ScreenErrorBoundary screenKey={screen} onReset={() => navigate('home')}>
        {screen === 'home' && (
          <HomeScreen
            lang={lang}
            onRequestLocation={requestLocation}
            onToggleLang={toggleLang}
            farmerName={farmerName}
            locationName={locationName}
            weather={weather}
            savedFarms={savedFarms}
            mandiItems={mandi.items}
            mandiSource={mandi.source}
            articles={articles}
            unreadCount={unreadCount}
            onNavigate={navigate}
            onOpenScanner={(m) => openScanner(m)}
            onUploadPhoto={() => homeUploadRef.current?.click()}
            onRefreshWeather={() => Number.isFinite(coords.lat) ? loadWeather(coords.lat, coords.lng, true) : requestLocation()}
            onShowToast={showToast}
          />
        )}

        {screen === 'natural' && <NaturalFarmingScreen lang={lang} onBack={goBack} />}

        {(screen === 'bazaar' || screen === 'mandi') && (
          <MarketStoreScreen
            key={screenMeta.tab || screen}
            lang={lang}
            initialTab={screenMeta.tab || 'mandi'}
            mandiItems={mandi.items}
            mandiSource={mandi.source}
            products={products}
            dealers={dealers}
            cart={cart}
            onAddToCart={handleAddToCart}
            onDecCart={handleDecCart}
            onRefreshMandi={() => fetchWithFallback('/api/mandi', []).then(j=>setMandi({items:j.source==='data.gov.in'?j.items:[],source:j.source}))}
            onOpenProfile={() => navigate('profile')}
          />
        )}

        {screen === 'weather' && (
          <WeatherScreen
            lang={lang}
            locationName={locationName}
            weather={weather}
            onBack={goBack}
            onSearchLocation={handleSearchLocation}
            onShowToast={showToast}
          />
        )}

        {screen === 'farms' && (
          <MyFarmsScreen
            lang={lang}
            farms={savedFarms}
            setFarms={setSavedFarms}
            onBack={goBack}
            onOpenMapMeasure={() => navigate('map', { measure: true })}
            onOpenCalc={(area) => navigate('calculator', { area })}
            onShowToast={showToast}
          />
        )}

        {screen === 'grain' && (
          <GrainCalcScreen
            lang={lang}
            coords={coords}
            weather={weather}
            onBack={goBack}
            onShowToast={showToast}
          />
        )}

        {screen === 'report' && (
          <ReportScreen
            lang={lang}
            report={activeReport}
            onBack={goBack}
            onSave={handleSaveReport}
            onAskGpt={(topic) =>
              navigate('agrigpt', {
                question:
                  lang === 'en'
                    ? `How to manage ${topic} safely?`
                    : `${topic} का सही इलाज व 15L टंकी की मात्रा बताएँ?`,
              })
            }
            onScanAgain={() => openScanner(activeReport?.category || 'disease')}
          />
        )}

        {screen === 'map' && (
          <LiveMapScreen
            lang={lang}
            coords={coords}
            initialMeasure={!!screenMeta.measure}
            onOpenFarms={()=>navigate('farms')}
            onBack={goBack}
            onUseAreaForCalc={(areaBigha) => navigate('calculator', { area: areaBigha })}
            onShowToast={showToast}
          />
        )}

        {screen === 'calculator' && (
          <CalculatorScreen
            lang={lang}
            initialArea={screenMeta.area || 1.0}
            onBack={goBack}
            onOpenMeasure={() => navigate('map', { measure: true })}
            onBookToken={(prefill) => navigate('token', { prefill })}
            onShowToast={showToast}
          />
        )}

        {screen === 'token' && (
          <TokenScreen
            lang={lang}
            farmerName={farmerName || (lang === 'en' ? 'Farmer' : 'किसान')}
            dealers={dealers}
            prefill={screenMeta.prefill}
            onBack={goBack}
            onShowToast={showToast}
          />
        )}


        {screen === 'agrigpt' && (
          <AgriGptScreen
            lang={lang}
            initialQuestion={screenMeta.question || ''}
            onBack={goBack}
            onShowToast={showToast}
          />
        )}

        {screen === 'reports' && (
          <ReportsScreen
            lang={lang}
            reports={reports}
            onOpenReport={(r) => {
              setActiveReport(r);
              navigate('report');
            }}
            onDeleteReport={handleDeleteReport}
            onScan={()=>openScanner('auto')}
            onShowToast={showToast}
          />
        )}

        {screen === 'dealers' && <DealersScreen lang={lang} dealers={dealers} onBack={goBack} />}
        {screen === 'schemes' && <SchemesScreen lang={lang} schemes={schemes} onBack={goBack} onShowToast={showToast} />}
        {screen === 'articles' && (
          <ArticlesScreen lang={lang} articles={articles} initialOpenId={screenMeta.openId || null} onBack={goBack} />
        )}
        {screen === 'profile' && (
          <ProfileScreen
            lang={lang}
            onNavigate={navigate}
            onToggleLang={toggleLang}
            farmerName={farmerName}
            setFarmerName={handleSaveFarmerName}
            locationName={locationName}
            savedFarmsCount={savedFarms.length}
            reportsCount={reports.length}
            health={health}
            onBack={goBack}
            onRefreshHealth={()=>{refreshHealth();fetchWithFallback('/api/mandi',[]).then(j=>setMandi({items:j.source==='data.gov.in'?j.items:[],source:j.source}))}}
            onShowToast={showToast}
          />
        )}
        {screen === 'admin' && <AdminScreen lang={lang} onBack={goBack} />}
        {screen === 'notifications' && (
          <NotificationsScreen lang={lang} onBack={goBack} onMarkAllRead={refreshUnread} />
        )}
        {screen === 'search' && (
          <GlobalSearchScreen
            lang={lang}
            mandiItems={mandi.items}
            articles={articles}
            schemes={schemes}
            dealers={dealers}
            onNavigate={navigate}
            onBack={goBack}
          />
        )}
        {screen === 'services' && <AllServicesScreen lang={lang} onNavigate={navigate} onBack={goBack} />}
        </ScreenErrorBoundary>
      </main>

      {screen === 'scanner' && (
        <ScannerScreen
          lang={lang}
          initialMode={screenMeta.mode || 'auto'}
          initialImage={screenMeta.initialImage || ''}
          locationName={locationName}
          onClose={() => goBack()}
          onShowToast={showToast}
          onResult={(rep) => {
            setActiveReport({...rep,id:rep.id||('rep_'+Date.now())});
            navigate('report');
          }}
        />
      )}

</Suspense>
      {(screen === 'bazaar' || screen === 'mandi') &&
        (() => {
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
            <div className="ra-cart-bar">
              <span>
                {count} {lang === 'en' ? (count === 1 ? 'item' : 'items') : 'उत्पाद'} · ₹{total.toLocaleString('en-IN')}
              </span>
              <button onClick={orderOnWhatsApp} className="btn-reset" style={{ color: 'inherit', fontWeight: 700, fontSize: 13 }}>
                {lang === 'en' ? 'WhatsApp Inquiry ›' : 'ऑर्डर पूछताछ ›'}
              </button>
            </div>
          );
        })()}

      {!hideDock && (
        <BottomNavigation
          screen={screen}
          lang={lang}
          onNavigate={navigate}
          onScan={() => openScanner('auto')}
        />
      )}

      <input ref={homeUploadRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={handleHomeUpload} />
      {toast && <div className="ra-toast">{toast}</div>}
    </div>
  );
}
