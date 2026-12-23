import React, { useEffect, useRef, useState } from 'react';
import { IconBack, IconCamera, IconGallery } from '../components/Icons';
import { scanPlantApi } from '../services/api';
import { db } from '../db/offlineDb';

const MODES = [
  { id: 'disease', hi: 'रोग', en: 'Disease', dot: '#FB7185' },
  { id: 'pest', hi: 'कीट', en: 'Pest', dot: '#FBBF24' },
  { id: 'nutrient', hi: 'पोषण', en: 'Nutrient', dot: '#38BDF8' },
  { id: 'weed', hi: 'खरपतवार', en: 'Weed', dot: '#84CC16' },
];

// Crop-first verification prevents misclassifying e.g. Wheat as Tea!
const VERIFY_CROPS = ['गेहूँ', 'सरसों', 'टमाटर', 'प्याज़', 'धान', 'बाजरा', 'कपास', 'चना', 'अन्य / पक्का नहीं'];

export default function ScannerScreen({ lang, initialMode = 'disease', initialImage = '', locationName, onClose, onResult, onShowToast }) {
  const [mode, setMode] = useState(initialMode);
  const [selectedCrop, setSelectedCrop] = useState('गेहूँ');
  const [imageUrl, setImageUrl] = useState(initialImage);
  const [scanning, setScanning] = useState(false);
  const [cameraActive, setCameraActive] = useState(false);
  const videoRef = useRef(null);
  const fileRef = useRef(null);
  const streamRef = useRef(null);

  useEffect(() => {
    if (initialImage) return;
    let mounted = true;
    if (navigator.mediaDevices?.getUserMedia) {
      navigator.mediaDevices
        .getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false })
        .then((stream) => {
          if (!mounted) { stream.getTracks().forEach((t) => t.stop()); return; }
          streamRef.current = stream;
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            setCameraActive(true);
          }
        })
        .catch(() => setCameraActive(false));
    }
    return () => {
      mounted = false;
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, [initialImage]);

  const captureFrame = () => {
    if (imageUrl) return imageUrl;
    if (cameraActive && videoRef.current) {
      const v = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = Math.min(800, v.videoWidth || 640);
      canvas.height = Math.round((canvas.width / (v.videoWidth || 640)) * (v.videoHeight || 480));
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/jpeg', 0.82);
    }
    return '';
  };

  const handleScan = async (pickedDataUrl) => {
    setScanning(true);
    const dataUrl = pickedDataUrl || captureFrame();
    const cropArg = selectedCrop === 'अन्य / पक्का नहीं' ? '' : selectedCrop;
    const res = await scanPlantApi({ imageDataUrl: dataUrl, category: mode, crop: cropArg, lang, location: locationName });
    setScanning(false);

    // Strictly respect farmer's selected crop — never guess Wheat as Tea!
    const base = res?.report || {};
    const verifiedCrop = selectedCrop === 'अन्य / पक्का नहीं' ? base.crop || 'पुष्टि आवश्यक' : selectedCrop;
    const isOfflineDemo = !res?.poweredBy || res.poweredBy.includes('demo') || res.poweredBy.includes('offline');

    const report = {
      ...base,
      crop: verifiedCrop,
      subtitle: isOfflineDemo
        ? `${verifiedCrop} • ऑफ़लाइन ICAR लक्षण मिलान (फ़ोटो की पुष्टि करें)`
        : `${verifiedCrop} • ${base.subtitle || ''}`,
      imageUrl: dataUrl || base.imageUrl || '',
      source: isOfflineDemo ? 'offline_verified_crop' : res.poweredBy,
    };

    // Save automatically to Dexie offline IndexedDB
    db.reports.add({
      crop: report.crop,
      category: report.category || mode,
      diseaseName: report.diseaseName,
      severity: report.severity || 'moderate',
      createdAt: new Date().toISOString(),
    }).catch(() => {});

    onResult(report);
  };

  const onFilePicked = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setImageUrl(reader.result);
      handleScan(reader.result);
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="scanner-view screen-in">
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: 'linear-gradient(180deg, #355427, #1A2D13)' }}>
        {imageUrl ? (
          <img src={imageUrl} alt="Leaf preview" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: cameraActive ? 'block' : 'none' }} />
            {!cameraActive && (
              <svg viewBox="0 0 380 640" style={{ width: '100%', height: '100%' }}>
                <defs>
                  <linearGradient id="scLeaf2" x1="20%" y1="10%" x2="80%" y2="90%">
                    <stop offset="0%" stopColor="#4ADE80" />
                    <stop offset="55%" stopColor="#228B44" />
                    <stop offset="100%" stopColor="#14532D" />
                  </linearGradient>
                </defs>
                <g transform="translate(190 300) rotate(-14)">
                  <path d="M0 -145 C90 -105 118 -10 85 95 C55 155 0 175 0 175 C0 175 -55 155 -85 95 C-118 -10 -90 -105 0 -145 Z" fill="url(#scLeaf2)" />
                  <path d="M0 -130 L0 185" stroke="#BBF7D0" strokeWidth="5" opacity="0.68" strokeLinecap="round" />
                  <circle cx="30" cy="-26" r="13" fill="#78350F" opacity="0.88" />
                  <circle cx="30" cy="-26" r="7" fill="#CA8A04" />
                  <circle cx="-26" cy="22" r="11" fill="#78350F" opacity="0.86" />
                </g>
              </svg>
            )}
          </>
        )}
      </div>

      {/* Top Controls + Crop-First Confirmation */}
      <div style={{ position: 'relative', zIndex: 10, padding: '14px 14px 0', display: 'flex', flexDirection: 'column', gap: 9 }}>
        <div className="row-between" style={{ background: 'rgba(255,255,255,0.22)', backdropFilter: 'blur(10px)', borderRadius: 99, padding: '5px 12px 5px 5px' }}>
          <button onClick={onClose} className="spring-btn" style={{ width: 34, height: 34, borderRadius: 99, background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#14532D' }}>
            <IconBack size={18} />
          </button>
          <span style={{ color: '#fff', fontWeight: 800, fontSize: 14.5 }}>
            {lang === 'hi' ? 'फ़सल स्कैन (फसल पुष्टि)' : 'Scan Crop (Verified)'}
          </span>
          <span style={{ background: 'rgba(22,146,74,0.9)', color: '#fff', fontSize: 10, fontWeight: 800, padding: '3px 8px', borderRadius: 99 }}>₹0</span>
        </div>

        {/* Problem mode pills */}
        <div className="chip-row">
          {MODES.map((m) => (
            <button key={m.id} onClick={() => setMode(m.id)} className={`chip ${mode === m.id ? 'active' : ''}`} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '6px 12px', background: mode === m.id ? '#16924A' : 'rgba(255,255,255,0.9)' }}>
              <span style={{ width: 8, height: 8, borderRadius: 99, background: m.dot }} />
              {lang === 'hi' ? m.hi : m.en}
            </button>
          ))}
        </div>

        {/* Step 1: Select Crop to prevent Wheat->Tea mismatch! */}
        <div className="chip-row">
          {VERIFY_CROPS.map((c) => (
            <button
              key={c}
              onClick={() => setSelectedCrop(c)}
              className="chip"
              style={{
                padding: '5px 11px',
                fontSize: 11,
                background: selectedCrop === c ? '#FEF3C7' : 'rgba(15,23,42,0.52)',
                color: selectedCrop === c ? '#92400E' : '#fff',
                border: selectedCrop === c ? '1.5px solid #F59E0B' : '1px solid rgba(255,255,255,0.28)',
              }}
            >
              🌾 {c}
            </button>
          ))}
        </div>
      </div>

      {/* Center Breathing Focus Frame */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="scanner-brackets">
          <span className="b tl" /><span className="b tr" /><span className="b bl" /><span className="b br" />
          <span className="scanner-sweep" />
        </div>
      </div>

      {/* Bottom Camera Tray */}
      <div style={{ position: 'relative', zIndex: 10 }}>
        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 10 }}>
          <div style={{ background: 'rgba(255,255,255,0.95)', padding: '6px 14px', borderRadius: 99, fontSize: 11.5, fontWeight: 800, color: '#14532D' }}>
            {scanning
              ? lang === 'hi' ? `⏳ ${selectedCrop} की जाँच हो रही है...` : `⏳ Checking ${selectedCrop}...`
              : lang === 'hi' ? `फ़सल: ${selectedCrop} · साफ़ रोशनी में पत्ती रखें` : `Crop: ${selectedCrop} · Keep leaf inside frame`}
          </div>
        </div>
        <div style={{ background: '#fff', borderTopLeftRadius: 32, borderTopRightRadius: 32, padding: '18px 28px 24px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 -10px 30px rgba(0,0,0,0.18)' }}>
          <button onClick={() => fileRef.current?.click()} className="spring-btn" style={{ background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 52, height: 52, borderRadius: 18, background: '#ECFDF3', color: '#16A34A', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <IconGallery size={24} />
            </span>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#14532D' }}>{lang === 'hi' ? 'गैलरी' : 'Upload'}</span>
          </button>

          <button onClick={() => handleScan()} disabled={scanning} className="spring-btn" style={{ width: 74, height: 74, borderRadius: 99, padding: 6, background: 'linear-gradient(135deg,#22C55E,#15803D)', boxShadow: '0 10px 24px rgba(22,146,74,0.45)' }} aria-label="Capture photo">
            <div style={{ width: '100%', height: '100%', borderRadius: 99, border: '3.5px solid #fff', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
              <IconCamera size={27} />
            </div>
          </button>

          <button onClick={() => onShowToast(lang === 'hi' ? 'गेहूँ को चाय जैसी गलत पहचान से रोकने के लिए ऊपर सही फसल चुनें।' : 'Pick exact crop above to avoid mismatch.')} className="spring-btn" style={{ background: 'transparent', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 5 }}>
            <span style={{ width: 52, height: 52, borderRadius: 18, background: '#FFFBEB', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>💡</span>
            <span style={{ fontSize: 11.5, fontWeight: 800, color: '#92400E' }}>{lang === 'hi' ? 'सुरक्षा' : 'Tips'}</span>
          </button>
        </div>
      </div>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFilePicked} />
    </div>
  );
}
