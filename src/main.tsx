import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { initTheme } from './lib/theme';
import './index.css';

initTheme();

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

