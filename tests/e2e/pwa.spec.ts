import { expect, test, type Page } from '@playwright/test';
import { detail, expectKey, openApp } from './helpers';

async function waitForServiceWorkerControl(
  page: Page,
): Promise<{ scope: string; scriptURL: string }> {
  return page.evaluate(async () => {
    const registration = await navigator.serviceWorker.ready;
    if (!navigator.serviceWorker.controller) {
      await new Promise<void>((resolve) => {
        navigator.serviceWorker.addEventListener('controllerchange', () => resolve(), {
          once: true,
        });
      });
    }
    const worker = registration.active ?? registration.waiting ?? registration.installing;
    if (!worker) throw new Error('Service worker registration has no worker');
    if (worker.state !== 'activated') {
      await new Promise<void>((resolve) => {
        worker.addEventListener('statechange', () => {
          if (worker.state === 'activated') resolve();
        });
      });
    }
    return { scope: registration.scope, scriptURL: worker.scriptURL };
  });
}

test.describe('PWA', () => {
  test('registers a service worker scoped to /circle/', async ({ page }) => {
    await openApp(page);
    const { scope, scriptURL } = await waitForServiceWorkerControl(page);

    expect(scope).toBe(new URL('/circle/', page.url()).toString());
    expect(scriptURL).toBe(new URL('/circle/sw.js', page.url()).toString());
    expect(await page.evaluate(() => navigator.serviceWorker.controller !== null)).toBe(true);
  });

  test('serves a valid web manifest and icons under the /circle/ base path', async ({ page }) => {
    await openApp(page);

    const manifestHref = await page.locator('link[rel="manifest"]').getAttribute('href');
    expect(manifestHref).toBe('/circle/manifest.webmanifest');
    const manifestUrl = new URL(manifestHref!, page.url()).toString();

    const response = await page.request.get(manifestUrl);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type']).toContain('application/manifest+json');
    const manifest = (await response.json()) as {
      name: string;
      short_name: string;
      start_url: string;
      scope: string;
      display: string;
      theme_color: string;
      background_color: string;
      icons: { src: string; sizes: string; type: string; purpose?: string }[];
    };

    expect(manifest.name).toBe('Circle — Circle of Fifths');
    expect(manifest.short_name).toBe('Circle');
    expect(manifest.start_url).toBe('/circle/');
    expect(manifest.scope).toBe('/circle/');
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#080c16');
    expect(manifest.background_color).toBe('#080c16');

    const sizes = manifest.icons.map((icon) => icon.sizes);
    expect(sizes).toContain('192x192');
    expect(sizes).toContain('512x512');
    expect(manifest.icons.some((icon) => icon.purpose === 'maskable')).toBe(true);

    for (const icon of manifest.icons) {
      expect(icon.type).toBe('image/png');
      const iconUrl = new URL(icon.src, manifestUrl).toString();
      expect(iconUrl.startsWith(new URL('/circle/', page.url()).toString())).toBe(true);
      const iconResponse = await page.request.get(iconUrl);
      expect(iconResponse.status()).toBe(200);
      expect(iconResponse.headers()['content-type']).toContain('image/png');
      const bytes = await iconResponse.body();
      // PNG signature followed by the IHDR chunk.
      expect([...bytes.subarray(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
      const width = bytes.readUInt32BE(16);
      const height = bytes.readUInt32BE(20);
      expect(`${width}x${height}`).toBe(icon.sizes);
    }

    for (const [selector, expectedPath] of [
      ['link[rel="icon"]', '/circle/favicon.svg'],
      ['link[rel="apple-touch-icon"]', '/circle/apple-touch-icon-180x180.png'],
    ] as const) {
      const href = await page.locator(selector).getAttribute('href');
      expect(href).toBe(expectedPath);
      const asset = await page.request.get(new URL(href!, page.url()).toString());
      expect(asset.status()).toBe(200);
    }
  });

  test('works offline after the first load, including a second offline reload', async ({
    page,
    context,
  }) => {
    await openApp(page);
    await waitForServiceWorkerControl(page);

    // Every subresource should now be precached. Go offline and reload.
    await context.setOffline(true);
    try {
      await page.reload({ waitUntil: 'load' });
      await expect(page.locator('cotf-wheel g.outer-key')).toHaveCount(12);
      await expectKey(page, 'C major', 'A minor');

      // Still fully interactive offline: select D major...
      await page.getByRole('button', { name: /^D major, 2 sharps/ }).click();
      await expectKey(page, 'D major', 'B minor');
      await expect(detail(page).scale).toHaveText(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
      await expect(page).toHaveURL(/\/circle\/\?key=D$/);

      // ...and a second offline reload keeps the selection and remains interactive.
      await page.reload({ waitUntil: 'load' });
      await expect(page.locator('cotf-wheel g.outer-key')).toHaveCount(12);
      await expectKey(page, 'D major', 'B minor');
      await expect(page).toHaveURL(/\/circle\/\?key=D$/);

      await page.getByRole('button', { name: /^A major, 3 sharps/ }).click();
      await expectKey(page, 'A major', 'F♯ minor');
      await expect(page).toHaveURL(/\/circle\/\?key=A$/);

      // Scale fingering and chord diagrams are available offline too.
      await expect(detail(page).scalePiano).toBeVisible();
      await expect(detail(page).scalePianoActiveKeys).toHaveCount(7);
      await detail(page).chordsTab.click();
      await expect(detail(page).chordsPanel).toBeVisible();
      await expect(detail(page).chordStaffs).toHaveCount(7);
      await expect(detail(page).guitarDiagrams).toHaveCount(7);
      await expect(detail(page).pianoKeyboards).toHaveCount(7);
      await detail(page).scaleTab.click();
      await expect(detail(page).signatureAccidentals).toHaveCount(3);

      // The enharmonic and major/minor toggles also work offline.
      await page.goto('/circle/?key=Gb');
      await expectKey(page, 'G♭ major', 'E♭ minor');
      await expect(detail(page).signatureAccidentals).toHaveCount(6);
      await page
        .getByRole('group', { name: 'Scale mode' })
        .getByRole('button', { name: 'Minor' })
        .click();
      await expectKey(page, 'E♭ minor', 'G♭ major');
      await expect(detail(page).signatureAccidentals).toHaveCount(6);
      await expect(page).toHaveURL(/\/circle\/\?key=Gb&mode=minor$/);
    } finally {
      await context.setOffline(false);
    }
  });
});
