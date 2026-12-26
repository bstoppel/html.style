import { test, expect } from '@playwright/test';

/**
 * html.style.js, the optional enhancement script the starter loads. These
 * tests cover what it must NOT do as much as what it does: each one pins a
 * piece of code that was deleted because the platform already does the job.
 */

/**
 * Serve a page that loads html.style.js, with `body` already in the markup.
 * The deleted enhancements bound their listeners once, on DOMContentLoaded,
 * so content added afterwards would pass these tests whatever the script did.
 */
async function fixture(page, body) {
  await page.route('**/fixture.html', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <title>html.style.js fixture</title>
  <link rel="stylesheet" href="css/html.style.css">
  <script type="module" src="js/html.style.js"></script>
</head>
<body>
${body}
</body>
</html>`,
    })
  );
  await page.goto('/fixture.html');
}

test.describe('html.style.js', () => {
  test('a novalidate form submits; html.style.js does not override the author (#135)', async ({ page }) => {
    await page.route('**/sent.html*', (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>sent</title>' })
    );
    await fixture(
      page,
      `<form action="sent.html" novalidate>
        <label>Name <input name="name" required></label>
        <button>Send</button>
      </form>`
    );

    await page.getByRole('button', { name: 'Send' }).click();
    await expect(page).toHaveURL(/sent\.html/);
  });

  test('a validating form is still blocked by the browser itself (#135)', async ({ page }) => {
    let submitted = false;
    await page.route('**/sent.html*', (route) => {
      submitted = true;
      return route.fulfill({ contentType: 'text/html', body: '<!DOCTYPE html><title>sent</title>' });
    });
    await fixture(
      page,
      `<form action="sent.html">
        <label>Name <input name="name" required></label>
        <button>Send</button>
      </form>`
    );

    await page.getByRole('button', { name: 'Send' }).click();
    // Native interactive validation blocks the submit and focuses the field.
    await expect(page.getByRole('textbox', { name: 'Name' })).toBeFocused();
    await expect(page).toHaveURL(/fixture\.html/);
    expect(submitted).toBe(false);
  });

  test('the skip link updates the hash and moves the focus starting point (#134)', async ({ page }) => {
    await page.goto('/');

    // The skip link is the first focusable element on the starter.
    await page.keyboard.press('Tab');
    await expect(page.locator('.skip-link')).toBeFocused();
    await page.keyboard.press('Enter');

    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#main-content');
    expect(await page.evaluate(() => document.querySelector(':target')?.id)).toBe('main-content');

    // <main> is not focusable, but fragment navigation still moves the
    // sequential focus starting point there, so the next Tab lands inside it.
    await page.keyboard.press('Tab');
    expect(
      await page.evaluate(() => !!document.activeElement?.closest('#main-content'))
    ).toBe(true);
  });

  test('a link to an id that is not a CSS selector works (#134)', async ({ page }) => {
    const errors = [];
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

    await fixture(
      page,
      `<a href="#1">Section one</a>
      <section id="1" style="margin-block-start: 200vh"><h2>One</h2></section>`
    );

    await page.getByRole('link', { name: 'Section one' }).click();
    await expect.poll(() => page.evaluate(() => location.hash)).toBe('#1');
    expect(errors).toEqual([]);
  });

  test('smooth scrolling comes from CSS, and only without reduced motion (#134)', async ({ page }) => {
    await page.goto('/');
    const behaviour = () =>
      page.evaluate(() => getComputedStyle(document.documentElement).scrollBehavior);

    await page.emulateMedia({ reducedMotion: 'no-preference' });
    expect(await behaviour()).toBe('smooth');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    expect(await behaviour()).toBe('auto');
  });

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
