import { createRoot } from 'react-dom/client';
import { registerSW } from 'virtual:pwa-register';
import App from './App.tsx';
import { initEarlyPwaListeners } from './hooks/usePWAInstall.ts';
import './index.css';

initEarlyPwaListeners();

if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
  const updateSW = registerSW({
    immediate: true,
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      // Poll for updated Service Worker versions hourly so deployed site updates appear promptly
      window.setInterval(() => {
        if (navigator.onLine) {
          void registration.update().catch(() => {});
        }
      }, 60 * 60 * 1000);
    },
    onNeedRefresh() {
      void updateSW(true);
    },
  });
}

createRoot(document.getElementById('root')!).render(<App />);
