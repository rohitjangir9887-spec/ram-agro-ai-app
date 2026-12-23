import React, { useState } from 'react';
import { IconBack } from '../components/Icons';
import { getBackendUrl, setBackendUrl } from '../services/api';

export function DealersScreen({ lang, dealers, onBack }) {
  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'नज़दीकी विक्रेता व डीलर' : 'Nearby Dealers'}</h2>
        <div style={{ width: 36 }} />
      </div>
      <div className="stack-sm">
        {(dealers || []).map((d) => (
          <div key={d.id} className="card stack-sm">
            <div className="row-between">
              <div>
                <div style={{ fontSize: 14.5, fontWeight: 800 }}>{d.name}</div>
                <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{d.type} · {d.distance}</div>
              </div>
              <a href={`tel:${d.phone}`} className="spring-btn" style={{ background: '#DCFCE7', color: '#15803D', padding: '7px 12px', borderRadius: 99, fontSize: 12, fontWeight: 800, textDecoration: 'none' }}>
                📞 {lang === 'hi' ? 'कॉल' : 'Call'}
              </a>
            </div>
            <div style={{ fontSize: 12, color: '#475569' }}>📍 {d.address}</div>
            <div className="row" style={{ gap: 6, flexWrap: 'wrap' }}>
              {(d.stock || []).map((s) => <span key={s} className="badge low">{s}</span>)}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function SchemesScreen({ lang, schemes, onBack }) {
  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'सरकारी योजनाएं' : 'Govt Schemes'}</h2>
        <div style={{ width: 36 }} />
      </div>
      <div className="stack-sm">
        {(schemes || []).map((s) => (
          <div key={s.id} className="card stack-sm">
            <div className="row-between">
              <div style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>{s.name}</div>
              <span className="badge treated">{s.status}</span>
            </div>
            <div style={{ fontSize: 13, fontWeight: 800, color: '#15803D' }}>{s.benefit}</div>
            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.5 }}>{s.desc}</p>
            <a href={s.url} target="_blank" rel="noreferrer" className="spring-btn btn-soft" style={{ height: 38, textDecoration: 'none' }}>
              {lang === 'hi' ? 'सरकारी पोर्टल खोलें →' : 'Open Official Portal →'}
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ArticlesScreen({ lang, articles, onBack }) {
  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'लेख व समाचार' : 'Articles & News'}</h2>
        <div style={{ width: 36 }} />
      </div>
      <div className="stack-sm">
        {(articles || []).map((a) => (
          <div key={a.id} className="card stack-sm">
            <div className="row-between">
              <span className="badge low">{a.tag}</span>
              <span style={{ fontSize: 11, color: '#64748B', fontWeight: 700 }}>⏱ {a.readTime}</span>
            </div>
            <div style={{ fontSize: 15, fontWeight: 800, color: '#0F172A', lineHeight: 1.35 }}>{a.title}</div>
            <p style={{ fontSize: 12.5, color: '#475569', lineHeight: 1.55 }}>{a.summary}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function ProfileScreen({ lang, farmerName, setFarmerName, health, onBack, onRefreshHealth, onShowToast }) {
  const [nameInput, setNameInput] = useState(farmerName);
  const [backendInput, setBackendInput] = useState(getBackendUrl());

  const saveSettings = () => {
    const clean = nameInput.trim() || 'रोहित';
    setFarmerName(clean);
    localStorage.setItem('ram_agro_farmer_name', clean);
    setBackendUrl(backendInput);
    onRefreshHealth?.();
    onShowToast(lang === 'hi' ? 'सेटिंग्स सेव हो गईं ✓' : 'Settings saved');
  };

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'प्रोफ़ाइल व सेटिंग्स' : 'Profile & Settings'}</h2>
        <div style={{ width: 36 }} />
      </div>

      <div className="card stack-sm">
        <label style={{ fontSize: 12.5, fontWeight: 800 }}>{lang === 'hi' ? 'आपका नाम' : 'Farmer Name'}</label>
        <input className="input-field" value={nameInput} onChange={(e) => setNameInput(e.target.value)} />

        <label style={{ fontSize: 12.5, fontWeight: 800, marginTop: 4 }}>
          {lang === 'hi' ? 'Backend URL (वैकल्पिक — Cloudflare Worker / D1 या MongoDB)' : 'Backend URL (Optional — Cloudflare Worker / D1 or MongoDB)'}
        </label>
        <input
          className="input-field"
          placeholder="https://ram-agro-worker.workers.dev"
          value={backendInput}
          onChange={(e) => setBackendInput(e.target.value)}
        />
        <button onClick={saveSettings} className="spring-btn btn-primary" style={{ marginTop: 4 }}>
          {lang === 'hi' ? 'सेव करें' : 'Save Settings'}
        </button>
      </div>

      {/* Live 100% Free Tools & Connection Status */}
      <div className="card stack-sm">
        <h3 className="section-title">{lang === 'hi' ? '100% मुफ़्त टूल्स स्थिति' : 'Free Services Status'}</h3>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>🍃 MongoDB Atlas (M0 Free)</span>
          <span className={`badge ${health?.mongo === 'connected' ? 'treated' : 'moderate'}`}>
            {health?.mongo === 'connected' ? 'Connected' : 'Local Fallback'}
          </span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>NVIDIA NIM (Dev/Test Only)</span>
          <span className="badge moderate">Test Only</span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>MET Norway (+ Open-Meteo fallback)</span>
          <span className="badge treated">₹0 Public Live</span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>OSM + Turf.js + Plot QR</span>
          <span className="badge treated">₹0 Offline Ready</span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>KCC / ICAR Offline FAQ (Dexie.js)</span>
          <span className="badge treated">₹0 Offline Live</span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>SoilGrids + NASA POWER</span>
          <span className="badge treated">₹0 Estimate Live</span>
        </div>
        <div className="row-between" style={{ fontSize: 12.5 }}>
          <span>Web Speech Hindi TTS/STT</span>
          <span className="badge treated">Built-in Free</span>
        </div>
      </div>
    </div>
  );
}
