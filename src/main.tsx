import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';

// Bloquear orientación en vertical cuando el navegador/PWA lo permite (Android Chrome PWA)
const tryLockPortrait = () => {
  const orientation = window.screen?.orientation as
    | (ScreenOrientation & { lock?: (mode: string) => Promise<void> })
    | undefined;
  if (orientation && typeof orientation.lock === 'function') {
    orientation.lock('portrait-primary').catch(() => {
      // iOS Safari y navegadores de escritorio ignoran orientation.lock; se cubre con el aviso CSS
    });
  }
};

window.addEventListener('load', tryLockPortrait);
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') tryLockPortrait();
});

// Registrar Service Worker para soporte PWA instalable (compatible con subruta /La-Odisea/)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => {
      // Silencioso en entornos sin soporte SW
    });
  });
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
