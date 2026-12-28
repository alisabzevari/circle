import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';
import { openApp } from './helpers';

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
  test('has no serious or critical axe violations in light and dark themes', async ({ page }) => {
    test.slow();
    // Evaluate steady-state colours rather than a mid-transition frame after switching themes.
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openApp(page);

    expect(await seriousViolations(page)).toEqual([]);

    await page.getByRole('button', { name: 'Dark theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
    expect(await seriousViolations(page)).toEqual([]);

    // Check the enharmonic selection too, including the flat-coloured hub and minor ring.
    await page.getByRole('button', { name: /^F♯ major, 6 sharps/ }).click();
    await page
      .getByRole('group', { name: 'Enharmonic spelling' })
      .getByRole('button', { name: 'G♭ major' })
      .click();
    await expect(page.locator('cotf-key-detail .title')).toHaveText('G♭ major');

    expect(await seriousViolations(page)).toEqual([]);

    await page.getByRole('button', { name: 'Light theme' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    expect(await seriousViolations(page)).toEqual([]);
  });
});
