import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)

async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) return;

  try {
    // Drop legacy workers that cache-firsted index.html (caused 404 chunk loads)
    const regs = await navigator.serviceWorker.getRegistrations();
    for (const reg of regs) {
      // Keep going — new register below replaces controlling worker after activate
      void reg.update();
    }

    const reg = await navigator.serviceWorker.register('./sw.js', {
      updateViaCache: 'none',
    });
    await reg.update();

    // If a new worker is waiting, activate it immediately
    if (reg.waiting) {
      reg.waiting.postMessage({ type: 'SKIP_WAITING' });
    }
    reg.addEventListener('updatefound', () => {
      const worker = reg.installing;
      if (!worker) return;
      worker.addEventListener('statechange', () => {
        if (worker.state === 'installed' && navigator.serviceWorker.controller) {
          // New version ready — reload once to pick up fresh HTML/chunk map
          if (!sessionStorage.getItem('csb_sw_reloaded')) {
            sessionStorage.setItem('csb_sw_reloaded', '1');
            window.location.reload();
          }
        }
      });
    });
  } catch {
    /* non-fatal */
  }
}

window.addEventListener('load', () => {
  void registerServiceWorker();
});