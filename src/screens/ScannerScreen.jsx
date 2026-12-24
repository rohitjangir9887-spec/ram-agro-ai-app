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
  Bug,
  Droplets,
  Sprout,
  Search,
} from 'lucide-react';
import { scanPlantApi, getNimConfig } from '../services/api';
import { db } from '../db/offlineDb';
import { NaturalLeafSvg } from '../components/AgriIcons';
import { BottomSheet, PrimaryButton } from '../components/ui/UiKit';

const MODES = [
  { id: 'disease', hi: 'फ़सल रोग', en: 'Disease', Icon: Leaf },
  { id: 'pest', hi: 'कीट', en: 'Pest', Icon: Bug },
  { id: 'nutrient', hi: 'पोषण', en: 'Nutrient', Icon: Droplets },
  { id: 'weed', hi: 'खरपतवार', en: 'Weed', Icon: Sprout },
  { id: 'plant', hi: 'पौधा पहचान', en: 'Plant ID', Icon: Search },
];

const CROPS = ['गेहूँ', 'सरसों', 'टमाटर', 'प्याज़', 'धान', 'बाजरा', 'कपास', 'चना', 'अन्य / पक्का नहीं'];
const PARTS = [
  { id: 'leaf', hi: 'पत्ती', en: 'Leaf' },
  { id: 'stem', hi: 'तना', en: 'Stem' },
  { id: 'fruit', hi: 'फल / बाली', en: 'Fruit/Ear' },
  { id: 'root', hi: 'जड़', en: 'Root' },
];

