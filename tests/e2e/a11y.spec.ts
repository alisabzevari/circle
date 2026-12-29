import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { detail, expectKey, openApp } from './helpers';

async function seriousViolations(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();
  return results.violations
    .filter((violation) => violation.impact === 'serious' || violation.impact === 'critical')
    .map((violation) => ({
      id: violation.id,
      impact: violation.impact,
      help: violation.help,
      nodes: violation.nodes.map((node) => ({
        target: node.target.join(' '),
        summary: node.failureSummary,
      })),
    }));
}

test.describe('accessibility', () => {
  test('has no serious or critical axe violations for the wheel, notation, guitar and piano diagrams', async ({
    page,
  }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page);

    expect(await seriousViolations(page)).toEqual([]);

    // Sharps and the scale keyboard with fingerings in a five-sharp key.
    await page.getByRole('button', { name: /^B major, 5 sharps/ }).click();
    await expectKey(page, 'B major', 'G♯ minor');
    await expect(detail(page).signatureAccidentals).toHaveCount(5);
    await expect(detail(page).scalePiano).toBeVisible();
    await expect(detail(page).scalePianoActiveKeys).toHaveCount(7);
    expect(await seriousViolations(page)).toEqual([]);

    // Chord notation, guitar and piano diagrams live in the Chords tab.
    await detail(page).chordsTab.click();
    await expect(detail(page).chordsPanel).toBeVisible();
    await expect(detail(page).guitarDiagrams).toHaveCount(7);
    expect(await seriousViolations(page)).toEqual([]);

    // Check the enharmonic spelling too, including the flat-coloured hub, six flats and C♭ major.
    await page.getByRole('button', { name: /^F♯ major, 6 sharps/ }).click();
    await page
      .getByRole('group', { name: 'Enharmonic spelling' })
      .getByRole('button', { name: 'G♭ major' })
      .click();
    await expect(page.locator('cotf-key-detail .title')).toHaveText('G♭ major');
    await expect(detail(page).signatureAccidentals).toHaveCount(6);

    expect(await seriousViolations(page)).toEqual([]);

    // The minor mode toggle and natural-minor scale keyboard are accessible too.
    await page
      .getByRole('group', { name: 'Scale mode' })
      .getByRole('button', { name: 'Minor' })
      .click();
    await expectKey(page, 'E♭ minor', 'G♭ major');
    await expect(detail(page).signatureAccidentals).toHaveCount(6);
    await detail(page).scaleTab.click();
    await expect(detail(page).scalePanel).toBeVisible();
    await expect(detail(page).scalePianoActiveKeys).toHaveCount(7);
    await expect(detail(page).intervals).toHaveText(['W', 'H', 'W', 'W', 'H', 'W', 'W']);
    expect(await seriousViolations(page)).toEqual([]);
  });
});
