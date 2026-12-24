import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/noto-sans-devanagari/400.css';
import '@fontsource/noto-sans-devanagari/500.css';
import '@fontsource/noto-sans-devanagari/600.css';
import '@fontsource/noto-sans-devanagari/700.css';
import './styles/components.css';
import { ThemeProvider } from './context/ThemeContext.jsx';
import App from './App.jsx';

class RootErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  render() {
    if (this.state.error) {
      return (
        <div style={{ padding: 20, fontFamily: 'sans-serif', background: '#F7F9F7', minHeight: '100vh', color: '#17211B' }}>
          <h2 style={{ color: '#176B45', marginBottom: 8 }}>Ram Agro AI</h2>
          <p style={{ fontSize: 14, marginBottom: 12 }}>ऐप लोड करने में समस्या आई। नीचे रीसेट बटन दबाएँ:</p>
          <pre style={{ fontSize: 12, background: '#fff', padding: 12, borderRadius: 10, border: '1px solid #DCE3DE', whiteSpace: 'pre-wrap', marginBottom: 14 }}>
            {String(this.state.error?.message || this.state.error)}
          </pre>
          <button
            onClick={() => { try { localStorage.removeItem('ram_agro_reports'); } catch {} window.location.reload(); }}
            style={{ background: '#176B45', color: '#fff', border: 'none', borderRadius: 10, padding: '12px 18px', fontWeight: 600 }}
          >
            रीलोड करें (Reload)
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

window.addEventListener('error', (e) => {
  const root = document.getElementById('root');
  if (root && !root.innerHTML.trim()) {
    root.innerHTML = `<div style="padding:20px;font-family:sans-serif;background:#F7F9F7;min-height:100vh;color:#17211B"><h2 style="color:#176B45">Ram Agro AI</h2><p style="font-size:14px">Load Error: ${String(e.message || 'Unknown')}</p></div>`;
  }
});

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <RootErrorBoundary>
      <ThemeProvider>
        <App />
      </ThemeProvider>
    </RootErrorBoundary>
  </React.StrictMode>
);