export default function ScannerScreen({ lang, initialMode = 'disease', initialImage = '', locationName, onClose, onResult, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [mode, setMode] = useState(initialMode);
  const [crop, setCrop] = useState('गेहूँ');
  const [part, setPart] = useState('leaf');
  const [facing, setFacing] = useState('environment');
  const [torch, setTorch] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(initialImage);
  const [cameraOk, setCameraOk] = useState(false);
  const [permDenied, setPermDenied] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [tipsOpen, setTipsOpen] = useState(false);

  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const fileRef = useRef(null);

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
      .getUserMedia({ video: { facingMode: { ideal: facing } }, audio: false })
      .then((stream) => {
        if (!active) { stream.getTracks().forEach((tr) => tr.stop()); return; }
        stopStream();
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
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

  const toggleTorch = async () => {
    const track = streamRef.current?.getVideoTracks?.()[0];
    if (!track || !track.applyConstraints) {
      onShowToast(t('इस डिवाइस पर फ़्लैशलाइट नियंत्रित नहीं है', 'Flashlight control unavailable'));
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
      canvas.width = Math.min(900, v.videoWidth || 640);
      canvas.height = Math.round((canvas.width / (v.videoWidth || 640)) * (v.videoHeight || 480));
      canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
      setPreviewUrl(canvas.toDataURL('image/jpeg', 0.84));
    } else {
      setPreviewUrl('sample');
    }
  };

  const onFilePicked = (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(f);
    e.target.value = '';
  };

  const confirmAnalyze = async () => {
    setAnalyzing(true);
    const imgData = previewUrl === 'sample' ? '' : previewUrl;
    const cropArg = crop === 'अन्य / पक्का नहीं' ? '' : crop;
    const catArg = mode === 'plant' ? 'disease' : mode;
    const res = await scanPlantApi({ imageDataUrl: imgData, category: catArg, crop: cropArg, lang, location: locationName });
    setAnalyzing(false);
    if (res?.report) {
      const rep = {
        ...res.report,
        affectedPart: part,
        imageUrl: imgData,
        source: res.poweredBy || 'offline_icar_guide',
        createdAt: new Date().toISOString(),
      };
      await db.reports.add({
        crop: rep.crop,
        category: rep.category || catArg,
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
      {/* Camera Stream / Preview */}
      <div style={{ position: 'absolute', inset: 0, overflow: 'hidden', background: '#141C16' }}>
        {previewUrl && previewUrl !== 'sample' ? (
          <img src={previewUrl} alt="Captured crop" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : previewUrl === 'sample' ? (
          <NaturalLeafSvg />
        ) : (
          <>
            <video ref={videoRef} autoPlay playsInline muted style={{ width: '100%', height: '100%', objectFit: 'cover', display: cameraOk ? 'block' : 'none' }} />
            {!cameraOk && <NaturalLeafSvg />}
          </>
        )}
      </div>

      {/* Top Overlay Bar */}
      <div style={{ position: 'relative', zIndex: 10, padding: '12px 14px 0', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <div
          className="row-between"
          style={{
            background: 'rgba(13, 20, 17, 0.72)',
            backdropFilter: 'blur(8px)',
            borderRadius: 16,
            padding: '6px 10px',
            border: '1px solid rgba(255,255,255,0.12)',
          }}
        >
          <button
            onClick={() => { stopStream(); onClose(); }}
            className="btn-reset ra-icon-btn"
            style={{ color: '#fff', background: 'rgba(255,255,255,0.12)', minWidth: 36, minHeight: 36 }}
            aria-label="Back"
          >
            <ChevronLeft size={21} />
          </button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700, color: '#fff' }}>{t('फ़सल स्कैनर', 'Crop Scanner')}</div>
            <div style={{ fontSize: 10.5, color: '#A7F3D0', fontWeight: 600 }}>
              {getNimConfig().apiKey ? 'NVIDIA NIM + ICAR' : t('ऑफ़लाइन ICAR गाइड', 'Offline ICAR Guide')}
            </div>
          </div>
          <div className="row" style={{ gap: 4 }}>
            <button onClick={toggleTorch} className="btn-reset ra-icon-btn" style={{ color: '#fff', background: 'rgba(255,255,255,0.12)', minWidth: 36, minHeight: 36 }} aria-label="Flash">
              {torch ? <Zap size={18} /> : <ZapOff size={18} />}
            </button>
            <button onClick={() => setFacing((f) => (f === 'environment' ? 'user' : 'environment'))} className="btn-reset ra-icon-btn" style={{ color: '#fff', background: 'rgba(255,255,255,0.12)', minWidth: 36, minHeight: 36 }} aria-label="Switch camera">
              <SwitchCamera size={18} />
            </button>
          </div>
        </div>

        {/* Mode Selector Pills with Icons */}
        {!previewUrl && (
          <div className="ra-chips">
            {MODES.map(({ id, hi, en, Icon }) => {
              const active = mode === id;
              return (
                <button
                  key={id}
                  onClick={() => setMode(id)}
                  className="btn-reset ra-chip"
                  style={{
                    borderRadius: 999,
                    background: active ? '#00875A' : 'rgba(255,255,255,0.92)',
                    color: active ? '#FFFFFF' : '#171717',
                    borderColor: active ? '#00875A' : 'transparent',
                    fontWeight: active ? 700 : 500,
                  }}
                >
                  <Icon size={13} />
                  <span>{t(hi, en)}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Center Focus Brackets + Framing Hint */}
      <div style={{ position: 'relative', zIndex: 10, flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
        {!previewUrl && (
          <>
            <div className="ra-scan-frame">
              <span className="b tl" /><span className="b tr" /><span className="b bl" /><span className="b br" />
              <span className="ra-scan-line" />
            </div>
            <div
              style={{
                background: 'rgba(13, 20, 17, 0.72)',
                color: '#F1F5F9',
                padding: '6px 14px',
                borderRadius: 999,
                fontSize: 12,
                fontWeight: 500,
                border: '1px solid rgba(255,255,255,0.14)',
              }}
            >
              {t('पत्ती या प्रभावित हिस्से को फ्रेम के बीच रखें', 'Center the leaf or symptom inside the frame')}
            </div>
          </>
        )}
      </div>

      {/* Bottom Controls / Confirmation Sheet */}
      {previewUrl ? (
        <div style={{ position: 'relative', zIndex: 10, background: 'var(--surface)', color: 'var(--text)', borderTopLeftRadius: 22, borderTopRightRadius: 22, padding: '16px 16px calc(22px + env(safe-area-inset-bottom, 0px))' }} className="stack-sm">
          <div className="ra-card-title">{t('फ़ोटो की पुष्टि करें', 'Confirm Photo Details')}</div>
          <div>
            <label className="ra-label">{t('सही फ़सल चुनें (गलत पहचान रोकने हेतु)', 'Verify Crop')}</label>
            <div className="ra-chips">
              {CROPS.map((c) => (
                <button key={c} onClick={() => setCrop(c)} className={`btn-reset ra-chip ${crop === c ? 'active' : ''}`} style={{ borderRadius: 999 }}>
                  {c}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="ra-label">{t('प्रभावित हिस्सा', 'Affected Part')}</label>
            <div className="grid-4">
              {PARTS.map((p) => (
                <button key={p.id} onClick={() => setPart(p.id)} className={`btn-reset ra-chip ${part === p.id ? 'active' : ''}`} style={{ justifyContent: 'center', padding: '6px 4px', borderRadius: 999 }}>
                  {t(p.hi, p.en)}
                </button>
              ))}
            </div>
          </div>
          <div className="grid-2" style={{ marginTop: 4 }}>
            <PrimaryButton variant="outline" onClick={() => setPreviewUrl('')} disabled={analyzing}>
              <RotateCcw size={16} /> {t('दोबारा लें', 'Retake')}
            </PrimaryButton>
            <PrimaryButton onClick={confirmAnalyze} disabled={analyzing}>
              {analyzing ? <><Loader2 size={16} /> {t('जाँच जारी...', 'Checking...')}</> : <><Check size={16} /> {t('जाँच करें', 'Analyze')}</>}
            </PrimaryButton>
          </div>
        </div>
      ) : (
        <div style={{ position: 'relative', zIndex: 10 }}>
          {permDenied && (
            <div style={{ margin: '0 16px 10px', background: 'rgba(13,20,17,0.88)', color: '#fff', borderRadius: 12, padding: '8px 12px', fontSize: 12, textAlign: 'center' }}>
              {t('कैमरा अनुमति नहीं मिली — आप गैलरी से फ़ोटो चुन सकते हैं।', 'Camera unavailable — pick a photo from Gallery.')}
            </div>
          )}
          <div
            style={{
              background: 'var(--surface)',
              color: 'var(--text)',
              borderTopLeftRadius: 22,
              borderTopRightRadius: 22,
              borderTop: '1px solid var(--divider)',
              padding: '14px 28px calc(20px + env(safe-area-inset-bottom, 0px))',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <button onClick={() => fileRef.current?.click()} className="btn-reset" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4, minWidth: 56 }}>
              <span style={{ width: 42, height: 42, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <ImageIcon size={20} />
              </span>
              <span style={{ fontSize: 11.5, fontWeight: 600 }}>{t('गैलरी', 'Gallery')}</span>
            </button>

            <button
              onClick={capture}
              className="btn-reset"
              style={{
                width: 70,
                height: 70,
                borderRadius: 99,
                padding: 4,
                border: '3px solid var(--primary)',
                background: 'var(--surface)',
                boxShadow: '0 4px 16px rgba(0, 135, 90, 0.28)',
              }}
              aria-label="Capture photo"
            >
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
          <p>• {t('धब्बों या कीट के पास से स्थिर फ़ोटो लें।', 'Hold steady close to the affected spots.')}</p>
          <p>• {t('जाँच से पहले हमेशा सही फ़सल का चुनाव करें।', 'Always confirm the exact crop before analysis.')}</p>
        </div>
      </BottomSheet>

      <input ref={fileRef} type="file" accept="image/*" style={{ display: 'none' }} onChange={onFilePicked} />
    </div>
  );
}
