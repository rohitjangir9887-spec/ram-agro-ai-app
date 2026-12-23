import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { IconBack } from '../components/Icons';
import { CROPS_NPK, OFFLINE_DEALERS } from '../data/agriData';
import { postJson } from '../services/api';

export default function TokenScreen({ lang, farmerName, prefill, onBack, onShowToast }) {
  const [step, setStep] = useState(prefill ? 'form' : 'intro');
  const [crop, setCrop] = useState(prefill?.crop || 'गेहूँ');
  const [landArea, setLandArea] = useState(prefill?.area || 2);
  const [unit, setUnit] = useState(prefill?.unit || 'बीघा');
  const [fertilizer, setFertilizer] = useState('यूरिया (45 kg बोरी)');
  const [bags, setBags] = useState(prefill?.bags || 2);
  const [dealerId, setDealerId] = useState(OFFLINE_DEALERS[0].id);
  const [token, setToken] = useState(null);
  const [qrUrl, setQrUrl] = useState('');

  useEffect(() => {
    if (!token) return;
    const payload = JSON.stringify({
      app: 'Ram Agro AI',
      code: token.tokenCode,
      farmer: token.farmerName,
      crop: token.crop,
      item: token.fertilizerName,
      bags: token.bags,
      dealer: token.dealerName,
    });
    QRCode.toDataURL(payload, { width: 220, margin: 1 }).then(setQrUrl).catch(() => {});
  }, [token]);

  const generate = async () => {
    const dealer = OFFLINE_DEALERS.find((d) => d.id === dealerId) || OFFLINE_DEALERS[0];
    const body = {
      farmerName,
      crop,
      landArea: Number(landArea),
      unit,
      fertilizerName: fertilizer,
      bags: Number(bags),
      dealerName: dealer.name,
      dealerAddress: dealer.address,
    };
    const res = await postJson('/api/tokens', body);
    const created = res?.item || { ...body, tokenCode: `RAM-${Math.floor(100000 + Math.random() * 899999)}`, status: 'सक्रिय' };
    setToken(created);
    setStep('done');
    onShowToast(lang === 'hi' ? 'खाद QR टोकन तैयार है ✓' : 'QR Token ready');
  };

  if (step === 'intro') {
    const steps = [
      ['1. खेत और फसल जोड़ें', 'Add land and crop details'],
      ['2. खाद की मात्रा चुनें', 'Select quantity of fertilizer'],
      ['3. नज़दीकी विक्रेता चुनें', 'Choose nearby Retailer / PACS'],
      ['4. QR कोड / टोकन बनाएँ', 'Generate your QR Code / Token'],
    ];
    return (
      <div className="screen-in" style={{ background: 'linear-gradient(180deg,#0E7A4B,#11633F)', color: '#fff', borderRadius: 28, padding: 20, minHeight: 'calc(100dvh - 120px)', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
        <div>
          <div className="row-between">
            <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
            <span className="badge treated">{lang === 'hi' ? 'मुफ़्त सेवा' : 'Free'}</span>
          </div>
          <div style={{ textAlign: 'center', margin: '18px 0 20px' }}>
            <div style={{ width: 64, height: 64, borderRadius: 99, background: '#fff', margin: '0 auto 12px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30 }}>🎫</div>
            <h2 style={{ fontSize: 22, fontWeight: 800 }}>{lang === 'hi' ? 'यह कैसे काम करता है' : 'How It Works'}</h2>
            <p style={{ fontSize: 13, opacity: 0.9, marginTop: 4 }}>{lang === 'hi' ? 'खाद खरीदने का आसान 4-स्टेप तरीका' : 'Your simplified journey to buy Fertilizer'}</p>
          </div>
          <div style={{ background: 'rgba(255,255,255,0.12)', borderRadius: 22, padding: 16, display: 'flex', flexDirection: 'column', gap: 15 }}>
            {steps.map(([hi, en], i) => (
              <div key={i} className="row" style={{ gap: 12 }}>
                <span style={{ width: 34, height: 34, borderRadius: 99, background: '#22C55E', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 800, flexShrink: 0 }}>{i + 1}</span>
                <span style={{ fontSize: 14, fontWeight: 700 }}>{lang === 'hi' ? hi : en}</span>
              </div>
            ))}
          </div>
        </div>
        <button onClick={() => setStep('form')} className="spring-btn" style={{ marginTop: 22, height: 50, borderRadius: 99, background: '#fff', color: '#14532D', fontWeight: 800, fontSize: 15 }}>
          {lang === 'hi' ? 'आगे बढ़ें →' : 'Continue →'}
        </button>
      </div>
    );
  }

  if (step === 'done' && token) {
    return (
      <div className="stack screen-in">
        <div className="page-top">
          <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
          <h2 className="page-title">{lang === 'hi' ? 'आपका खाद टोकन' : 'Your QR Token'}</h2>
          <div style={{ width: 36 }} />
        </div>
        <div className="card" style={{ textAlign: 'center', padding: 22 }}>
          <span className="badge treated">● {token.status}</span>
          <div style={{ fontSize: 22, fontWeight: 800, color: '#14532D', margin: '10px 0 4px' }}>{token.tokenCode}</div>
          <p style={{ fontSize: 12, color: '#64748B', fontWeight: 600 }}>{token.dealerName}</p>
          {qrUrl && <img src={qrUrl} alt="QR Token" style={{ width: 200, height: 200, margin: '16px auto', borderRadius: 16, border: '4px solid #ECFDF3' }} />}
          <div style={{ background: '#F8FAFC', borderRadius: 16, padding: 12, fontSize: 13, fontWeight: 700, textAlign: 'left', lineHeight: 1.7 }}>
            <div>👤 {token.farmerName}</div>
            <div>🌾 {token.crop} · {token.landArea} {token.unit}</div>
            <div>📦 {token.fertilizerName} × {token.bags}</div>
            <div>📍 {token.dealerAddress}</div>
          </div>
          <button onClick={() => setStep('form')} className="spring-btn btn-soft" style={{ marginTop: 14 }}>
            + {lang === 'hi' ? 'नया टोकन बनाएँ' : 'New Token'}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'खाद QR टोकन बुकिंग' : 'Book Fertilizer Token'}</h2>
        <div style={{ width: 36 }} />
      </div>
      <div className="card stack-sm">
        <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'फ़सल चुनें' : 'Crop'}</label>
        <select className="select-field" value={crop} onChange={(e) => setCrop(e.target.value)}>
          {CROPS_NPK.map((c) => <option key={c.id} value={c.name}>{c.name}</option>)}
        </select>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 9 }}>
          <div>
            <label style={{ fontSize: 12, fontWeight: 800 }}>{lang === 'hi' ? 'क्षेत्रफल' : 'Land Size'}</label>
            <input className="input-field" type="number" value={landArea} onChange={(e) => setLandArea(e.target.value)} />
          </div>
          <div>
            <label style={{ fontSize: 12, fontWeight: 800 }}>{lang === 'hi' ? 'इकाई' : 'Unit'}</label>
            <select className="select-field" value={unit} onChange={(e) => setUnit(e.target.value)}>
              <option value="बीघा">बीघा</option>
              <option value="एकड़">एकड़</option>
              <option value="हेक्टेयर">हेक्टेयर</option>
            </select>
          </div>
        </div>

        <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'खाद चुनें' : 'Fertilizer'}</label>
        <select className="select-field" value={fertilizer} onChange={(e) => setFertilizer(e.target.value)}>
          <option>यूरिया (45 kg बोरी)</option>
          <option>DAP (50 kg बोरी)</option>
          <option>IFFCO नैनो यूरिया (500 ml)</option>
          <option>NPK 19:19:19 (1 kg)</option>
        </select>

        <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'बोरी संख्या' : 'Quantity (Bags)'}</label>
        <input className="input-field" type="number" min="1" max="50" value={bags} onChange={(e) => setBags(e.target.value)} />

        <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'नज़दीकी विक्रेता / PACS' : 'Select Retailer / PACS'}</label>
        <select className="select-field" value={dealerId} onChange={(e) => setDealerId(e.target.value)}>
          {OFFLINE_DEALERS.map((d) => <option key={d.id} value={d.id}>{d.name} ({d.distance})</option>)}
        </select>

        <button onClick={generate} className="spring-btn btn-primary" style={{ marginTop: 6 }}>
          🎫 {lang === 'hi' ? 'QR कोड / टोकन बनाएँ' : 'Generate QR Token'}
        </button>
      </div>
    </div>
  );
}
