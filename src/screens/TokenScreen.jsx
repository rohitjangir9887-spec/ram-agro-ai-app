import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { QrCode, Share2, AlertCircle } from 'lucide-react';
import { AppHeader, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { CROPS_NPK, OFFLINE_DEALERS } from '../data/agriData';
import { db } from '../db/offlineDb';

export default function TokenScreen({ lang, farmerName, dealers=[], prefill, onBack, onShowToast }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [step, setStep] = useState(prefill ? 3 : 1);
  const [crop, setCrop] = useState(prefill?.crop || 'गेहूँ');
  const [landArea, setLandArea] = useState(prefill?.area || 2);
  const [unit, setUnit] = useState(prefill?.unit || 'बीघा');
  const [fertilizer, setFertilizer] = useState('यूरिया (45 kg बोरी)');
  const [bags, setBags] = useState(prefill?.bags || 2);
  const [dealerId, setDealerId] = useState(dealers[0]?.id || '');
  const [token, setToken] = useState(null);
  const [qrUrl, setQrUrl] = useState('');
  const [history, setHistory] = useState([]);

  useEffect(() => {
    db.tokens.orderBy('id').reverse().toArray().then(setHistory).catch(() => {});
  }, [token]);

  useEffect(() => {
    if (!token) return;
    QRCode.toDataURL(JSON.stringify({ app: 'Ram Agro AI', type: 'LOCAL_ESTIMATE_TOKEN', ...token }), { width: 220, margin: 1 })
      .then(setQrUrl)
      .catch(() => {});
  }, [token]);

  const dealer = dealers.find((d) => d.id === dealerId) || dealers[0] || {name: t("विक्रेता निर्दिष्ट नहीं","No dealer selected"),address:""};

  const generate = async () => {
    const entry = {
      tokenCode: `LOCAL-${Math.floor(100000 + Math.random() * 899999)}`,
      farmerName,
      crop,
      landArea: Number(landArea),
      unit,
      fertilizerName: fertilizer,
      bags: Number(bags),
      dealerName: dealer.name,
      dealerAddress: dealer.address,
      status: 'स्थानीय टोकन',
      createdAt: new Date().toISOString(),
    };
    await db.tokens.add(entry).catch(() => {});
    setToken(entry);
    setStep(5);
    onShowToast(t('स्थानीय QR टोकन तैयार हुआ', 'Local QR token generated'));
  };

  return (
    <div className="stack screen-in">
      <AppHeader title={t('खाद QR टोकन', 'Fertilizer QR Token')} onBack={onBack} />

      <div className="ra-card yellow-pale row" style={{ alignItems: 'flex-start', padding: '10px 12px' }}>
        <AlertCircle size={16} color="var(--warning)" style={{ flexShrink: 0, marginTop: 2 }} />
        <span style={{ fontSize: 12, color: 'var(--warning)', lineHeight: 1.45 }}>
          {t('यह आपके फ़ोन में बना स्थानीय संदर्भ टोकन है — सरकारी बुकिंग या स्टॉक गारंटी नहीं।', 'This is a local reference token stored on-device — not an official government booking.')}
        </span>
      </div>

      {step <= 4 && (
        <div className="grid-4" style={{ gap: 6 }}>
          {[1, 2, 3, 4].map((n) => (
            <div key={n} style={{ height: 5, borderRadius: 99, background: n <= step ? 'var(--primary)' : 'var(--border)' }} />
          ))}
        </div>
      )}

      {step === 1 && (
        <section className="ra-card stack-sm">
          <div className="ra-card-title">{t('चरण 1: खेत व फ़सल', 'Step 1: Farm & Crop')}</div>
          <div>
            <label className="ra-label">{t('फ़सल', 'Crop')}</label>
            <select className="ra-select" value={crop} onChange={(e) => setCrop(e.target.value)}>
              {CROPS_NPK.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
            </select>
          </div>
          <div className="grid-2">
            <div><label className="ra-label">{t('क्षेत्रफल', 'Area')}</label><input className="ra-input" type="number" min="0.5" step="0.5" value={landArea} onChange={(e) => setLandArea(e.target.value)} /></div>
            <div><label className="ra-label">{t('इकाई', 'Unit')}</label><select className="ra-select" value={unit} onChange={(e) => setUnit(e.target.value)}><option>बीघा</option><option>एकड़</option><option>हेक्टेयर</option></select></div>
          </div>
          <PrimaryButton onClick={() => setStep(2)}>{t('आगे बढ़ें', 'Next')}</PrimaryButton>
        </section>
      )}

      {step === 2 && (
        <section className="ra-card stack-sm">
          <div className="ra-card-title">{t('चरण 2: खाद व मात्रा', 'Step 2: Fertilizer & Qty')}</div>
          <div>
            <label className="ra-label">{t('खाद चुनें', 'Fertilizer')}</label>
            <select className="ra-select" value={fertilizer} onChange={(e) => setFertilizer(e.target.value)}>
              <option>यूरिया (45 kg बोरी)</option>
              <option>DAP (50 kg बोरी)</option>
              <option>IFFCO नैनो यूरिया (500 ml)</option>
              <option>NPK 19:19:19 (1 kg)</option>
            </select>
          </div>
          <div>
            <label className="ra-label">{t('संख्या', 'Quantity')}</label>
            <input className="ra-input" type="number" min="1" max="50" value={bags} onChange={(e) => setBags(e.target.value)} />
          </div>
          <div className="grid-2">
            <PrimaryButton variant="outline" onClick={() => setStep(1)}>{t('पीछे', 'Back')}</PrimaryButton>
            <PrimaryButton onClick={() => setStep(3)}>{t('आगे बढ़ें', 'Next')}</PrimaryButton>
          </div>
        </section>
      )}

      {step === 3 && (
        <section className="ra-card stack-sm">
          <div className="ra-card-title">{t('चरण 3: नज़दीकी डीलर चुनें', 'Step 3: Select Dealer')}</div>
          {!dealers.length && <p className="ra-card-sub">{t("सत्यापित विक्रेता उपलब्ध नहीं। आप निजी खाद आवश्यकता QR बना सकते हैं।","No verified dealer available. You can create a personal fertilizer reference QR.")}</p>}
          {dealers.map((d) => (
            <button
              key={d.id}
              onClick={() => setDealerId(d.id)}
              className={`btn-reset ra-card ${dealerId === d.id ? 'sage' : ''}`}
              style={{ textAlign: 'left', border: dealerId === d.id ? '1.5px solid var(--primary)' : '1px solid var(--border)', padding: 11 }}
            >
              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{d.name}</div>
              <div className="ra-meta">{d.type} · {d.distance}</div>
            </button>
          ))}
          <div className="grid-2">
            <PrimaryButton variant="outline" onClick={() => setStep(2)}>{t('पीछे', 'Back')}</PrimaryButton>
            <PrimaryButton onClick={() => setStep(4)}>{t('समीक्षा करें', 'Review')}</PrimaryButton>
          </div>
        </section>
      )}

      {step === 4 && (
        <section className="ra-card sage stack-sm">
          <div className="ra-card-title">{t('चरण 4: विवरण जाँचें', 'Step 4: Review')}</div>
          <div className="ra-card stack-xs" style={{ fontSize: 13.5 }}>
            <div><strong>{t('किसान', 'Farmer')}:</strong> {farmerName}</div>
            <div><strong>{t('फ़सल', 'Crop')}:</strong> {crop} ({landArea} {unit})</div>
            <div><strong>{t('खाद', 'Fertilizer')}:</strong> {fertilizer} × {bags}</div>
            <div><strong>{t('डीलर', 'Dealer')}:</strong> {dealer.name}</div>
          </div>
          <div className="grid-2">
            <PrimaryButton variant="outline" onClick={() => setStep(3)}>{t('बदलें', 'Edit')}</PrimaryButton>
            <PrimaryButton onClick={generate}><QrCode size={16} /> {t('QR बनाएँ', 'Generate QR')}</PrimaryButton>
          </div>
        </section>
      )}

      {step === 5 && token && (
        <section className="ra-card stack-sm" style={{ textAlign: 'center' }}>
          <div style={{ margin: '0 auto' }}><StatusBadge tone="warning">{token.status}</StatusBadge></div>
          <div className="tabular" style={{ fontSize: 20, fontWeight: 700, color: 'var(--primary)' }}>{token.tokenCode}</div>
          {qrUrl && <img src={qrUrl} alt="Local QR Token" style={{ width: 196, height: 196, margin: '6px auto', borderRadius: 12, border: '1px solid var(--border)' }} />}
          <div className="ra-card-sub">{token.crop} · {token.fertilizerName} × {token.bags}</div>
          <div className="grid-2">
            <PrimaryButton variant="outline" compact onClick={() => setStep(1)}>{t('नया टोकन', 'New Token')}</PrimaryButton>
            <PrimaryButton compact onClick={() => window.open(`https://wa.me/?text=${encodeURIComponent(`Ram Agro AI Local Token: ${token.tokenCode}\n${token.fertilizerName} x ${token.bags}\nDealer: ${token.dealerName}`)}`, '_blank')}>
              <Share2 size={15} /> {t('शेयर', 'Share')}
            </PrimaryButton>
          </div>
        </section>
      )}

      {history.length > 0 && (
        <section className="ra-card stack-xs">
          <div className="ra-card-title">{t('सहेजे गए स्थानीय टोकन', 'Saved Local Tokens')}</div>
          {history.slice(0, 4).map((h) => (
            <div key={h.id || h.tokenCode} className="ra-row-item">
              <div><div style={{ fontWeight: 600, fontSize: 13.5 }}>{h.tokenCode}</div><div className="ra-meta">{h.fertilizerName} × {h.bags}</div></div>
              <StatusBadge tone="neutral">{t('स्थानीय', 'Local')}</StatusBadge>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
