import { expect, test } from '@playwright/test';
import { detail, expectKey, focusedWheelKey, openApp } from './helpers';

test.describe('circle of fifths', () => {
  test('cold load renders 12 major buttons and 12 minor labels with C selected', async ({
    page,
  }) => {
    await openApp(page);

    const wheel = page.locator('cotf-wheel');
    await expect(wheel.getByRole('group', { name: 'Circle of fifths' })).toBeVisible();

    const majors = wheel.locator('g.outer-key');
    const minors = wheel.locator('g.inner-key');
    await expect(majors).toHaveCount(12);
    await expect(minors).toHaveCount(12);
    await expect(wheel.locator('g.outer-key[role="button"]')).toHaveCount(12);
    await expect(wheel.locator('g.outer-key[aria-pressed="true"]')).toHaveCount(1);
    await expect(wheel.locator('g[data-key="C"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(wheel.locator('g[data-key="C"]')).toHaveAttribute('tabindex', '0');
    await expect(wheel.locator('g[data-key="G"]')).toHaveAttribute('tabindex', '-1');

    await expect(wheel.locator('.outer-label')).toHaveText([
      'C',
      'G',
      'D',
      'A',
      'E',
      'B',
      'F♯',
      'D♭',
      'A♭',
      'E♭',
      'B♭',
      'F',
    ]);
    await expect(wheel.locator('.inner-label')).toHaveText([
      'Am',
      'Em',
      'Bm',
      'F♯m',
      'C♯m',
      'G♯m',
      'D♯m',
      'B♭m',
      'Fm',
      'Cm',
      'Gm',
      'Dm',
    ]);
    // The minor ring is decorative for assistive tech: only 12 buttons are exposed on the wheel.
    await expect(wheel.locator('.inner-ring')).toHaveAttribute('aria-hidden', 'true');

    await expect(wheel.locator('.hub-tonic')).toHaveText('C');
    await expect(wheel.locator('.hub-relative')).toHaveText('rel. A minor');

    await expectKey(page, 'C major', 'A minor');
    const panel = detail(page);
    await expect(panel.tabs).toHaveText(['Scale', 'Chords']);
    await expect(panel.scaleTab).toHaveAttribute('aria-selected', 'true');
    await expect(panel.chordsTab).toHaveAttribute('aria-selected', 'false');
    await expect(panel.scalePanel).toBeVisible();
    await expect(panel.chordsPanel).toBeHidden();
    await expect(panel.signature).toHaveText('No sharps or flats');
    await expect(panel.signatureStaff).toBeVisible();
    await expect(panel.signatureAccidentals).toHaveCount(0);
    await expect(panel.signatureStaff.locator('.staff-clef')).toHaveText('𝄞');
    await expect(panel.scale).toHaveText(['C', 'D', 'E', 'F', 'G', 'A', 'B']);
    await expect(panel.intervals).toHaveText(['W', 'W', 'H', 'W', 'W', 'W', 'H']);
    await expect(panel.degreeNames).toHaveText(
      'Tonic · Supertonic · Mediant · Subdominant · Dominant · Submediant · Leading tone',
    );
    await expect(panel.scalePiano).toBeVisible();
    await expect(panel.scalePiano).toHaveAttribute('viewBox', '0 0 224 100');
    await expect(panel.scalePiano.locator('.piano-key')).toHaveCount(12);
    await expect(panel.scalePianoActiveKeys).toHaveCount(7);
    await expect(
      panel.scalePiano.locator('.scale-finger-marker.right-hand .scale-finger-number'),
    ).toHaveText(['1·5', '2', '3', '1', '2', '3', '4']);
    await expect(
      panel.scalePiano.locator('.scale-finger-marker.left-hand .scale-finger-number'),
    ).toHaveText(['5·1', '4', '3', '2', '1', '3', '2']);
    await expect(panel.rightHandFingers).toHaveText(['1', '2', '3', '1', '2', '3', '4', '5']);
    await expect(panel.leftHandFingers).toHaveText(['5', '4', '3', '2', '1', '3', '2', '1']);

    await panel.chordsTab.click();
    await expect(panel.scaleTab).toHaveAttribute('aria-selected', 'false');
    await expect(panel.chordsTab).toHaveAttribute('aria-selected', 'true');
    await expect(panel.scalePanel).toBeHidden();
    await expect(panel.chordsPanel).toBeVisible();
    await expect(panel.chords).toHaveCount(7);
    await expect(panel.chordStaffs).toHaveCount(7);
    await expect(panel.guitarDiagrams).toHaveCount(7);
    await expect(panel.pianoKeyboards).toHaveCount(7);
    // Every chord card shows notation, guitar diagram and piano keys.
    const tonic = panel.chords.nth(0);
    await expect(tonic.locator('.staff-notehead')).toHaveCount(3);
    await expect(tonic.locator('.guitar-dot')).toHaveCount(3);
    await expect(tonic.locator('.guitar-open')).toHaveCount(2);
    await expect(tonic.locator('.guitar-muted')).toHaveCount(1);
    await expect(tonic.locator('.piano-key')).toHaveCount(25);
    await expect(tonic.locator('.piano-key.active')).toHaveCount(3);
    await expect(tonic.locator('.piano-key.root')).toHaveCount(1);
    await expect(tonic.locator('.piano-svg')).toHaveAttribute('viewBox', '0 0 240 54');
    await expect(tonic.locator('figcaption')).toHaveText(['Notation', 'Guitar', 'Piano']);
    await expect(page).toHaveURL(/\/circle\/$/);
  });

  test('clicking D major updates the panel, URL, hub and persisted selection', async ({ page }) => {
    await openApp(page);

    await page.getByRole('button', { name: /^D major, 2 sharps/ }).click();

    await expectKey(page, 'D major', 'B minor');
    await expect(detail(page).signature).toHaveText('2 sharps');
    await expect(detail(page).chips).toHaveText(['F♯', 'C♯']);
    await expect(detail(page).signatureStaff).toHaveAttribute(
      'aria-label',
      'Key signature on a treble staff: 2 sharps (F♯, C♯)',
    );
    await expect(detail(page).signatureAccidentals).toHaveCount(2);
    await expect(detail(page).signatureAccidentals).toHaveText(['♯', '♯']);
    await expect(detail(page).scale).toHaveText(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
    await expect(detail(page).intervals).toHaveText(['W', 'W', 'H', 'W', 'W', 'W', 'H']);
    await detail(page).chordsTab.click();
    await expect(detail(page).chordsPanel).toBeVisible();
    await expect(detail(page).chords).toHaveText([
      /I\s*D major\s*D F♯ A/,
      /ii\s*E minor\s*E G B/,
      /iii\s*F♯ minor\s*F♯ A C♯/,
      /IV\s*G major\s*G B D/,
      /V\s*A major\s*A C♯ E/,
      /vi\s*B minor\s*B D F♯/,
      /vii°\s*C♯ diminished\s*C♯ E G/,
    ]);

    // D major's tonic chord: D F♯ A on the staff, xx0232 on guitar, D/F♯/A on piano.
    const dMajor = detail(page).chords.nth(0);
    await expect(dMajor.locator('.staff-notehead')).toHaveCount(3);
    await expect(dMajor.locator('.staff-accidental')).toHaveCount(1);
    await expect(dMajor.locator('.staff-accidental')).toHaveText('♯');
    await expect(dMajor.locator('.guitar-dot')).toHaveCount(3);
    await expect(dMajor.locator('.guitar-open')).toHaveCount(1);
    await expect(dMajor.locator('.guitar-muted')).toHaveCount(2);
    await expect(dMajor.locator('.piano-key')).toHaveCount(25);
    await expect(dMajor.locator('.piano-key.active')).toHaveCount(3);
    await expect(dMajor.locator('.piano-key.root')).toHaveCount(1);

    await expect(page).toHaveURL(/\/circle\/\?key=D$/);
    await expect(page.locator('cotf-wheel g[data-key="D"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('cotf-wheel g[data-key="C"]')).toHaveAttribute(
      'aria-pressed',
      'false',
    );
    await expect(page.locator('cotf-wheel .hub-tonic')).toHaveText('D');
    await expect(page.locator('cotf-wheel .hub-relative')).toHaveText('rel. B minor');

    // Only the relative minor wedge is highlighted.
    await expect(page.locator('cotf-wheel g.inner-key.related .inner-label')).toHaveText('Bm');
    await expect(page.locator('cotf-wheel g.inner-key.related')).toHaveCount(1);

    // Selection survives a reload via localStorage.
    await page.reload();
    await expect(page.locator('cotf-wheel g.outer-key')).toHaveCount(12);
    await expectKey(page, 'D major', 'B minor');
    await expect(page).toHaveURL(/\/circle\/\?key=D$/);
  });

  test('the header toggle switches between major and relative minor scales', async ({ page }) => {
    await openApp(page);

    const modeGroup = page.getByRole('group', { name: 'Scale mode' });
    const majorButton = modeGroup.getByRole('button', { name: 'Major' });
    const minorButton = modeGroup.getByRole('button', { name: 'Minor' });
    await expect(majorButton).toHaveAttribute('aria-pressed', 'true');
    await expect(minorButton).toHaveAttribute('aria-pressed', 'false');

    await minorButton.click();

    await expectKey(page, 'A minor', 'C major');
    await expect(page).toHaveURL(/\/circle\/\?key=C&mode=minor$/);
    await expect(majorButton).toHaveAttribute('aria-pressed', 'false');
    await expect(minorButton).toHaveAttribute('aria-pressed', 'true');

    const wheel = page.locator('cotf-wheel');
    await expect(wheel.locator('svg')).toHaveClass(/mode-minor/);
    await expect(wheel.locator('.outer-label')).toHaveText([
      'Am',
      'Em',
      'Bm',
      'F♯m',
      'C♯m',
      'G♯m',
      'D♯m',
      'B♭m',
      'Fm',
      'Cm',
      'Gm',
      'Dm',
    ]);
    await expect(wheel.locator('.inner-label')).toHaveText([
      'C',
      'G',
      'D',
      'A',
      'E',
      'B',
      'F♯',
      'D♭',
      'A♭',
      'E♭',
      'B♭',
      'F',
    ]);
    await expect(wheel.locator('g[data-key="C"]')).toHaveAttribute(
      'aria-label',
      'Am (A minor), no sharps or flats, relative C major',
    );
    await expect(wheel.locator('.hub-tonic')).toHaveText('A');
    await expect(wheel.locator('.hub-mode')).toHaveText('minor');
    await expect(wheel.locator('.hub-relative')).toHaveText('rel. C major');

    await expect(detail(page).signature).toHaveText('No sharps or flats');
    await expect(detail(page).scale).toHaveText(['A', 'B', 'C', 'D', 'E', 'F', 'G']);
    await expect(detail(page).degreeNames).toHaveText(
      'Tonic · Supertonic · Mediant · Subdominant · Dominant · Submediant · Subtonic',
    );
    await detail(page).chordsTab.click();
    await expect(detail(page).chordsPanel).toBeVisible();
    await expect(detail(page).chords).toHaveCount(7);
    await expect(detail(page).chords.nth(0)).toHaveText(/i\s*A minor\s*A C E/);
    await expect(detail(page).chords.nth(1)).toHaveText(/ii°\s*B diminished\s*B D F/);
    await detail(page).scaleTab.click();
    await expect(detail(page).scalePanel).toBeVisible();

    // Selecting a wheel segment in minor mode selects its relative minor key.
    await wheel.getByRole('button', { name: /^Bm \(B minor\), 2 sharps/ }).click();
    await expectKey(page, 'B minor', 'D major');
    await expect(page).toHaveURL(/\/circle\/\?key=D&mode=minor$/);
    await expect(detail(page).signature).toHaveText('2 sharps');
    await expect(detail(page).scale).toHaveText(['B', 'C♯', 'D', 'E', 'F♯', 'G', 'A']);

    // Mode and key survive a reload via the URL and localStorage.
    await page.reload();
    await expect(wheel.locator('svg')).toHaveClass(/mode-minor/);
    await expectKey(page, 'B minor', 'D major');
    await expect(page).toHaveURL(/\/circle\/\?key=D&mode=minor$/);

    // Switching back returns to the major key for the same slot and drops ?mode.
    await majorButton.click();
    await expectKey(page, 'D major', 'B minor');
    await expect(page).toHaveURL(/\/circle\/\?key=D$/);
    await expect(detail(page).scale).toHaveText(['D', 'E', 'F♯', 'G', 'A', 'B', 'C♯']);
  });

  test('keyboard-only navigation: Tab reaches the wheel, arrows select, Home/End jump', async ({
    page,
  }) => {
    await openApp(page);

    let focused = false;
    for (let attempt = 0; attempt < 12; attempt += 1) {
      await page.keyboard.press('Tab');
      if ((await focusedWheelKey(page)) !== null) {
        focused = true;
        break;
      }
    }
    expect(focused).toBe(true);
    expect(await focusedWheelKey(page)).toBe('C');

    await page.keyboard.press('ArrowRight');
    await expect(page.locator('cotf-wheel g[data-key="G"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(await focusedWheelKey(page)).toBe('G');
    await expectKey(page, 'G major', 'E minor');
    await expect(page).toHaveURL(/\/circle\/\?key=G$/);

    await page.keyboard.press('ArrowRight');
    await page.keyboard.press('Enter');
    expect(await focusedWheelKey(page)).toBe('D');
    await expectKey(page, 'D major', 'B minor');
    await expect(page).toHaveURL(/\/circle\/\?key=D$/);

    await page.keyboard.press('ArrowLeft');
    await expectKey(page, 'G major', 'E minor');
    await page.keyboard.press('End');
    expect(await focusedWheelKey(page)).toBe('F');
    await expectKey(page, 'F major', 'D minor');
    await page.keyboard.press('Home');
    expect(await focusedWheelKey(page)).toBe('C');
    await expectKey(page, 'C major', 'A minor');

    // The wheel is a single tab stop: pressing Tab moves focus out of it.
    await page.keyboard.press('Tab');
    expect(await focusedWheelKey(page)).toBeNull();
  });

  test('the enharmonic toggle switches F♯ ↔ G♭ across wheel, panel and URL', async ({ page }) => {
    await openApp(page);

    await page.getByRole('button', { name: /^F♯ major, 6 sharps/ }).click();
    await expectKey(page, 'F♯ major', 'D♯ minor');
    await expect(page).toHaveURL(/\/circle\/\?key=F%23$/);
    await expect(detail(page).chips).toHaveText(['F♯', 'C♯', 'G♯', 'D♯', 'A♯', 'E♯']);
    await expect(detail(page).scale).toHaveText(['F♯', 'G♯', 'A♯', 'B', 'C♯', 'D♯', 'E♯']);
    await expect(page.locator('cotf-wheel .outer-label').nth(6)).toHaveText('F♯');
    await expect(page.locator('cotf-wheel .inner-label').nth(6)).toHaveText('D♯m');

    const spelling = detail(page).spellingGroup;
    await expect(spelling).toBeVisible();
    await expect(detail(page).spellingOptions).toHaveText(['F♯ major', 'G♭ major']);
    await spelling.getByRole('button', { name: 'G♭ major' }).click();

    await expectKey(page, 'G♭ major', 'E♭ minor');
    await expect(page).toHaveURL(/\/circle\/\?key=Gb$/);
    await expect(detail(page).signature).toHaveText('6 flats');
    await expect(detail(page).chips).toHaveText(['B♭', 'E♭', 'A♭', 'D♭', 'G♭', 'C♭']);
    await expect(detail(page).signatureAccidentals).toHaveCount(6);
    await expect(detail(page).signatureAccidentals).toHaveText(['♭', '♭', '♭', '♭', '♭', '♭']);
    await expect(detail(page).scale).toHaveText(['G♭', 'A♭', 'B♭', 'C♭', 'D♭', 'E♭', 'F']);
    // C♭ major (IV) sits on a ledger line below the staff and needs three flat accidentals.
    const cFlatMajor = detail(page).chords.nth(3);
    await expect(cFlatMajor.locator('.staff-ledger')).toHaveCount(1);
    await expect(cFlatMajor.locator('.staff-accidental')).toHaveText(['♭', '♭', '♭']);
    await expect(page.locator('cotf-wheel .outer-label').nth(6)).toHaveText('G♭');
    await expect(page.locator('cotf-wheel .inner-label').nth(6)).toHaveText('E♭m');
    await expect(page.locator('cotf-wheel .hub-tonic')).toHaveText('G♭');
    await expect(page.locator('cotf-wheel .hub-relative')).toHaveText('rel. E♭ minor');
    await expect(page.locator('cotf-wheel g[data-key="Gb"]')).toHaveAttribute(
      'aria-label',
      'G♭ major, 6 flats, relative E♭ minor',
    );
    await expect(page.locator('cotf-wheel g[data-key="Gb"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );

    // Toggle back with the panel control.
    await spelling.getByRole('button', { name: 'F♯ major' }).click();
    await expectKey(page, 'F♯ major', 'D♯ minor');
    await expect(page).toHaveURL(/\/circle\/\?key=F%23$/);
    await expect(page.locator('cotf-wheel .outer-label').nth(6)).toHaveText('F♯');

    // Deep-linking the flat spelling survives a reload, and the wheel remembers it when
    // navigating away and back with the keyboard.
    await page.goto('/circle/?key=Gb');
    await expect(page.locator('cotf-wheel g.outer-key')).toHaveCount(12);
    await expectKey(page, 'G♭ major', 'E♭ minor');
    await page.locator('cotf-wheel g[data-key="Gb"]').focus();
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('cotf-wheel g[data-key="Db"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await page.keyboard.press('ArrowLeft');
    await expect(page.locator('cotf-wheel g[data-key="Gb"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('cotf-wheel .outer-label').nth(6)).toHaveText('G♭');
    await expect(page).toHaveURL(/\/circle\/\?key=Gb$/);
  });

  test('other keys do not offer the enharmonic toggle', async ({ page }) => {
    await openApp(page);
    await page.getByRole('button', { name: /^E♭ major, 3 flats/ }).click();
    await expectKey(page, 'E♭ major', 'C minor');
    await expect(page).toHaveURL(/\/circle\/\?key=Eb$/);
    await expect(detail(page).spellingGroup).toHaveCount(0);
    await expect(detail(page).scale).toHaveText(['E♭', 'F', 'G', 'A♭', 'B♭', 'C', 'D']);
    await expect(detail(page).chords.nth(0)).toHaveText(/I\s*E♭ major\s*E♭ G B♭/);
  });
});

test.describe('dark-only theme', () => {
  test('always renders the dark theme and has no theme selector, even when the OS prefers light', async ({
    page,
  }) => {
    await page.emulateMedia({ colorScheme: 'light' });
    await openApp(page);

    const root = page.locator('html');
    await expect(root).not.toHaveAttribute('data-theme', /.*/);
    await expect(page.locator('theme-toggle')).toHaveCount(0);
    await expect(page.getByRole('group', { name: 'Color theme' })).toHaveCount(0);
    await expect(page.getByRole('button', { name: /theme/i })).toHaveCount(0);

    await expect(page.locator('meta[name="theme-color"]')).toHaveCount(1);
    await expect(page.locator('meta[name="theme-color"]')).toHaveAttribute('content', '#080c16');
    await expect(page.locator('meta[name="color-scheme"]')).toHaveAttribute('content', 'dark');
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe('rgb(8, 12, 22)');
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.documentElement).colorScheme))
      .toBe('dark');

    // Legacy stored preferences from the old theme toggle are ignored without breaking boot.
    await page.evaluate(() => {
      localStorage.setItem('circle:prefs:v1', JSON.stringify({ selectedKey: 'E', theme: 'light' }));
    });
    await page.reload();
    await expectKey(page, 'E major', 'C♯ minor');
    await expect
      .poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor))
      .toBe('rgb(8, 12, 22)');
  });
});

test.describe('deep links and layout', () => {
  test('a valid ?key=A deep link selects A major', async ({ page }) => {
    await openApp(page, '?key=A');

    await expectKey(page, 'A major', 'F♯ minor');
    await expect(detail(page).chips).toHaveText(['F♯', 'C♯', 'G♯']);
    await expect(detail(page).scale).toHaveText(['A', 'B', 'C♯', 'D', 'E', 'F♯', 'G♯']);
    await expect(page.locator('cotf-wheel g[data-key="A"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('cotf-wheel .hub-tonic')).toHaveText('A');
    await expect(page).toHaveURL(/\/circle\/\?key=A$/);
  });

  test('a valid ?key=A&mode=minor deep link selects F♯ minor', async ({ page }) => {
    await openApp(page, '?key=A&mode=minor');

    await expectKey(page, 'F♯ minor', 'A major');
    await expect(detail(page).scale).toHaveText(['F♯', 'G♯', 'A', 'B', 'C♯', 'D', 'E']);
    await expect(page.locator('cotf-wheel svg')).toHaveClass(/mode-minor/);
    await expect(page.locator('cotf-wheel g[data-key="A"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator('cotf-wheel g[data-key="A"]')).toHaveAttribute(
      'aria-label',
      'F♯m (F♯ minor), 3 sharps, relative A major',
    );
    await expect(page).toHaveURL(/\/circle\/\?key=A&mode=minor$/);
  });

  test('an invalid ?key=H falls back safely to C major', async ({ page }) => {
    await openApp(page, '?key=H');

    await expectKey(page, 'C major', 'A minor');
    await expect(page.locator('cotf-wheel g[data-key="C"]')).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(detail(page).scale).toHaveText(['C', 'D', 'E', 'F', 'G', 'A', 'B']);

    // The app still works normally after the invalid deep link.
    await page.getByRole('button', { name: /^G major, 1 sharp/ }).click();
    await expectKey(page, 'G major', 'E minor');
    await expect(page).toHaveURL(/\/circle\/\?key=G$/);
  });

  test('no horizontal scrolling at 320 px, wheel and panel remain usable', async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 640 });
    await openApp(page);

    const overflow = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(overflow.document).toBeLessThanOrEqual(overflow.viewport);
    expect(overflow.body).toBeLessThanOrEqual(overflow.viewport);

    const hitBox = await page.locator('cotf-wheel g[data-key="C"]').boundingBox();
    expect(hitBox?.width ?? 0).toBeGreaterThanOrEqual(44);

    // The scale keyboard and fingering rows fit the narrow card too.
    await expect(detail(page).scalePiano).toBeVisible();
    expect((await detail(page).scalePiano.boundingBox())?.width ?? 0).toBeGreaterThan(200);

    // All three chord diagrams fit the narrow card without clipping or overflow.
    await detail(page).chordsTab.click();
    await expect(detail(page).chordsPanel).toBeVisible();
    await expect(detail(page).chordStaffs).toHaveCount(7);
    await expect(detail(page).guitarDiagrams).toHaveCount(7);
    await expect(detail(page).pianoKeyboards).toHaveCount(7);
    for (const svg of await detail(page).chordStaffs.all()) {
      expect((await svg.boundingBox())?.width ?? 0).toBeGreaterThan(40);
    }

    await page.getByRole('button', { name: /^F♯ major, 6 sharps/ }).click();
    await expectKey(page, 'F♯ major', 'D♯ minor');
    await page.getByRole('button', { name: 'G♭ major' }).click();
    await expectKey(page, 'G♭ major', 'E♭ minor');

    const afterToggle = await page.evaluate(() => ({
      document: document.documentElement.scrollWidth,
      viewport: window.innerWidth,
    }));
    expect(afterToggle.document).toBeLessThanOrEqual(afterToggle.viewport);
  });
});
