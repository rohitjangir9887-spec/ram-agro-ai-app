import React, { useEffect, useState } from 'react';
import {
  Share2,
  Bookmark,
  MessageSquare,
  Camera,
  CheckCircle2,
  AlertTriangle,
  FlaskConical,
  Leaf,
  Droplets,
  Clock,
  Calendar,
} from 'lucide-react';
import { AppHeader, AudioControls, PrimaryButton, StatusBadge } from '../components/ui/UiKit';
import { NaturalLeafSvg } from '../components/AgriIcons';
import { speakHindi, stopSpeaking } from '../services/api';

const SEV = {
  low: { hi: 'हल्का स्तर', en: 'Low', tone: 'info' },
  moderate: { hi: 'मध्यम सावधानी', en: 'Moderate', tone: 'warning' },
  high: { hi: 'गंभीर सावधानी', en: 'High', tone: 'error' },
  healthy: { hi: 'स्वस्थ फसल', en: 'Healthy', tone: 'success' },
  treated: { hi: 'उपचार हो चुका', en: 'Treated', tone: 'success' },
};

export default function ReportScreen({ lang, report, onBack, onSave, onAskGpt, onScanAgain }) {
  const t = (hi, en) => (lang === 'en' ? en : hi);
  const [tab, setTab] = useState('natural');
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => () => stopSpeaking(), []);
  if (!report) return null;

  const rxNatural = report.natural || report.organic;
  const rxConv = report.conventional || report.chemical;
  const rx = tab === 'conventional' ? rxConv : rxNatural;
  const sev = SEV[report.severity] || SEV.moderate;
  const commonName = report.commonName || report.crop || '—';
  const symptoms = report.symptoms || report.tips || [];
  const nextSteps = report.nextSteps || report.tips || [];

  const toggleAudio = () => {
    if (speaking) { stopSpeaking(); setSpeaking(false); return; }
    const text = `${commonName} — ${report.diseaseName}। ${rx?.name || ''} ${rx?.amount || ''} ${rx?.perUnit || ''}।`;
    setSpeaking(true);
    speakHindi(text, lang, () => setSpeaking(false));
  };

  const shareReport = () => {
    const txt = `Ram Agro AI\n${t('पौधा', 'Plant')}: ${commonName} (${report.scientificName || ''})\n${t('समस्या', 'Issue')}: ${report.diseaseName}\n${rx?.name}: ${rx?.amount} / ${rx?.perUnit}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(txt)}`, '_blank');
  };

  return (
    <div className="stack screen-in">
      <AppHeader
        title={t('जाँच रिपोर्ट', 'Scan Report')}
        onBack={onBack}
        right={
          <>
            <button onClick={shareReport} className="btn-reset ra-icon-btn" aria-label="Share"><Share2 size={19} /></button>
            <button onClick={() => onSave(report)} className="btn-reset ra-icon-btn" aria-label="Save"><Bookmark size={19} /></button>
          </>
        }
      />

      <div style={{ position: 'relative', height: 190, borderRadius: 14, overflow: 'hidden', border: '1px solid var(--border)', background: 'var(--sage-card)' }}>
        {report.imageUrl ? (
          <img src={report.imageUrl} alt={report.diseaseName} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        ) : (
          <NaturalLeafSvg />
        )}
        <div style={{ position: 'absolute', top: 10, left: 10, display: 'flex', gap: 6 }}>
          <StatusBadge tone={sev.tone}>{t(sev.hi, sev.en)}</StatusBadge>
          {typeof report.confidence === 'number' && (
            <StatusBadge tone="info">{Math.round(report.confidence)}%</StatusBadge>
          )}
        </div>
      </div>

      <section className="ra-card stack-sm">
        <div className="row-between" style={{ alignItems: 'flex-start', gap: 10 }}>
          <div>
            <div className="ra-meta">
              {commonName}{report.scientificName && report.scientificName !== '—' ? ` · ` : ''}
              {report.scientificName && report.scientificName !== '—' && <em>{report.scientificName}</em>}
            </div>
            <h2 style={{ fontSize: 18, fontWeight: 700, marginTop: 2 }}>{report.diseaseName}</h2>
            <p className="ra-card-sub" style={{ marginTop: 2 }}>{report.subtitle || report.source}</p>
          </div>
          <AudioControls speaking={speaking} onToggle={toggleAudio} labelListen={t('सुनें', 'Listen')} labelStop={t('रोकें', 'Stop')} />
        </div>

        <div className="ra-card yellow-pale" style={{ padding: '9px 12px', display: 'flex', gap: 8, alignItems: 'flex-start' }}>
          <AlertTriangle size={16} color="var(--warning)" style={{ flexShrink: 0, marginTop: 2 }} />
          <span style={{ fontSize: 12, color: 'var(--warning)', lineHeight: 1.45 }}>
            {t('यह संदर्भ मार्गदर्शन है — उपयोग से पहले उत्पाद लेबल या नज़दीकी KVK विशेषज्ञ से पुष्टि करें।', 'Reference guidance only — verify with product label or local KVK expert before application.')}
          </span>
        </div>
      </section>

      {symptoms.length > 0 && (
        <section className="ra-card stack-xs">
          <h3 className="ra-card-title">{t('लक्षण व अगला कदम', 'Symptoms & Next Steps')}</h3>
          {nextSteps.map((step, i) => (
            <div key={i} className="row" style={{ alignItems: 'flex-start', gap: 8, fontSize: 13.5, color: 'var(--text-2)' }}>
              <CheckCircle2 size={16} color="var(--primary)" style={{ flexShrink: 0, marginTop: 2 }} />
              <span>{step}</span>
            </div>
          ))}
        </section>
      )}

      <div className="ra-seg">
        <button className={tab === 'natural' ? 'active' : ''} onClick={() => setTab('natural')}>
          <span className="row" style={{ justifyContent: 'center', gap: 5 }}><Leaf size={15} /> {t('प्राकृतिक उपाय', 'Natural')}</span>
        </button>
        <button className={tab === 'conventional' ? 'active' : ''} onClick={() => setTab('conventional')}>
          <span className="row" style={{ justifyContent: 'center', gap: 5 }}><FlaskConical size={15} /> {t('रासायनिक संदर्भ', 'Conventional')}</span>
        </button>
      </div>

      {rx && (
        <section className={`ra-card ${tab === 'natural' ? 'mint' : ''} stack-sm`}>
          <div className="row" style={{ gap: 10 }}>
            <div style={{ width: 38, height: 38, borderRadius: 99, background: tab === 'natural' ? 'var(--surface)' : 'var(--sky-card)', color: tab === 'natural' ? 'var(--primary)' : 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              {tab === 'natural' ? <Leaf size={18} /> : <FlaskConical size={18} />}
            </div>
            <div>
              <div className="ra-meta">{rx.type || (tab === 'natural' ? t('प्राकृतिक', 'Natural') : t('रासायनिक', 'Conventional'))}</div>
              <div style={{ fontSize: 15.5, fontWeight: 700, marginTop: 1 }}>{rx.name}</div>
            </div>
          </div>
          <div className="grid-3" style={{ textAlign: 'center' }}>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--green-tint)', color: 'var(--primary)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}><Droplets size={14} /></div>
              <div className="tabular" style={{ fontSize: 13.5, fontWeight: 700 }}>{rx.amount || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{rx.perUnit || ''}</div>
            </div>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--sky-card)', color: 'var(--info)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}><Clock size={14} /></div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{rx.timing || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{t('समय', 'Timing')}</div>
            </div>
            <div className="ra-card" style={{ padding: 10, borderRadius: 14 }}>
              <div style={{ width: 28, height: 28, borderRadius: 99, background: 'var(--yellow-card)', color: 'var(--warning)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 5px' }}><Calendar size={14} /></div>
              <div style={{ fontSize: 13, fontWeight: 700 }}>{rx.repeat || '—'}</div>
              <div className="ra-meta" style={{ fontSize: 11 }}>{t('अंतराल', 'Interval')}</div>
            </div>
          </div>
        </section>
      )}

      {(report.citations || []).length > 0 && (
        <div className="ra-meta">{t('संदर्भ:', 'Sources:')} {report.citations.join(' · ')}</div>
      )}

      <div className="grid-2">
        <PrimaryButton variant="soft" onClick={() => onAskGpt(report.diseaseName)}>
          <MessageSquare size={16} /> {t('AI से पूछें', 'Ask AI')}
        </PrimaryButton>
        <PrimaryButton onClick={() => onSave(report)}>
          <Bookmark size={16} /> {t('सेव करें', 'Save Report')}
        </PrimaryButton>
      </div>
      <PrimaryButton variant="outline" onClick={onScanAgain}>
        <Camera size={16} /> {t('दोबारा स्कैन करें', 'Scan Again')}
      </PrimaryButton>
    </div>
  );
}
