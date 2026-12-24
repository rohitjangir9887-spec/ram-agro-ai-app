import React, { useEffect, useRef, useState } from 'react';
import {
  ChevronLeft,
  Zap,
  ZapOff,
  SwitchCamera,
  Image as ImageIcon,
  HelpCircle,
  RotateCcw,
  Check,
  Loader2,
  Leaf,
  Sparkles,
  SlidersHorizontal,
  ZoomIn,
  AlertTriangle,
} from 'lucide-react';
import { scanPlantApi } from '../services/api';
import { db } from '../db/offlineDb';
import { NaturalLeafSvg } from '../components/AgriIcons';
import { BottomSheet, PrimaryButton } from '../components/ui/UiKit';

const CROPS = ['गेहूँ', 'सरसों', 'टमाटर', 'प्याज़', 'धान', 'बाजरा', 'कपास', 'चना', 'अन्य / पक्का नहीं'];

// Client-side Laplacian variance blur detector (real pixel math, zero fake numbers)
function computeBlurVariance(canvas) {
  try {
    const w = 160;
    const h = 120;
    const tmp = document.createElement('canvas');
    tmp.width = w;
    tmp.height = h;
    const ctx = tmp.getContext('2d');
    ctx.drawImage(canvas, 0, 0, w, h);
    const { data } = ctx.getImageData(0, 0, w, h);
    const gray = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) {
      gray[i] = 0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2];
    }
    let sum = 0;
    let sumSq = 0;
    let count = 0;
    for (let y = 1; y < h - 1; y++) {
      for (let x = 1; x < w - 1; x++) {
        const idx = y * w + x;
        const lap = 4 * gray[idx] - gray[idx - 1] - gray[idx + 1] - gray[idx - w] - gray[idx + w];
        sum += lap;
        sumSq += lap * lap;
        count++;
      }
    }
    const mean = sum / count;
    return Math.round(sumSq / count - mean * mean);
  } catch {
    return 100;
  }
}

