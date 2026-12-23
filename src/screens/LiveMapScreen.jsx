import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import QRCode from 'qrcode';
import { IconBack } from '../components/Icons';
import { OUTBREAK_ALERTS, OFFLINE_DEALERS } from '../data/agriData';
import { fetchRainViewerTileUrl, postJson } from '../services/api';
import { computeTurfFieldArea, BIGHA_PRESETS } from '../services/zeroCostApis';
import { db } from '../db/offlineDb';

export default function LiveMapScreen({ lang, coords, initialMeasure = false, onBack, onUseAreaForCalc, onShowToast }) {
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
  const [points, setPoints] = useState([]);
  const [plotQr, setPlotQr] = useState(null); // { code, qrUrl, area }

  const measureRef = useRef(measureMode);
  measureRef.current = measureMode;

  // Exact Turf.js geodesic calculation!
  const area = computeTurfFieldArea(points, bighaType);

  useEffect(() => {
    if (!mapEl.current || mapRef.current) return;
    const center = [coords?.lat || 26.9124, coords?.lng || 75.7873];
    const map = L.map(mapEl.current, { zoomControl: false }).setView(center, 12);
    mapRef.current = map;

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 18,
      attribution: '© OpenStreetMap',
    }).addTo(map);

    L.circleMarker(center, { radius: 8, fillColor: '#16924A', color: '#fff', weight: 3, fillOpacity: 1 })
      .addTo(map)
      .bindPopup(lang === 'hi' ? 'आपकी GPS लोकेशन' : 'Your GPS Location');

    const alertGroup = L.layerGroup().addTo(map);
    alertGroupRef.current = alertGroup;
    OUTBREAK_ALERTS.forEach((a) => {
      const icon = L.divIcon({
        className: '',
        html: `<div class="alert-marker-wrap"><span class="alert-marker-ring"></span><span class="alert-marker-core">!</span></div>`,
        iconSize: [34, 34],
        iconAnchor: [17, 17],
      });
      L.marker([a.lat, a.lng], { icon }).addTo(alertGroup).bindPopup(`<b>${a.name}</b><br/>${a.village} (${a.dist})`);
    });

    const dealerGroup = L.layerGroup().addTo(map);
    dealerGroupRef.current = dealerGroup;
    OFFLINE_DEALERS.forEach((d) => {
      const icon = L.divIcon({
        className: '',
        html: `<div style="width:28px;height:28px;border-radius:99px;background:#fff;border:2.5px solid #0284C7;display:flex;align-items:center;justify-content:center;font-size:14px;box-shadow:0 3px 8px rgba(0,0,0,0.2)">🏪</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
      });
      L.marker([d.lat, d.lng], { icon }).addTo(dealerGroup).bindPopup(`<b>${d.name}</b><br/>${d.address}<br/>📞 ${d.phone}`);
    });

    polyRef.current = L.polygon([], { color: '#15803D', fillColor: '#22C55E', fillOpacity: 0.28, weight: 3 }).addTo(map);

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
      L.circleMarker([p.lat, p.lng], { radius: 6, fillColor: '#15803D', color: '#fff', weight: 2, fillOpacity: 1 }).addTo(mapRef.current)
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
    if (!showRain) {
      if (rainLayerRef.current) { rainLayerRef.current.remove(); rainLayerRef.current = null; }
      return;
    }
    fetchRainViewerTileUrl().then((url) => {
      if (!url || !mapRef.current) {
        onShowToast(lang === 'hi' ? 'बारिश रडार अभी उपलब्ध नहीं' : 'Rain radar unavailable');
        return;
      }
      rainLayerRef.current = L.tileLayer(url, { opacity: 0.55, zIndex: 4 }).addTo(mapRef.current);
    });
  }, [showRain]);

  const addLiveGpsPoint = () => {
    if (!navigator.geolocation) {
      onShowToast(lang === 'hi' ? 'GPS उपलब्ध नहीं है' : 'GPS unavailable');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const pt = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        setPoints((prev) => [...prev, pt]);
        mapRef.current?.setView([pt.lat, pt.lng], 17);
        onShowToast(lang === 'hi' ? 'Live GPS कोना जुड़ गया ✓' : 'Live GPS corner added');
      },
      () => onShowToast(lang === 'hi' ? 'GPS सिग्नल नहीं मिला — नक्शे पर टैप करें' : 'Tap map corners instead')
    );
  };

  const generatePlotQr = async () => {
    if (points.length < 3) {
      onShowToast(lang === 'hi' ? 'कम से कम 3 कोने चुनें' : 'Select at least 3 corners');
      return;
    }
    const plotCode = `PLOT-${Math.floor(10000 + Math.random() * 89999)}`;
    const payload = {
      app: 'Ram Agro AI',
      plotCode,
      bigha: area.bigha,
      bighaType,
      acre: area.acre,
      hectare: area.hectare,
      sqm: area.sqm,
      corners: points.length,
    };
    const qrUrl = await QRCode.toDataURL(JSON.stringify(payload), { width: 200, margin: 1 });
    await db.plots.add({ plotCode, name: `खेत ${plotCode}`, crop: 'गेहूँ', areaBigha: area.bigha, areaAcre: area.acre, createdAt: new Date().toISOString() }).catch(() => {});
    await postJson('/api/fields', { name: `खेत ${plotCode}`, areaSqm: area.sqm, areaAcre: area.acre, areaBigha: area.bigha, areaHectare: area.hectare, points });
    setPlotQr({ plotCode, qrUrl, area });
    onShowToast(lang === 'hi' ? `Plot QR ${plotCode} सेव हो गया ✓` : `Plot QR saved`);
  };

  return (
    <div style={{ position: 'relative', height: 'calc(100dvh - 82px)', minHeight: 580, display: 'flex', flexDirection: 'column' }}>
      <div ref={mapEl} style={{ flex: 1, width: '100%' }} />

      {/* Top Floating Controls */}
      <div style={{ position: 'absolute', top: 12, left: 12, right: 12, zIndex: 500, display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div className="row" style={{ gap: 8 }}>
          <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
          <div className="search-pill" style={{ flex: 1, height: 40 }}>
            <span style={{ fontSize: 14 }}>🗺️</span>
            <span style={{ fontSize: 12.5, fontWeight: 800, color: '#0F172A' }}>
              {measureMode ? (lang === 'hi' ? 'कोने टैप करें या Live GPS दबाएँ' : 'Tap corners or Live GPS') : (lang === 'hi' ? 'लाइव मैप + Plot QR' : 'Live Map + Plot QR')}
            </span>
          </div>
        </div>
        <div className="chip-row">
          <button onClick={() => setShowAlerts((v) => !v)} className={`chip ${showAlerts ? 'active' : ''}`}>🔔 {lang === 'hi' ? 'रोग अलर्ट' : 'Alerts'}</button>
          <button onClick={() => setShowRain((v) => !v)} className={`chip ${showRain ? 'active' : ''}`}>🌧️ {lang === 'hi' ? 'बारिश रडार' : 'Rain Radar'}</button>
          <button onClick={() => setShowDealers((v) => !v)} className={`chip ${showDealers ? 'active' : ''}`}>🏪 {lang === 'hi' ? 'मंडी/डीलर' : 'Dealers'}</button>
        </div>
      </div>

      {/* Bottom Sheet */}
      <div style={{ background: '#fff', borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: '12px 15px 18px', boxShadow: '0 -10px 28px rgba(15,23,42,0.12)', zIndex: 500 }}>
        <div style={{ width: 40, height: 4, borderRadius: 99, background: '#E2E8F0', margin: '0 auto 10px' }} />

        {plotQr ? (
          <div className="stack-sm" style={{ textAlign: 'center' }}>
            <div className="row-between">
              <span style={{ fontWeight: 800, fontSize: 14.5 }}>📱 Plot QR — {plotQr.plotCode}</span>
              <button onClick={() => setPlotQr(null)} className="section-link">{lang === 'hi' ? 'बंद करें' : 'Close'}</button>
            </div>
            <img src={plotQr.qrUrl} alt="Plot QR" style={{ width: 150, height: 150, margin: '4px auto', borderRadius: 14, border: '3px solid #ECFDF3' }} />
            <div style={{ fontSize: 12.5, fontWeight: 700, color: '#14532D' }}>
              {plotQr.area.bigha} बीघा · {plotQr.area.acre} एकड़ · {plotQr.area.hectare} हेक्टेयर
            </div>
            <button onClick={() => onUseAreaForCalc?.(plotQr.area.bigha || 1)} className="spring-btn btn-primary" style={{ height: 42 }}>
              {lang === 'hi' ? 'इस खेत का खाद हिसाब खोलें' : 'Open Fertilizer Calc'}
            </button>
          </div>
        ) : measureMode ? (
          <div className="stack-sm">
            <div className="row-between">
              <span style={{ fontWeight: 800, fontSize: 13.5 }}>📏 Turf.js सटीक माप ({points.length} कोने)</span>
              <button onClick={() => setPoints([])} className="section-link">{lang === 'hi' ? 'साफ़' : 'Clear'}</button>
            </div>
            <div className="chip-row">
              {Object.entries(BIGHA_PRESETS).map(([k, v]) => (
                <button key={k} onClick={() => setBighaType(k)} className={`chip ${bighaType === k ? 'active' : ''}`} style={{ fontSize: 11, padding: '4px 10px' }}>
                  {v.label}
                </button>
              ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 7, textAlign: 'center' }}>
              <div style={{ background: '#ECFDF3', borderRadius: 13, padding: 7 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#15803D' }}>{area.bigha}</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#475569' }}>बीघा</div>
              </div>
              <div style={{ background: '#EFF6FF', borderRadius: 13, padding: 7 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#1D4ED8' }}>{area.acre}</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#475569' }}>एकड़</div>
              </div>
              <div style={{ background: '#FFFBEB', borderRadius: 13, padding: 7 }}>
                <div style={{ fontWeight: 800, fontSize: 15, color: '#B45309' }}>{area.hectare}</div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#475569' }}>हेक्टेयर</div>
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
              <button onClick={addLiveGpsPoint} className="spring-btn btn-soft" style={{ height: 42 }}>📍 Live GPS कोना</button>
              <button onClick={generatePlotQr} className="spring-btn btn-primary" style={{ height: 42 }}>🎫 Plot QR सेव करें</button>
            </div>
          </div>
        ) : (
          <div className="stack-sm">
            <div className="row-between">
              <span style={{ fontWeight: 800, fontSize: 14 }}>{lang === 'hi' ? 'आस-पास 3 रोग अलर्ट' : '3 Nearby Alerts'}</span>
              <span style={{ fontSize: 10.5, fontWeight: 800, color: '#16A34A' }}>● OSM + Turf.js</span>
            </div>
            <div style={{ background: '#FFF7ED', borderRadius: 15, padding: '9px 11px' }} className="row-between">
              <div>
                <div style={{ fontSize: 12.5, fontWeight: 800, color: '#7C2D12' }}>{OUTBREAK_ALERTS[0].name}</div>
                <div style={{ fontSize: 11, fontWeight: 600, color: '#9A3412' }}>{OUTBREAK_ALERTS[0].village} · {OUTBREAK_ALERTS[0].dist}</div>
              </div>
              <span className="badge moderate">{lang === 'hi' ? 'सावधान' : 'Watch'}</span>
            </div>
            <button onClick={() => { setMeasureMode(true); setPoints([]); }} className="spring-btn btn-primary" style={{ height: 44 }}>
              📏 {lang === 'hi' ? 'Live GPS खेत नाप व Plot QR बनाएँ' : 'Measure Field & Plot QR'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
