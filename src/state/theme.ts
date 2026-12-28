import type { ThemeMode } from './types';

/**
 * Apply a theme preference to the document. `system` removes the override so the CSS
 * `prefers-color-scheme` media query decides; explicit modes pin `data-theme`.
 */
export function applyTheme(mode: ThemeMode): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  if (mode === 'system') {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = mode;
  }
}
