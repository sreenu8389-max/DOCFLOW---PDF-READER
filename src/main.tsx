import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { initTheme } from './lib/theme';
import { initI18n } from './lib/i18n';
import './index.css';

// Ensure pdfjs-dist v6+ ES2025 helpers work smoothly on older browsers & Android WebViews
if (typeof (Promise as unknown as { try?: unknown }).try !== 'function') {
  (Promise as unknown as { try: <T>(fn: (...args: unknown[]) => T, ...args: unknown[]) => Promise<T> }).try =
    function (fn, ...args) {
      return new Promise((resolve) => resolve(fn(...args)));
    };
}
if (typeof (Uint8Array.prototype as unknown as { toHex?: unknown }).toHex !== 'function') {
  (Uint8Array.prototype as unknown as { toHex: () => string }).toHex = function (this: Uint8Array) {
    let out = '';
    for (let i = 0; i < this.length; i++) {
      out += this[i].toString(16).padStart(2, '0');
    }
    return out;
  };
}

initTheme();
initI18n();

declare global {
  interface Window {
    __DOCFLOW_OFFLINE_READY__?: boolean;
  }
}

registerSW({
  immediate: true,
  onOfflineReady() {
    window.__DOCFLOW_OFFLINE_READY__ = true;
    window.dispatchEvent(new Event('docflow-offline-ready'));
  },
});

createRoot(document.getElementById('root')!).render(<App />);

