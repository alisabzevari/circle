import { registerSW } from 'virtual:pwa-register';
import type { AppStore } from '../state/app-store';

/**
 * Register the generated service worker (production builds only) and connect its
 * update lifecycle to the store, so the UI can show the "new version" prompt.
 */
export function initServiceWorker(store: AppStore): void {
  if (!import.meta.env.PROD) return;
  if (typeof navigator === 'undefined' || !('serviceWorker' in navigator)) return;

  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      store.setUpdateReady(true);
    },
    onRegisteredSW(_swUrl, registration) {
      if (!registration) return;
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'visible') {
          void registration.update().catch(() => undefined);
        }
      });
    },
    onRegisterError(error) {
      console.warn('[circle] Service worker registration failed', error);
    },
  });

  store.setUpdateHandler((reload) => {
    void updateSW(reload);
  });
}
