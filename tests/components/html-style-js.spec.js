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
