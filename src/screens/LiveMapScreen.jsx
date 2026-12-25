import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import QRCode from 'qrcode';
import {
  ChevronLeft,
  Undo2,
  Trash2,
  Crosshair,
  Plus,
  Minus,
  QrCode,
  CloudRain,
  Bell,
  Store,
  Search,
  Layers,
  Calculator,
  Share2,
  BookOpen,
  Sprout,
  Globe,
} from 'lucide-react';
import { OUTBREAK_ALERTS, OFFLINE_DEALERS, CROPS_NPK } from '../data/agriData';
import { fetchRainViewerTileUrl } from '../services/api';
import { computeTurfFieldArea, BIGHA_PRESETS } from '../services/zeroCostApis';
import { db } from '../db/offlineDb';
import { PrimaryButton } from '../components/ui/UiKit';

export default function LiveMapScreen({
  lang,
  coords,
  initialMeasure = false,
  initialFarm,
  onBack,
  onOpenFarms,
  onUseAreaForCalc,
  onShowToast,
}) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const osmLayerRef = useRef(null);
  const satLayerRef = useRef(null);
  const rainLayerRef = useRef(null);
  const alertGroupRef = useRef(null);
  const dealerGroupRef = useRef(null);
  const polyRef = useRef(null);
  const dotsRef = useRef([]);
  const gpsRef = useRef(null);

  const [tab, setTab] = useState('measure'); // 'measure' | 'fertilizer' | 'farms'
  const [mapLayer, setMapLayer] = useState('map'); // 'map' | 'satellite'
  const [showAlerts, setShowAlerts] = useState(false);
  const [showRain, setShowRain] = useState(false);
  const [showDealers, setShowDealers] = useState(false);
  const [measureMode, setMeasureMode] = useState(initialMeasure || true);
  const [bighaType, setBighaType] = useState('pucca');
  const [farmName, setFarmName] = useState(initialFarm?.name || '');
  const [cropId, setCropId] = useState(() => {
    const found = CROPS_NPK.find((c) => c.name === initialFarm?.crop || c.nameEn === initialFarm?.crop);
    return found?.id || CROPS_NPK[0].id;
  });
  const [manualBigha, setManualBigha] = useState(1);
  const [points, setPoints] = useState(initialFarm?.points || []);
  const [plotQr, setPlotQr] = useState(null);
  const [placeQ, setPlaceQ] = useState('');
  const [gpsStatus, setGpsStatus] = useState(t('GPS तैयार', 'GPS ready'));

  const measureRef = useRef(measureMode);
  measureRef.current = measureMode;
  const area = computeTurfFieldArea(points, bighaType);
  const selectedCrop = CROPS_NPK.find((c) => c.id === cropId) || CROPS_NPK[0];
  const farmCrop = lang === 'en' ? selectedCrop.nameEn : selectedCrop.name;

  // Use measured GPS acreage when available; otherwise fall back to manual Bigha input (converted using selected preset)
  const effectiveAcres = useMemo(() => {
    if (area.acre > 0) return area.acre;
    const presetSqm = BIGHA_PRESETS[bighaType]?.sqm || 2529.29;
    return Math.max(0.05, (manualBigha * presetSqm) / 4046.8564);
  }, [area.acre, bighaType, manualBigha]);

  const effectiveBighaLabel = area.bigha > 0 ? area.bigha : manualBigha;

  // Exact verified NPK calculation formula matching CalculatorScreen.jsx
  const npkDose = useMemo(() => {
    const reqN = (Math.max(0, Number(selectedCrop.n)) * effectiveAcres) / 2.471;
    const reqP = (Math.max(0, Number(selectedCrop.p)) * effectiveAcres) / 2.471;
    const reqK = (Math.max(0, Number(selectedCrop.k)) * effectiveAcres) / 2.471;

    const dapKg = Math.max(0, reqP / 0.46);
    const nFromDap = dapKg * 0.18;
    const ureaKg = Math.max(0, (reqN - nFromDap) / 0.46);
    const mopKg = Math.max(0, reqK / 0.6);

    return {
      ureaKg: Math.round(ureaKg),
      ureaBags: Number((ureaKg / 45).toFixed(1)),
      dapKg: Math.round(dapKg),
      dapBags: Number((dapKg / 50).toFixed(1)),
      mopKg: Math.round(mopKg),
      mopBags: Number((mopKg / 50).toFixed(1)),
    };
  }, [selectedCrop, effectiveAcres]);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const hasLocation = Number.isFinite(coords?.lat) && Number.isFinite(coords?.lng);
    const center = hasLocation ? [coords.lat, coords.lng] : [22.5, 79];
    const map = L.map(mapEl.current, { zoomControl: false }).setView(center, hasLocation ? 15 : 5);
    mapRef.current = map;

    if (initialFarm?.points?.length > 2) {
      map.fitBounds(
        initialFarm.points.map((p) => [p.lat, p.lng]),
        { padding: [36, 36] }
      );
    }

    const osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap',
    }).addTo(map);
    const sat = L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}', {
      maxZoom: 18,
      attribution: '© Esri, Maxar',
    });
    osmLayerRef.current = osm;
    satLayerRef.current = sat;

    if (hasLocation) {
      L.circleMarker(center, { radius: 7, fillColor: '#3A5626', color: '#fff', weight: 3, fillOpacity: 1 })
        .addTo(map)
        .bindPopup(t('आपकी लोकेशन', 'Your Location'));
    }

    const alertGroup = L.layerGroup();
    alertGroupRef.current = alertGroup;
    OUTBREAK_ALERTS.forEach((a) => {
      const icon = L.divIcon({
        className: '',
        html: '<div class="ra-map-pin-alert"><span class="ra-map-pin-ring"></span><span class="ra-map-pin-core">!</span></div>',
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([a.lat, a.lng], { icon }).addTo(alertGroup).bindPopup(`<b>${a.name}</b><br/>${a.village} (${a.dist})`);
    });

    const dealerGroup = L.layerGroup();
    dealerGroupRef.current = dealerGroup;
    OFFLINE_DEALERS.forEach((d) => {
      const icon = L.divIcon({
        className: '',
        html: '<div style="width:22px;height:22px;border-radius:99px;background:#225A97;border:2px solid #fff;color:#fff;font-size:10px;font-weight:700;display:flex;align-items:center;justify-content:center">D</div>',
        iconSize: [22, 22],
        iconAnchor: [11, 11],
      });
      L.marker([d.lat, d.lng], { icon }).addTo(dealerGroup).bindPopup(`<b>${d.name}</b><br/>${d.address}`);
    });

    polyRef.current = L.polygon([], {
      color: '#3A5626',
      fillColor: '#6EA832',
      fillOpacity: 0.22,
      weight: 2.8,
      dashArray: '6 4',
    }).addTo(map);

    map.on('click', (e) => {
      if (!measureRef.current) return;
      setPoints((prev) => [...prev, { lat: e.latlng.lat, lng: e.latlng.lng }]);
    });

    // Ensure tiles render crisply after layout transitions
    const timer = setTimeout(() => map.invalidateSize(), 260);

    return () => {
      clearTimeout(timer);
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => mapRef.current?.invalidateSize(), 180);
    return () => clearTimeout(timer);
  }, [tab, plotQr]);

  useEffect(() => {
    if (!mapRef.current || !polyRef.current) return;
    polyRef.current.setLatLngs(points.map((p) => [p.lat, p.lng]));
    dotsRef.current.forEach((d) => d.remove());
    dotsRef.current = points.map((p) =>
      L.circleMarker([p.lat, p.lng], { radius: 5.5, fillColor: '#3A5626', color: '#fff', weight: 2.2, fillOpacity: 1 }).addTo(mapRef.current)
    );
  }, [points]);

  useEffect(() => {
    if (!mapRef.current || !osmLayerRef.current || !satLayerRef.current) return;
    if (mapLayer === 'satellite') {
      osmLayerRef.current.remove();
      satLayerRef.current.addTo(mapRef.current);
      polyRef.current?.setStyle({ color: '#C6FF4B', fillColor: '#9EE344', fillOpacity: 0.24 });
    } else {
      satLayerRef.current.remove();
      osmLayerRef.current.addTo(mapRef.current);
      polyRef.current?.setStyle({ color: '#3A5626', fillColor: '#6EA832', fillOpacity: 0.22 });
    }
  }, [mapLayer]);

  useEffect(() => {
    if (!mapRef.current || !alertGroupRef.current) return;
    showAlerts ? alertGroupRef.current.addTo(mapRef.current) : alertGroupRef.current.remove();
  }, [showAlerts]);

  useEffect(() => {
    if (!mapRef.current || !dealerGroupRef.current) return;
    showDealers ? dealerGroupRef.current.addTo(mapRef.current) : dealerGroupRef.current.remove();
  }, [showDealers]);

  useEffect(() => {
    if (!mapRef.current) return;
    if (!showRain) {
      if (rainLayerRef.current) {
        rainLayerRef.current.remove();
        rainLayerRef.current = null;
      }
      return;
    }
    fetchRainViewerTileUrl().then((url) => {
      if (!url || !mapRef.current) {
        onShowToast(t('बारिश रडार उपलब्ध नहीं', 'Rain radar unavailable'));
        return;
      }
      rainLayerRef.current = L.tileLayer(url, { opacity: 0.55, zIndex: 4 }).addTo(mapRef.current);
    });
  }, [showRain]);

  const searchPlace = async () => {
    if (!placeQ.trim()) return;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(placeQ)}`);
      const j = await r.json();
      if (j?.[0]) {
        mapRef.current?.setView([Number(j[0].lat), Number(j[0].lon)], 14);
      } else {
        onShowToast(t('स्थान नहीं मिला', 'Place not found'));
      }
    } catch {
      onShowToast(t('खोज अभी उपलब्ध नहीं', 'Search unavailable offline'));
    }
  };

  const locate = () => {
    if (!navigator.geolocation) return onShowToast(t('GPS उपलब्ध नहीं', 'GPS unavailable'));
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        try {
          localStorage.removeItem('ram_agro_loc_denied');
          localStorage.setItem('ram_agro_coords_v1', JSON.stringify({ lat: pos.coords.latitude, lng: pos.coords.longitude, accuracy: pos.coords.accuracy }));
        } catch {}
        const pt = [pos.coords.latitude, pos.coords.longitude];
        mapRef.current?.setView(pt, 17);
        if (mapRef.current) {
          gpsRef.current?.remove();
          gpsRef.current = L.circle(pt, { radius: pos.coords.accuracy, color: '#3A5626', fillOpacity: 0.14 }).addTo(mapRef.current);
        }
        const acc = Math.round(pos.coords.accuracy);
        setGpsStatus(`±${acc} m`);
        onShowToast(`${t('GPS सटीकता', 'GPS accuracy')} ±${acc} m`);
      },
      (err) => {
        if (err && err.code === 1) {
          try { localStorage.setItem('ram_agro_loc_denied', '1'); } catch {}
          onShowToast(t('लोकेशन अनुमति बंद है — फ़ोन सेटिंग्स में चालू करें', 'Location blocked — enable in phone settings'));
        } else {
          onShowToast(t('GPS सिग्नल नहीं मिला — खुले स्थान में प्रयास करें', 'GPS signal unavailable — retry outdoors'));
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 }
    );
  };

  const addGpsPoint = () => {
    if (!navigator.geolocation) {
      onShowToast(t('GPS उपलब्ध नहीं', 'GPS unavailable'));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        try { localStorage.removeItem('ram_agro_loc_denied'); } catch {}
        if (pos.coords.accuracy > 30) {
          onShowToast(t('GPS सटीकता कम है, खुले स्थान में फिर प्रयास करें', 'Low GPS accuracy; retry outdoors'));
          return;
        }
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoints((prev) => [...prev, pt]);
        mapRef.current?.setView([pt.lat, pt.lng], 17);
        setGpsStatus(`±${Math.round(pos.coords.accuracy)} m`);
        onShowToast(t('GPS कोना जुड़ा', 'GPS corner added'));
      },
      (err) => {
        if (err && err.code === 1) {
          try { localStorage.setItem('ram_agro_loc_denied', '1'); } catch {}
          onShowToast(t('लोकेशन अनुमति बंद है — नक्शे पर टैप करके कोना जोड़ें', 'Location blocked — tap the map to add corners'));
        } else {
          onShowToast(t('GPS नहीं मिला — नक्शे पर टैप करें', 'GPS unavailable — tap map'));
        }
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 5000 }
    );
  };

  const saveFarmAndQr = async () => {
    if (points.length < 3 || area.sqm <= 0) {
      onShowToast(t('कम से कम 3 कोने चुनें', 'Add at least 3 corners'));
      return;
    }
    const plotCode = initialFarm?.plotCode || `PLOT-${Math.floor(10000 + Math.random() * 89999)}`;
    const name = farmName.trim() || `${t('खेत', 'Farm')} ${plotCode}`;
    const payload = {
      app: 'Ram Agro AI',
      plotCode,
      name,
      crop: farmCrop,
      bigha: area.bigha,
      bighaType,
      acre: area.acre,
      hectare: area.hectare,
      sqm: area.sqm,
      type: 'LOCAL_GPS_ESTIMATE',
    };
    const qrUrl = await QRCode.toDataURL(JSON.stringify(payload), { width: 200, margin: 1 });
    await db.plots.add({ plotCode, name, crop: farmCrop, areaBigha: area.bigha, areaAcre: area.acre, createdAt: new Date().toISOString() }).catch(() => {});
    const record = {
      name,
      crop: farmCrop,
      areaBigha: area.bigha,
      areaAcre: area.acre,
      areaHectare: area.hectare,
      areaSqm: area.sqm,
      plotCode,
      sowingDate: initialFarm?.sowingDate || '',
      points,
      createdAt: initialFarm?.createdAt || new Date().toISOString(),
    };
    if (initialFarm?.id != null) await db.farms.update(initialFarm.id, record);
    else await db.farms.add(record);
    setPlotQr({ plotCode, name, qrUrl, area });
    onShowToast(t('खेत व Plot QR ऑफ़लाइन सेव हुआ', 'Farm & Plot QR saved offline'));
  };

  const shareNpk = () => {
    const txt = `Ram Agro AI — खाद मात्रा अनुमान\nफ़सल: ${farmCrop} (${effectiveBighaLabel} ${t('बीघा', 'Bigha')})\nयूरिया: ${npkDose.ureaKg} kg (~${npkDose.ureaBags} बोरी)\nDAP: ${npkDose.dapKg} kg (~${npkDose.dapBags} बोरी)\nMOP: ${npkDose.mopKg} kg (~${npkDose.mopBags} बोरी)`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className={`ra-map-shell screen-in ${mapLayer === 'satellite' ? 'sat-mode' : ''}`}>
      {/* FULL CRISP INTERACTIVE MAP (OpenStreetMap + Esri Satellite + Leaflet + Turf.js) */}
      <div ref={mapEl} className="ra-map-canvas" />

      {/* UI 2: iOS-STYLE FROSTED TOP BAR & LAYER CHIPS */}
      <div className="ra-map-topbar">
        <div className="row" style={{ gap: 7 }}>
          <button onClick={onBack} className="btn-reset ra-map-frosted ra-map-round-btn" aria-label={t('पीछे जाएँ', 'Back')}>
            <ChevronLeft size={20} />
          </button>
          <div className="ra-map-frosted ra-map-search-pill">
            <Search size={15} color="var(--text-muted)" style={{ flexShrink: 0 }} />
            <input
              value={placeQ}
              onChange={(e) => setPlaceQ(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && searchPlace()}
              placeholder={t('गाँव या मंडी खोजें...', 'Search village or mandi...')}
            />
            <span
              style={{
                fontSize: 10.5,
                fontWeight: 700,
                color: 'var(--primary)',
                background: 'var(--green-tint)',
                borderRadius: 999,
                padding: '2px 7px',
                whiteSpace: 'nowrap',
                flexShrink: 0,
              }}
            >
              {gpsStatus}
            </span>
          </div>
        </div>

        <div className="ra-map-chip-row">
          <button
            onClick={() => setMapLayer((v) => (v === 'satellite' ? 'map' : 'satellite'))}
            className={`btn-reset ra-map-frosted ra-map-layer-chip ${mapLayer === 'satellite' ? 'active' : ''}`}
          >
            <Globe size={13} /> {mapLayer === 'satellite' ? t('साधारण नक्शा', 'Street Map') : t('सैटेलाइट', 'Satellite')}
          </button>
          <button
            onClick={() => {
              setMeasureMode((v) => !v);
              setTab('measure');
            }}
            className={`btn-reset ra-map-frosted ra-map-layer-chip ${measureMode ? 'active' : ''}`}
          >
            <Layers size={13} /> {t('खेत सीमा', 'Boundary')}
          </button>
          <button onClick={() => setShowRain((v) => !v)} className={`btn-reset ra-map-frosted ra-map-layer-chip ${showRain ? 'active' : ''}`}>
            <CloudRain size={13} /> {t('बारिश रडार', 'Rain Radar')}
          </button>
          <button onClick={() => setShowDealers((v) => !v)} className={`btn-reset ra-map-frosted ra-map-layer-chip ${showDealers ? 'active' : ''}`}>
            <Store size={13} /> {t('डीलर', 'Dealers')}
          </button>
          <button onClick={() => setShowAlerts((v) => !v)} className={`btn-reset ra-map-frosted ra-map-layer-chip ${showAlerts ? 'active' : ''}`}>
            <Bell size={13} /> {t('रोग अलर्ट', 'Alerts')}
          </button>
        </div>
      </div>

      {/* UI 2: FLOATING RIGHT FROSTED VERTICAL ZOOM CAPSULE */}
      <div className="ra-map-frosted ra-map-zoom-capsule">
        <button onClick={() => mapRef.current?.zoomIn()} className="btn-reset" aria-label="Zoom in"><Plus size={17} /></button>
        <button onClick={() => mapRef.current?.zoomOut()} className="btn-reset" aria-label="Zoom out"><Minus size={17} /></button>
        <button onClick={locate} className="btn-reset" style={{ color: 'var(--primary)' }} aria-label={t('मेरी लोकेशन', 'My GPS')}><Crosshair size={17} /></button>
      </div>

      {/* UI 3: FROSTED ROUNDED BOTTOM DRAWER (माप | खाद | मेरे खेत) */}
      <div className="ra-map-sheet">
        <div className="ra-sheet-handle" style={{ marginBottom: 0 }} />

        {plotQr ? (
          <div className="stack-xs" style={{ textAlign: 'center' }}>
            <div className="row-between">
              <span className="ra-card-title">{plotQr.plotCode}</span>
              <button onClick={() => setPlotQr(null)} className="btn-reset ra-section-link">{t('बंद करें', 'Close')}</button>
            </div>
            <img src={plotQr.qrUrl} alt="Plot QR" style={{ width: 132, height: 132, margin: '0 auto', borderRadius: 12, border: '1px solid var(--border)' }} />
            <div className="ra-meta">{t('स्थानीय GPS अनुमान (सरकारी पैमाइश नहीं)', 'Local GPS estimate (not official survey)')}</div>
            <PrimaryButton compact onClick={() => { setPlotQr(null); setTab('fertilizer'); }}>
              <Calculator size={15} /> {t('इसी खेत की खाद मात्रा देखें', 'View Fertilizer Dose')}
            </PrimaryButton>
          </div>
        ) : (
          <>
            {/* 3-WAY SEGMENTED TABS */}
            <div className="ra-map-tabs" role="tablist">
              <button role="tab" aria-selected={tab === 'measure'} className={tab === 'measure' ? 'active' : ''} onClick={() => { setTab('measure'); setMeasureMode(true); }}>
                {t('सीमा माप', 'Measure')}
              </button>
              <button role="tab" aria-selected={tab === 'fertilizer'} className={tab === 'fertilizer' ? 'active' : ''} onClick={() => setTab('fertilizer')}>
                {t('खाद मात्रा', 'Fertilizer')}
              </button>
              <button role="tab" aria-selected={tab === 'farms'} className={tab === 'farms' ? 'active' : ''} onClick={() => setTab('farms')}>
                {t('मेरे खेत', 'My Farms')}
              </button>
            </div>

            {tab === 'measure' && (
              <div className="stack-xs">
                <div className="row-between">
                  <div className="ra-chips" style={{ flexWrap: 'nowrap', overflowX: 'auto' }}>
                    {Object.entries(BIGHA_PRESETS).map(([k, v]) => (
                      <button
                        key={k}
                        onClick={() => setBighaType(k)}
                        className={`btn-reset ra-chip ${bighaType === k ? 'active' : ''}`}
                        style={{ padding: '3px 9px', fontSize: 11, flexShrink: 0 }}
                      >
                        {v.label}
                      </button>
                    ))}
                  </div>
                  <div className="row" style={{ gap: 4, flexShrink: 0 }}>
                    <button onClick={() => setPoints((p) => p.slice(0, -1))} className="btn-reset ra-icon-btn" style={{ minWidth: 30, minHeight: 30 }} aria-label="Undo"><Undo2 size={15} /></button>
                    <button onClick={() => setPoints([])} className="btn-reset ra-icon-btn" style={{ minWidth: 30, minHeight: 30, color: 'var(--error)' }} aria-label="Clear"><Trash2 size={15} /></button>
                  </div>
                </div>

                <div className="grid-4" style={{ textAlign: 'center', gap: 6 }}>
                  <div className="ra-card sage" style={{ padding: '6px 4px', borderRadius: 11 }}>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>{area.bigha}</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>{t('बीघा', 'Bigha')}</div>
                  </div>
                  <div className="ra-card sky" style={{ padding: '6px 4px', borderRadius: 11 }}>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>{area.acre}</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>{t('एकड़', 'Acre')}</div>
                  </div>
                  <div className="ra-card yellow-pale" style={{ padding: '6px 4px', borderRadius: 11 }}>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: 13.5 }}>{area.hectare}</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>{t('हेक्ट.', 'Ha')}</div>
                  </div>
                  <div className="ra-card sand" style={{ padding: '6px 4px', borderRadius: 11 }}>
                    <div className="tabular" style={{ fontWeight: 700, fontSize: 12.5 }}>{area.sqm}</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>m²</div>
                  </div>
                </div>

                <div className="grid-2" style={{ gap: 7 }}>
                  <input
                    className="ra-input"
                    style={{ padding: '7px 10px', fontSize: 12.8 }}
                    placeholder={t('खेत का नाम', 'Farm name')}
                    value={farmName}
                    onChange={(e) => setFarmName(e.target.value)}
                  />
                  <select className="ra-select" style={{ padding: '7px 10px', fontSize: 12.8 }} value={cropId} onChange={(e) => setCropId(e.target.value)}>
                    {CROPS_NPK.map((c) => (
                      <option key={c.id} value={c.id}>{lang === 'en' ? c.nameEn : c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="grid-2" style={{ gap: 7 }}>
                  <PrimaryButton variant="outline" compact onClick={addGpsPoint}>
                    <Crosshair size={14} /> {t('GPS कोना जोड़ें', 'Add GPS Point')}
                  </PrimaryButton>
                  <PrimaryButton compact onClick={saveFarmAndQr}>
                    <QrCode size={14} /> {t('सेव व Plot QR', 'Save & QR')}
                  </PrimaryButton>
                </div>
              </div>
            )}

            {tab === 'fertilizer' && (
              <div className="stack-xs">
                <div className="row" style={{ gap: 7 }}>
                  <select
                    className="ra-select"
                    style={{ flex: 1, padding: '7px 10px', fontSize: 13 }}
                    value={cropId}
                    onChange={(e) => setCropId(e.target.value)}
                    aria-label={t('फ़सल चुनें', 'Select Crop')}
                  >
                    {CROPS_NPK.map((c) => (
                      <option key={c.id} value={c.id}>{lang === 'en' ? c.nameEn : c.name}</option>
                    ))}
                  </select>
                  {area.bigha <= 0 ? (
                    <div className="row" style={{ gap: 4, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 10, padding: '3px 6px' }}>
                      <button onClick={() => setManualBigha((v) => Math.max(0.5, Number((v - 0.5).toFixed(1))))} className="btn-reset ra-icon-btn" style={{ minWidth: 26, minHeight: 26 }} aria-label="Minus"><Minus size={14} /></button>
                      <span className="tabular" style={{ fontSize: 12.5, fontWeight: 700, minWidth: 46, textAlign: 'center' }}>{manualBigha} {t('बीघा', 'Bg')}</span>
                      <button onClick={() => setManualBigha((v) => Number((v + 0.5).toFixed(1)))} className="btn-reset ra-icon-btn" style={{ minWidth: 26, minHeight: 26 }} aria-label="Plus"><Plus size={14} /></button>
                    </div>
                  ) : (
                    <span className="ra-chip active tabular" style={{ fontSize: 11.5, padding: '5px 9px' }}>
                      {area.bigha} {t('बीघा (GPS)', 'Bigha')}
                    </span>
                  )}
                </div>

                {/* VERIFIED NPK DOSE CARDS */}
                <div className="ra-map-npk-grid">
                  <div className="ra-map-npk-box" style={{ background: 'var(--sage-card)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--primary)' }}>{t('यूरिया', 'Urea')}</div>
                    <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{npkDose.ureaKg} kg</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>~{npkDose.ureaBags} {t('बोरी', 'bag')}</div>
                  </div>
                  <div className="ra-map-npk-box" style={{ background: 'var(--yellow-card)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--warning)' }}>DAP</div>
                    <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{npkDose.dapKg} kg</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>~{npkDose.dapBags} {t('बोरी', 'bag')}</div>
                  </div>
                  <div className="ra-map-npk-box" style={{ background: 'var(--sky-card)' }}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--info)' }}>MOP</div>
                    <div className="tabular" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text)' }}>{npkDose.mopKg} kg</div>
                    <div className="ra-meta" style={{ fontSize: 10 }}>~{npkDose.mopBags} {t('बोरी', 'bag')}</div>
                  </div>
                </div>

                <div className="ra-meta" style={{ fontSize: 10.8, textAlign: 'center' }}>
                  {`NPK (${selectedCrop.n}-${selectedCrop.p}-${selectedCrop.k}) · ${t('स्थानीय खेत अनुमान — मिट्टी जाँच रिपोर्ट से मिलाएँ', 'Estimate only — confirm with Soil Health Card')}`}
                </div>

                <div className="grid-2" style={{ gap: 7 }}>
                  <PrimaryButton variant="outline" compact onClick={shareNpk}>
                    <Share2 size={14} /> {t('शेयर करें', 'Share')}
                  </PrimaryButton>
                  <PrimaryButton compact onClick={() => onUseAreaForCalc?.(effectiveBighaLabel)}>
                    <Calculator size={14} /> {t('पूरा कैलकुलेटर', 'Full Calc')}
                  </PrimaryButton>
                </div>
              </div>
            )}

            {tab === 'farms' && (
              <div className="stack-xs">
                <div className="ra-map-tool-grid">
                  <button onClick={() => setTab('fertilizer')} className="btn-reset ra-map-tool-tile" style={{ background: 'var(--yellow-card)' }}>
                    <Calculator size={16} color="var(--warning)" /> <span>{t('खाद गणना', 'NPK Calc')}</span>
                  </button>
                  <button onClick={onOpenFarms} className="btn-reset ra-map-tool-tile" style={{ background: 'var(--mint-card)' }}>
                    <BookOpen size={16} color="var(--primary)" /> <span>{t('खेत डायरी', 'Farm Diary')}</span>
                  </button>
                  <button onClick={() => setTab('measure')} className="btn-reset ra-map-tool-tile" style={{ background: 'var(--sky-card)' }}>
                    <QrCode size={16} color="var(--info)" /> <span>{t('Plot QR', 'Plot QR')}</span>
                  </button>
                  <button onClick={locate} className="btn-reset ra-map-tool-tile" style={{ background: 'var(--sage-card)' }}>
                    <Sprout size={16} color="var(--primary)" /> <span>{t('GPS लोकेशन', 'My GPS')}</span>
                  </button>
                </div>
                <PrimaryButton compact onClick={onOpenFarms}>
                  {t('मेरे सभी खेत खोलें', 'Open All My Farms')}
                </PrimaryButton>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