export default function ScannerScreen({ lang, initialMode = 'auto', initialManualType = 'disease', initialImage = '', locationName, onClose, onResult, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [mode, setMode] = useState(initialMode === 'manual' ? 'manual' : 'auto');
  const [manualType, setManualType] = useState(initialManualType || 'disease');
  const [crop, setCrop] = useState('गेहूँ');
  const [facing, setFacing] = useState('environment');
  const [torch, setTorch] = useState(false);
  const [zoom, setZoom] = useState(1);
  const [focusPt, setFocusPt] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(initialImage);
  const [blurWarning, setBlurWarning] = useState(false);
  const [cameraOk, setCameraOk] = useState(false);
  const [permDenied, setPermDenied] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);
  const pinchStartRef = useRef(null);

  const stopStream = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    setCameraOk(false);
  };

  useEffect(() => {
    if (previewUrl) { stopStream(); return; }
    let active = true;
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraOk(false);
      return;
    }
    navigator.mediaDevices
      .getUserMedia({
        video: {
          facingMode: { ideal: facing },
          width: { ideal: 1920 },
          height: { ideal: 1080 },
        },
        audio: false,
      })
      .then((stream) => {
        if (!active) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        stopStream();
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play?.().catch(() => {});
          setCameraOk(true);
          setPermDenied(false);
        }
      })
      .catch(() => {
        setCameraOk(false);
        setPermDenied(true);
      });
    return () => { active = false; stopStream(); };
  }, [facing, previewUrl]);

  const applyZoom = async (nextZoom) => {
    const clamped = Math.min(3, Math.max(1, Number(nextZoom)));
    setZoom(clamped);
    const track = streamRef.current?.getVideoTracks?.()[0];
    const caps = track?.getCapabilities?.();
    if (caps?.zoom && track?.applyConstraints) {
      const zVal = Math.min(caps.zoom.max, Math.max(caps.zoom.min, clamped));
      track.applyConstraints({ advanced: [{ zoom: zVal }] }).catch(() => {});
    }
  };

  const handleTapFocus = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setFocusPt({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setTimeout(() => setFocusPt(null), 900);
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (track?.applyConstraints) {
      track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }).catch(() => {});
    }
  };

  const onTouchMove = (e) => {
    if (e.touches.length === 2) {
      const dx = e.touches[0].clientX - e.touches[1].clientX;
      const dy = e.touches[0].clientY - e.touches[1].clientY;
      const dist = Math.hypot(dx, dy);
      if (pinchStartRef.current) {
        const delta = (dist - pinchStartRef.current) / 140;
        applyZoom(zoom + delta);
      }
      pinchStartRef.current = dist;
    }
  };

  const onTouchEnd = () => { pinchStartRef.current = null; };

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track?.applyConstraints) {
      onShowToast(t('इस डिवाइस पर फ़्लैशलाइट समर्थित नहीं', 'Flashlight control unavailable'));
      return;
    }
    try {
      const next = !torch;
      await track.applyConstraints({ advanced: [{ torch: next }] });
      setTorch(next);
    } catch {
      onShowToast(t('फ़्लैशलाइट समर्थित नहीं है', 'Flashlight not supported'));
    }
  };

  const capture = () => {
    if (cameraOk && videoRef.current) {
      const v = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = v.videoWidth || 1280;
      canvas.height = v.videoHeight || 720;
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      const blurVar = computeBlurVariance(canvas);
      setBlurWarning(blurVar < 65);
      setPreviewUrl(canvas.toDataURL('image/jpeg', 0.92));
    } else {
      onShowToast(t('कैमरा उपलब्ध नहीं — कृपया गैलरी से फ़ोटो चुनें', 'Camera unavailable — please pick a photo from Gallery'));
      fileRef.current?.click();
    }
  };

  const onFilePicked = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        c.getContext('2d').drawImage(img, 0, 0);
        setBlurWarning(computeBlurVariance(c) < 65);
        setPreviewUrl(reader.result);
      };
      img.onerror = () => {
        setBlurWarning(false);
        setPreviewUrl(reader.result);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const confirmAnalyze = async () => {
    setAnalyzing(true);
    const cropArg = mode === 'manual' && crop !== 'अन्य / पक्का नहीं' ? crop : '';
    const res = await scanPlantApi({
      imageDataUrl: previewUrl,
      mode,
      manualType: mode === 'manual' ? manualType : 'disease',
      crop: cropArg,
      lang,
      location: locationName,
    });
    setAnalyzing(false);
    if (res?.report) {
      const rep = {
        ...res.report,
        imageUrl: previewUrl,
        source: res.poweredBy || 'offline_icar_guide',
        createdAt: new Date().toISOString(),
      };
      await db.reports.add({
        crop: rep.commonName || rep.crop,
        category: rep.category || manualType,
        diseaseName: rep.diseaseName,
        severity: rep.severity || 'moderate',
        createdAt: rep.createdAt,
      }).catch(() => {});
      onResult(rep);
    } else {
      onShowToast(t('जाँच पूरी नहीं हुई — पुनः प्रयास करें', 'Analysis failed — please retry'));
    }
  };

  return (
    <div className="ra-scanner screen-in">
      {/* Camera Viewport with Tap-to-Focus & Pinch Zoom */}
      <div
        onClick={!previewUrl ? handleTapFocus : undefined}
        onTouchMove={!previewUrl ? onTouchMove : undefined}
        onTouchEnd={!previewUrl ? onTouchEnd : undefined}
        style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#101713' }}
      >
        {previewUrl ? (
          <img src={previewUrl} alt="Captured crop" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover',
                display: cameraOk ? 'block' : 'none',
                transform: `scale(${zoom})`,
                transition: 'transform 0.12s ease',
              }}
            />
            {!cameraOk && <NaturalLeafSvg />}
          </>
        )}
        {focusPt && (
          <div
            style={{
              position: 'absolute',
              left: focusPt.x - 24,
              top: focusPt.y - 24,
              width: 48,
              height: 48,
              borderRadius: 99,
              border: '2px solid #4ADE80',
              pointerEvents: 'none',
            }}
          />
        )}
      </div>

      {/* Top Overlay Bar */}
      <div style={{ position: 'relative', zIndex: 10, padding: '12px 14px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          className="row-between"
          style={{
            background: 'rgba(16, 23, 19, 0.78)',
            borderRadius: 14,
            padding: '6px 10px',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <button onClick={() => { stopStream(); onClose(); }} className="btn-reset ra-icon-btn" style={{ color: '#fff', minWidth: 36, minHeight: 36 }} aria-label="Back">
            <ChevronLeft size={21} />
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>{t('HD फ़सल स्कैनर', 'HD Crop Scanner')}</div>
            <div style={{ fontSize: 10.5, color: '#A7F3D0', fontWeight: 600 }}>
              {mode === 'auto' ? t('ऑटो पहचान (Auto)', 'Auto Identify') : t('मैनुअल जाँच (Manual)', 'Manual Mode')}
            </div>
          </div>
          <div className="row" style={{ gap: 4 }}>
            <button onClick={toggleTorch} className="btn-reset ra-icon-btn" style={{ color: '#fff', minWidth: 36, minHeight: 36 }} aria-label="Flash">
              {torch ? <Zap size={18} /> : <ZapOff size={18} />}
            </button>
            <button onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} className="btn-reset ra-icon-btn" style={{ color: '#fff', minWidth: 36, minHeight: 36 }} aria-label="Switch camera">
              <SwitchCamera size={18} />
            </button>
          </div>
        </div>

        {/* 2 Modes Only: Auto & Manual */}
        {!previewUrl && (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 8, background: 'rgba(16, 23, 19, 0.72)', padding: 4, borderRadius: 999 }}>
            <button
              onClick={() => setMode('auto')}
              className="btn-reset"
              style={{
                padding: '7px 10px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                background: mode === 'auto' ? '#176B45' : 'transparent',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <Sparkles size={14} /> {t('ऑटो (Auto)', 'Auto')}
            </button>
            <button
              onClick={() => setMode('manual')}
              className="btn-reset"
              style={{
                padding: '7px 10px',
                borderRadius: 999,
                fontSize: 12.5,
                fontWeight: 600,
                background: mode === 'manual' ? '#176B45' : 'transparent',
                color: '#fff',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 5,
              }}
            >
              <SlidersHorizontal size={14} /> {t('मैनुअल (Manual)', 'Manual')}
            </button>
          </div>
        )}
      </div>

      {/* Center Framing Brackets + Zoom */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, pointerEvents: 'none' }}>
        {!previewUrl && (
          <>
            <div className="ra-scan-frame">
              <span className="b tl" /><span className="b tr" /><span className="b bl" /><span className="b br" />
              <span className="ra-scan-line" />
            </div>
            <div style={{ background: 'rgba(16, 23, 19, 0.72)', color: '#F2F6F3', padding: '5px 12px', borderRadius: 999, fontSize: 12 }}>
              {t('टैप कर फ़ोकस करें · पत्तियाँ फ़्रेम में रखें', 'Tap to focus · Keep leaf inside frame')}
            </div>
          </>
        )}
      </div>

      {/* Bottom Controls / Confirmation */}
      {previewUrl ? (
        <div style={{ position: 'relative', zIndex: 10, background: 'var(--surface)', color: 'var(--text)', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: '16px 16px calc(22px + env(safe-area-inset-bottom, 0px))' }} className="stack-sm">
          {blurWarning && (
            <div className="ra-card yellow-pale row" style={{ gap: 8, padding: '8px 12px' }}>
              <AlertTriangle size={16} color="var(--warning)" />
              <span style={{ fontSize: 12, color: 'var(--warning)' }}>
                {t('फ़ोटो थोड़ी धुंधली लग रही है — बेहतर परिणाम के लिए दोबारा साफ़ फ़ोटो लें।', 'Image looks blurry — consider retaking for accurate inspection.')}
              </span>
            </div>
          )}

          {mode === 'manual' && (
            <>
              <div>
                <label className="ra-label">{t('जाँच प्रकार चुनें', 'Detection Type')}</label>
                <div className="ra-chips">
                  {[
                    { id: 'plant', hi: 'पौधा पहचान', en: 'Plant ID' },
                    { id: 'disease', hi: 'रोग', en: 'Disease' },
                    { id: 'pest', hi: 'कीट', en: 'Pest' },
                    { id: 'nutrient', hi: 'पोषण कमी', en: 'Nutrient' },
                    { id: 'weed', hi: 'खरपतवार', en: 'Weed' },
                  ].map((opt) => (
                    <button key={opt.id} onClick={() => setManualType(opt.id)} className={`btn-reset ra-chip ${manualType === opt.id ? 'active' : ''}`} style={{ borderRadius: 999 }}>
                      {t(opt.hi, opt.en)}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <label className="ra-label">{t('फ़सल चुनें', 'Select Crop')}</label>
                <div className="ra-chips">
                  {CROPS.map((c) => (
                    <button key={c} onClick={() => setCrop(c)} className={`btn-reset ra-chip ${crop === c ? 'active' : ''}`} style={{ borderRadius: 999 }}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}

          <div className="grid-2" style={{ marginTop: 4 }}>
            <PrimaryButton variant="outline" onClick={() => { setPreviewUrl(''); setBlurWarning(false); }} disabled={analyzing}>
              <RotateCcw size={16} /> {t('दोबारा लें', 'Retake')}
            </PrimaryButton>
            <PrimaryButton onClick={confirmAnalyze} disabled={analyzing}>
              {analyzing ? <><Loader2 size={16} /> {t('जाँच जारी...', 'Analyzing...')}</> : <><Check size={16} /> {t('जाँच करें', 'Analyze')}</>}
            </PrimaryButton>
          </div>
        </div>
      ) : (
        <div style={{ position: 'relative', zIndex: 10 }}>
          {/* Zoom Slider */}
          <div className="row" style={{ justifyContent: 'center', gap: 8, marginBottom: 10, padding: '0 24px' }}>
            <ZoomIn size={15} color="#fff" />
            <input type="range" min="1" max="3" step="0.1" value={zoom} onChange={(e) => applyZoom(e.target.value)} aria-label="Zoom" style={{ width: 150, accentColor: '#176B45' }} />
            <span style={{ color: '#fff', fontSize: 11.5, fontWeight: 600 }} className="tabular">{zoom.toFixed(1)}×</span>
          </div>

          {permDenied && (
            <div style={{ margin: '0 16px 10px', background: 'rgba(16,23,19,0.88)', color: '#fff', borderRadius: 12, padding: '8px 12px', fontSize: 12, textAlign: 'center' }}>
              {t('कैमरा अनुमति नहीं मिली — गैलरी से साफ़ फ़ोटो अपलोड करें।', 'Camera unavailable — upload a clear photo from Gallery.')}
            </div>
          )}

          <div style={{ background: 'var(--surface)', color: 'var(--text)', borderTopLeftRadius: 22, borderTopRightRadius: 22, borderTop: '1px solid var(--divider)', padding: '14px 28px calc(20px + env(safe-area-inset-bottom, 0px))', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <button onClick={() => fileRef.current?.click()} className="btn-reset" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }}>
              <span style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ImageIcon size={20} />
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{t('गैलरी', 'Gallery')}</span>
            </button>

            <button onClick={capture} className="btn-reset" style={{ width: 68, height: 68, borderRadius: 99, padding: 4, border: '3px solid var(--primary)', background: 'var(--surface)' }} aria-label="Capture photo">
              <div style={{ width: '100%', height: '100%', borderRadius: 99, background: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff' }}>
                <Leaf size={22} />
              </div>
            </button>

            <button onClick={() => setTipsOpen(true)} className="btn-reset" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }}>
              <span style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--sky-card)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <HelpCircle size={20} />
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{t('टिप्स', 'Tips')}</span>
            </button>
          </div>
        </div>
      )}

      <BottomSheet open={tipsOpen} onClose={() => setTipsOpen(false)} title={t('अच्छी फ़ोटो लेने के सुझाव', 'Photo Tips')}>
        <div className="stack-xs ra-card-sub">
          <p>• {t('पत्ती को साफ़ प्राकृतिक रोशनी में रखें, छाया न पड़ने दें।', 'Keep the leaf in bright natural daylight without shadow.')}</p>
          <p>• {t('ज़ूम या पास जाकर प्रभावित धब्बों की स्थिर फ़ोटो लें।', 'Zoom or move close to capture sharp spots.')}</p>
          <p>• {t('ऑटो मोड अपने-आप पौधा पहचानता है; मैनुअल मोड में आप स्वयं फ़सल चुन सकते हैं।', 'Auto mode identifies plant & symptoms automatically; Manual lets you specify crop.')}</p>
        </div>
      </BottomSheet>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFilePicked} />
    </div>
  );
}
