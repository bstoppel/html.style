import { test, expect } from '@playwright/test';

/**
 * html.style.js, the optional enhancement script the starter loads. These
 * tests cover what it must NOT do as much as what it does: each one pins a
 * piece of code that was deleted because the platform already does the job.
 */

test.describe('html.style.js', () => {
  test('a Global Privacy Control signal adds nothing to the page (#131)', async ({ page }) => {
    // html.style has no tracking, so it has nothing to disable and nothing to
    // tell the visitor. It used to show a toast claiming it had disabled all
    // tracking, on every site that loaded it.
    await page.addInitScript(() => {
      Object.defineProperty(Navigator.prototype, 'globalPrivacyControl', {
        configurable: true,
        get: () => true,
      });
    });
    await page.goto('/');

    expect(await page.evaluate(() => navigator.globalPrivacyControl)).toBe(true);
    await expect(page.getByText(/opt-out signal|Privacy Preference Honored/)).toHaveCount(0);
    expect(await page.evaluate(() => 'disableAnalytics' in window)).toBe(false);
  });
});
