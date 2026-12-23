import React, { useState, useEffect } from 'react';
import { IconBack, IconSpeaker } from '../components/Icons';
import { speakHindi, stopSpeaking } from '../services/api';

const SEV_LABELS = {
  low: ['कम ख़तरा', 'Low Risk'],
  moderate: ['मध्यम ख़तरा', 'Moderate Risk'],
  high: ['गंभीर ख़तरा', 'High Risk'],
  treated: ['उपचार हो चुका', 'Treated'],
};

export default function ReportScreen({ lang, report, onBack, onSave, onAskGpt }) {
  const [tab, setTab] = useState('chemical');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);

  if (!report) return null;
  const rx = tab === 'chemical' ? report.chemical : report.organic;
  const sevLabel = (SEV_LABELS[report.severity] || SEV_LABELS.moderate)[lang === 'hi' ? 0 : 1];

  const toggleAudio = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text =
      lang === 'hi'
        ? `${report.diseaseName}। ${rx?.name} की ${rx?.amount} मात्रा ${rx?.perUnit} में मिलाकर ${rx?.timing} छिड़काव करें।`
        : `${report.diseaseName}. Mix ${rx?.amount} of ${rx?.name} per ${rx?.perUnit} and spray at ${rx?.timing}.`;
    setSpeaking(true);
    speakHindi(text, lang, () => setSpeaking(false));
  };

  const shareWhatsApp = () => {
    const txt = `Ram Agro AI रिपोर्ट\nरोग: ${report.diseaseName}\nदवा: ${rx?.name}\nमात्रा: ${rx?.amount} / ${rx?.perUnit}\nसमय: ${rx?.timing}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className="stack screen-in">
      <div className="page-top">
        <button onClick={onBack} className="spring-btn icon-circle-btn"><IconBack /></button>
        <h2 className="page-title">{lang === 'hi' ? 'जाँच रिपोर्ट' : 'Scan Report'}</h2>
        <button onClick={shareWhatsApp} className="spring-btn icon-circle-btn" aria-label="Share">📤</button>
      </div>

      {/* Leaf Image Banner */}
      <div className="card" style={{ padding: 0, overflow: 'hidden', position: 'relative', height: 176, background: 'linear-gradient(135deg,#166534,#22C55E)' }}>
        {report.imageUrl ? (
          <img src={report.imageUrl} alt={report.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <svg viewBox="0 0 340 160" style={{ width: '100%', height: '100%' }}>
            <path d="M68 82 Q170 22 272 82 Q170 142 68 82 Z" fill="#4ADE80" opacity="0.85" />
            <line x1="78" y1="82" x2="262" y2="82" stroke="#DCFCE7" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="145" cy="68" r="10" fill="#78350F" />
            <circle cx="204" cy="90" r="8" fill="#78350F" />
          </svg>
        )}
        <span className={`badge ${report.severity || 'moderate'}`} style={{ position: 'absolute', top: 12, left: 12, boxShadow: '0 4px 12px rgba(0,0,0,0.14)' }}>
          ● {sevLabel}
        </span>
      </div>

      {/* Diagnosis Summary + Hindi Listen */}
      <div className="card row-between" style={{ gap: 10 }}>
        <div>
          <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A' }}>{report.diseaseName}</h3>
          <p style={{ fontSize: 12, color: '#64748B', fontWeight: 600, marginTop: 3 }}>
            {report.subtitle}
          </p>
        </div>
        <button
          onClick={toggleAudio}
          className="spring-btn"
          style={{
            background: 'linear-gradient(135deg,#16A34A,#22C55E)',
            color: '#fff',
            padding: '9px 14px',
            borderRadius: 99,
            fontSize: 12.5,
            fontWeight: 800,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexShrink: 0,
            boxShadow: '0 6px 14px rgba(22,146,74,0.28)',
          }}
        >
          {speaking ? <span className="eq-bars"><span /><span /><span /><span /></span> : <IconSpeaker size={16} />}
          {speaking ? (lang === 'hi' ? 'रोकें' : 'Stop') : (lang === 'hi' ? 'सुनें' : 'Listen')}
        </button>
      </div>

      {/* Chemical / Organic Toggle */}
      <div className="seg-light">
        <button className={tab === 'chemical' ? 'active' : ''} onClick={() => setTab('chemical')}>
          🧪 {lang === 'hi' ? 'रासायनिक दवा' : 'Spray Medicine'}
        </button>
        <button className={tab === 'organic' ? 'active' : ''} onClick={() => setTab('organic')}>
          🌿 {lang === 'hi' ? 'जैविक / देसी' : 'Organic / Desi'}
        </button>
      </div>

      {/* Dosage Card */}
      <div className="card stack-sm screen-in" key={tab}>
        <div className="row" style={{ gap: 11 }}>
          <div
            className="squircle"
            style={{
              width: 44,
              height: 44,
              background: tab === 'chemical' ? 'linear-gradient(135deg,#38BDF8,#0284C7)' : 'linear-gradient(135deg,#4ADE80,#15803D)',
              fontSize: 20,
            }}
          >
            {tab === 'chemical' ? '💧' : '🌿'}
          </div>
          <div>
            <div style={{ fontSize: 15.5, fontWeight: 800, color: '#0F172A' }}>{rx?.name}</div>
            <div style={{ fontSize: 11.5, color: '#64748B', fontWeight: 600 }}>{rx?.type}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, textAlign: 'center', marginTop: 4 }}>
          <div style={{ background: '#EFF6FF', borderRadius: 16, padding: '10px 6px' }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#1D4ED8' }}>{rx?.amount}</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{rx?.perUnit}</div>
          </div>
          <div style={{ background: '#FFFBEB', borderRadius: 16, padding: '10px 6px' }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#B45309' }}>{rx?.timing}</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{lang === 'hi' ? 'सही समय' : 'Best Time'}</div>
          </div>
          <div style={{ background: '#ECFDF3', borderRadius: 16, padding: '10px 6px' }}>
            <div style={{ fontSize: 14, fontWeight: 800, color: '#15803D' }}>{rx?.repeat}</div>
            <div style={{ fontSize: 10.5, fontWeight: 700, color: '#64748B' }}>{lang === 'hi' ? 'दोहराएँ' : 'Repeat'}</div>
          </div>
        </div>
      </div>

      {/* Quick Care Tips */}
      <div className="card stack-sm">
        <h4 style={{ fontSize: 14.5, fontWeight: 800, color: '#0F172A' }}>
          {lang === 'hi' ? 'बचाव के आसान उपाय' : 'Prevention Tips'}
        </h4>
        {(report.tips || []).map((t, i) => (
          <div key={i} className="row" style={{ gap: 9, alignItems: 'flex-start', fontSize: 13, color: '#334155', lineHeight: 1.5 }}>
            <span style={{ width: 20, height: 20, borderRadius: 99, background: '#16A34A', color: '#fff', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, fontWeight: 900, flexShrink: 0, marginTop: 2 }}>✓</span>
            <span>{t}</span>
          </div>
        ))}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
        <button onClick={() => onAskGpt(report.diseaseName)} className="spring-btn btn-soft">
          🤖 {lang === 'hi' ? 'विशेषज्ञ से पूछें' : 'Ask AgriGPT'}
        </button>
        <button onClick={() => onSave(report)} className="spring-btn btn-primary">
          💾 {lang === 'hi' ? 'रिपोर्ट सेव करें' : 'Save Report'}
        </button>
      </div>
    </div>
  );
}
