import { expect, type Page } from '@playwright/test';

export const APP_PATH = '/circle/';

/** Open the app at its deployed base path, optionally with a query string. */
export async function openApp(page: Page, query = ''): Promise<void> {
  await page.goto(`${APP_PATH}${query}`);
  await expect(page.locator('cotf-wheel')).toBeVisible();
  await expect(page.locator('cotf-wheel g.outer-key')).toHaveCount(12);
}

export function detail(page: Page) {
  const root = page.locator('cotf-key-detail');
  return {
    root,
    title: root.locator('.title'),
    relative: root.locator('.relative-chip'),
    signature: root.locator('.signature-summary'),
    signatureStaff: root.locator('.signature-staff'),
    signatureAccidentals: root.locator('.signature-staff .staff-accidental'),
    chips: root.locator('.chip'),
    scale: root.locator('.note-name'),
    intervals: root.locator('.interval'),
    degreeNames: root.locator('.degree-names'),
    scalePiano: root.locator('.scale-piano-svg'),
    scalePianoActiveKeys: root.locator('.scale-piano-svg .piano-key.active'),
    rightHandFingers: root.locator('.fingering-row.right-hand .finger-value'),
    leftHandFingers: root.locator('.fingering-row.left-hand .finger-value'),
    tabs: root.getByRole('tab'),
    scaleTab: root.getByRole('tab', { name: 'Scale' }),
    chordsTab: root.getByRole('tab', { name: 'Chords' }),
    scalePanel: root.locator('#panel-scale'),
    chordsPanel: root.locator('#panel-chords'),
    chords: root.locator('.chord'),
    chordStaffs: root.locator('.chord-staff'),
    guitarDiagrams: root.locator('.guitar-svg'),
    pianoKeyboards: root.locator('.piano-svg'),
    spellingOptions: root.locator('.spelling-option'),
    spellingGroup: root.getByRole('group', { name: 'Enharmonic spelling' }),
  };
}

export async function expectKey(page: Page, name: string, relative: string): Promise<void> {
  const panel = detail(page);
  await expect(panel.title).toHaveText(name);
  await expect(panel.relative).toHaveText(`relative ${relative}`);
}

/** Query the deep active element inside the wheel's shadow root. */
export async function focusedWheelKey(page: Page): Promise<string | null> {
  return page.evaluate(() => {
    const shell = document.querySelector('app-shell');
    const wheel = shell?.shadowRoot?.querySelector('cotf-wheel');
    const active = wheel?.shadowRoot?.activeElement;
    return active?.getAttribute('data-key') ?? null;
  });
}
