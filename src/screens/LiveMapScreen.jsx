import React, { useEffect, useRef, useState } from 'react';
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
} from 'lucide-react';
import { OUTBREAK_ALERTS, OFFLINE_DEALERS } from '../data/agriData';
import { fetchRainViewerTileUrl, postJson } from '../services/api';
import { computeTurfFieldArea, BIGHA_PRESETS } from '../services/zeroCostApis';
import { db } from '../db/offlineDb';
import { PrimaryButton, StatusBadge } from '../components/ui/UiKit';

export default function LiveMapScreen({ lang, coords, initialMeasure = false, onBack, onOpenFarms, onUseAreaForCalc, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const mapEl = useRef(null);
  const mapRef = useRef(null);
  const rainLayerRef = useRef(null);
  const alertGroupRef = useRef(null);
  const dealerGroupRef = useRef(null);
  const polyRef = useRef(null);
  const dotsRef = useRef([]);

  const [showAlerts, setShowAlerts] = useState(true);
  const [showRain, setShowRain] = useState(false);
  const [showDealers, setShowDealers] = useState(true);
  const [measureMode, setMeasureMode] = useState(initialMeasure);
  const [bighaType, setBighaType] = useState('pucca');
  const [farmName, setFarmName] = useState('');
  const [farmCrop, setFarmCrop] = useState('गेहूँ');
  const [points, setPoints] = useState([]);
  const [plotQr, setPlotQr] = useState(null);
  const [placeQ, setPlaceQ] = useState('');
  const [gpsAccuracy, setGpsAccuracy] = useState(null);
  const [gpsError, setGpsError] = useState('');

  const measureRef = useRef(measureMode);
  measureRef.current = measureMode;
  const area = computeTurfFieldArea(points, bighaType);

  useEffect(() => {
    if (!navigator.geolocation) {
      setGpsError(t('GPS समर्थित नहीं', 'GPS unsupported'));
      return;
    }
    const watchId = navigator.geolocation.watchPosition(
      (pos) => {
        setGpsAccuracy(Math.round(pos.coords.accuracy));
        setGpsError('');
      },
      (err) => {
        setGpsError(err?.code === 1 ? t('GPS अनुमति अस्वीकृत', 'GPS permission denied') : t('GPS सिग्नल कमज़ोर', 'GPS unavailable'));
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 8000 }
    );
    return () => navigator.geolocation.clearWatch(watchId);
  }, []);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const center = [coords?.lat || 26.9124, coords?.lng || 75.7873];
    const map = L.map(mapEl.current, { zoomControl: false }).setView(center, 12);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 18, attribution: '© OpenStreetMap' }).addTo(map);
    L.circleMarker(center, { radius: 7, fillColor: '#00875A', color: '#fff', weight: 3, fillOpacity: 1 }).addTo(map).bindPopup(t('आपकी लोकेशन', 'Your Location'));

    const alertGroup = L.layerGroup().addTo(map);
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

    const dealerGroup = L.layerGroup().addTo(map);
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

    polyRef.current = L.polygon([], { color: '#00875A', fillColor: '#00875A', fillOpacity: 0.16, weight: 2.5 }).addTo(map);
    // Draw previously saved farm boundaries from IndexedDB
    db.farms.toArray().then((saved) => {
      if (!mapRef.current) return;
      saved.forEach((f) => {
        if (Array.isArray(f.points) && f.points.length >= 3) {
          L.polygon(f.points.map((p) => [p.lat, p.lng]), {
            color: '#176B45',
            fillColor: '#176B45',
            fillOpacity: 0.12,
            weight: 2,
            dashArray: '4 4',
          })
            .addTo(mapRef.current)
            .bindPopup(`<b>${f.name || 'Saved Farm'}</b><br/>${f.crop || ''} · ${f.areaBigha || 0} बीघा`);
        }
      });
    }).catch(() => {});

    map.on('click', (e) => {
      if (!measureRef.current) return;
      setPoints((prev) => [...prev, { lat: e.latlng.lat, lng: e.latlng.lng }]);
    });

    return () => { map.remove(); mapRef.current = null; };
  }, []);

  useEffect(() => {
    if (!mapRef.current || !polyRef.current) return;
    polyRef.current.setLatLngs(points.map((p) => [p.lat, p.lng]));
    dotsRef.current.forEach((d) => d.remove());
    dotsRef.current = points.map((p) =>
      L.circleMarker([p.lat, p.lng], { radius: 5, fillColor: '#00875A', color: '#fff', weight: 2, fillOpacity: 1 }).addTo(mapRef.current)
    );
  }, [points]);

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
    if (!showRain) { if (rainLayerRef.current) { rainLayerRef.current.remove(); rainLayerRef.current = null; } return; }
    fetchRainViewerTileUrl().then((url) => {
      if (!url || !mapRef.current) { onShowToast(t('बारिश रडार उपलब्ध नहीं', 'Rain radar unavailable')); return; }
      rainLayerRef.current = L.tileLayer(url, { opacity: 0.55, zIndex: 4 }).addTo(mapRef.current);
    });
  }, [showRain]);

  const searchPlace = async () => {
    if (!placeQ.trim()) return;
    try {
      const r = await fetch(`https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(placeQ)}`);
      const j = await r.json();
      if (j?.[0]) {
        mapRef.current?.setView([Number(j[0].lat), Number(j[0].lon)], 13);
      } else {
        onShowToast(t('स्थान नहीं मिला', 'Place not found'));
      }
    } catch {
      onShowToast(t('खोज अभी उपलब्ध नहीं', 'Search unavailable offline'));
    }
  };

  const addGpsPoint = () => {
    if (!navigator.geolocation) { onShowToast(t('GPS उपलब्ध नहीं', 'GPS unavailable')); return; }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoints((prev) => [...prev, pt]);
        mapRef.current?.setView([pt.lat, pt.lng], 17);
        onShowToast(t('GPS कोना जुड़ा', 'GPS corner added'));
      },
      () => onShowToast(t('GPS नहीं मिला — नक्शे पर टैप करें', 'GPS unavailable — tap map'))
    );
  };

  const saveFarmAndQr = async () => {
    if (points.length < 3) { onShowToast(t('कम से कम 3 कोने चुनें', 'Add at least 3 corners')); return; }
    const plotCode = `PLOT-${Math.floor(10000 + Math.random() * 89999)}`;
    const name = farmName.trim() || `${t('खेत', 'Farm')} ${plotCode}`;
    const payload = { app: 'Ram Agro AI', plotCode, name, crop: farmCrop, bigha: area.bigha, bighaType, acre: area.acre, hectare: area.hectare, sqm: area.sqm, type: 'LOCAL_GPS_ESTIMATE' };
    const qrUrl = await QRCode.toDataURL(JSON.stringify(payload), { width: 200, margin: 1 });
    await db.plots.add({ plotCode, name, crop: farmCrop, areaBigha: area.bigha, areaAcre: area.acre, createdAt: new Date().toISOString() }).catch(() => {});
    await db.farms.add({ name, crop: farmCrop, areaBigha: area.bigha, areaAcre: area.acre, areaHectare: area.hectare, areaSqm: area.sqm, plotCode, sowingDate: '', points, createdAt: new Date().toISOString() }).catch(() => {});
    await postJson('/api/fields', { name, crop: farmCrop, areaSqm: area.sqm, areaAcre: area.acre, areaBigha: area.bigha, areaHectare: area.hectare, points });
    setPlotQr({ plotCode, name, qrUrl, area });
    onShowToast(t('खेत व Plot QR ऑफ़लाइन सेव हुआ', 'Farm & Plot QR saved offline'));
  };

  return (
    <div style={{ position: 'relative', height: 'calc(100dvh - var(--nav-h) - env(safe-area-inset-bottom, 0px))', minHeight: 540, display: 'flex', flexDirection: 'column' }}>
      <div ref={mapEl} style={{ flex: 1, width: '100%' }} />

      {/* Top Controls */}
      <div style={{ position: 'absolute', top: 'calc(12px + env(safe-area-inset-top, 0px))', left: 12, right: 12, zIndex: 500, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row" style={{ gap: 6 }}>
          <button onClick={onBack} className="btn-reset" style={{ width: 42, height: 42, borderRadius: 12, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Back">
            <ChevronLeft size={21} />
          </button>
          <div className="ra-search" style={{ flex: 1, height: 42 }}>
            <Search size={16} color="var(--text-muted)" />
            <input value={placeQ} onChange={(e) => setPlaceQ(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && searchPlace()} placeholder={t('गाँव या मंडी खोजें...', 'Search village...')} />
          </div>
        </div>
        <div className="ra-chips">
          <button onClick={() => setShowAlerts((v) => !v)} className={`btn-reset ra-chip ${showAlerts ? 'active' : ''}`}><Bell size={13} /> {t('अलर्ट', 'Alerts')}</button>
          <button onClick={() => setShowRain((v) => !v)} className={`btn-reset ra-chip ${showRain ? 'active' : ''}`}><CloudRain size={13} /> {t('रडार', 'Rain')}</button>
          <button onClick={() => setShowDealers((v) => !v)} className={`btn-reset ra-chip ${showDealers ? 'active' : ''}`}><Store size={13} /> {t('डीलर', 'Dealers')}</button>
          {onOpenFarms && (
            <button onClick={onOpenFarms} className="btn-reset ra-chip">{t('मेरे खेत व डायरी', 'My Farms')}</button>
          )}
          {gpsAccuracy != null && (
            <span className="ra-chip" style={{ background: 'var(--mint-card)', color: 'var(--primary)' }}>GPS ±{gpsAccuracy}m</span>
          )}
          {gpsError && (
            <span className="ra-chip" style={{ background: 'var(--error-bg)', color: 'var(--error)' }}>{gpsError}</span>
          )}
        </div>
      </div>

      {/* Right Zoom & GPS Controls */}
      <div style={{ position: 'absolute', right: 12, top: 148, zIndex: 500, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <button onClick={() => mapRef.current?.zoomIn()} className="btn-reset" style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Zoom in"><Plus size={18} /></button>
        <button onClick={() => mapRef.current?.zoomOut()} className="btn-reset" style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="Zoom out"><Minus size={18} /></button>
        <button onClick={() => mapRef.current?.setView([coords?.lat || 26.9124, coords?.lng || 75.7873], 15)} className="btn-reset" style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--surface)', border: '1px solid var(--border)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }} aria-label="My GPS"><Crosshair size={18} /></button>
      </div>

      {/* Bottom Sheet */}
      <div style={{ background: 'var(--surface)', borderTop: '1px solid var(--border)', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: '12px 14px 16px', zIndex: 500 }} className="stack-sm">
        <div className="ra-sheet-handle" style={{ marginBottom: 4 }} />
        {plotQr ? (
          <div className="stack-sm" style={{ textAlign: 'center' }}>
            <div className="row-between">
              <span className="ra-card-title">{plotQr.plotCode}</span>
              <button onClick={() => setPlotQr(null)} className="btn-reset ra-section-link">{t('बंद करें', 'Close')}</button>
            </div>
            <img src={plotQr.qrUrl} alt="Plot QR" style={{ width: 140, height: 140, margin: '0 auto', borderRadius: 12, border: '1px solid var(--border)' }} />
            <div className="ra-meta">{t('स्थानीय GPS अनुमान (सरकारी पैमाइश नहीं)', 'Local GPS estimate (not official survey)')}</div>
            <PrimaryButton compact onClick={() => onUseAreaForCalc?.(plotQr.area.bigha || 1)}>{t('खाद गणना में खोलें', 'Use in Fertilizer Calc')}</PrimaryButton>
          </div>
        ) : measureMode ? (
          <div className="stack-sm">
            <div className="row-between">
              <span className="ra-card-title">{t('खेत सीमा माप', 'Field Boundary')} ({points.length})</span>
              <div className="row" style={{ gap: 6 }}>
                <button onClick={() => setPoints((p) => p.slice(0, -1))} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32 }} aria-label="Undo"><Undo2 size={16} /></button>
                <button onClick={() => setPoints([])} className="btn-reset ra-icon-btn" style={{ minWidth: 32, minHeight: 32, color: 'var(--error)' }} aria-label="Clear"><Trash2 size={16} /></button>
              </div>
            </div>
            <div className="ra-chips">
              {Object.entries(BIGHA_PRESETS).map(([k, v]) => (
                <button key={k} onClick={() => setBighaType(k)} className={`btn-reset ra-chip ${bighaType === k ? 'active' : ''}`} style={{ padding: '4px 10px', fontSize: 11.5 }}>{v.label}</button>
              ))}
            </div>
            <div className="grid-4" style={{ textAlign: 'center' }}>
              <div className="ra-card sage" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>{area.bigha}</div><div className="ra-meta" style={{ fontSize: 10 }}>{t('बीघा', 'Bigha')}</div></div>
              <div className="ra-card sky" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>{area.acre}</div><div className="ra-meta" style={{ fontSize: 10 }}>{t('एकड़', 'Acre')}</div></div>
              <div className="ra-card yellow-pale" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700, fontSize: 14 }}>{area.hectare}</div><div className="ra-meta" style={{ fontSize: 10 }}>{t('हेक्ट.', 'Ha')}</div></div>
              <div className="ra-card sand" style={{ padding: 7 }}><div className="tabular" style={{ fontWeight: 700, fontSize: 13 }}>{area.sqm}</div><div className="ra-meta" style={{ fontSize: 10 }}>m²</div></div>
            </div>
            <div className="grid-2">
              <input className="ra-input" style={{ padding: '8px 10px', fontSize: 13 }} placeholder={t('खेत का नाम', 'Farm name')} value={farmName} onChange={(e) => setFarmName(e.target.value)} />
              <select className="ra-select" style={{ padding: '8px 10px', fontSize: 13 }} value={farmCrop} onChange={(e) => setFarmCrop(e.target.value)}>
                <option>गेहूँ</option><option>सरसों</option><option>टमाटर</option><option>प्याज़</option><option>बाजरा</option><option>चना</option>
              </select>
            </div>
            <div className="grid-2">
              <PrimaryButton variant="outline" compact onClick={addGpsPoint}><Crosshair size={15} /> {t('GPS कोना', 'GPS Point')}</PrimaryButton>
              <PrimaryButton compact onClick={saveFarmAndQr}><QrCode size={15} /> {t('सेव व QR', 'Save & QR')}</PrimaryButton>
            </div>
          </div>
        ) : (
          <div className="stack-sm">
            <div className="row-between">
              <span className="ra-card-title">{t('नज़दीकी रोग अलर्ट (संदर्भ)', 'Nearby Alerts (Reference)')}</span>
              <StatusBadge tone="neutral">OSM + Turf.js</StatusBadge>
            </div>
            {OUTBREAK_ALERTS[0] && (
              <div className="ra-card yellow-pale row-between" style={{ padding: '10px 12px' }}>
                <div>
                  <div style={{ fontSize: 13.5, fontWeight: 600 }}>{OUTBREAK_ALERTS[0].name}</div>
                  <div className="ra-meta">{OUTBREAK_ALERTS[0].village} · {OUTBREAK_ALERTS[0].dist}</div>
                </div>
                <StatusBadge tone="warning">{t('सावधान', 'Watch')}</StatusBadge>
              </div>
            )}
            <PrimaryButton onClick={() => setMeasureMode(true)}>{t('खेत की सीमा मापें व Plot QR बनाएँ', 'Measure Farm Boundary & Plot QR')}</PrimaryButton>
          </div>
        )}
      </div>
    </div>
  );
}
