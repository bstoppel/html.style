import { test, expect } from '@playwright/test';
import fs from 'node:fs';

/**
 * ADR-0006: everything html.style ships works under a strict Content Security
 * Policy with Trusted Types. These tests serve pages with that policy as a
 * response header and fail on any violation.
 *
 * http-server cannot set headers, so page.route adds the header to each
 * document response.
 */

const CSP =
  "script-src 'self'; object-src 'none'; base-uri 'self'; require-trusted-types-for 'script'";

/** Every element the build ships, from the same manifest editors read. */
const TAGS = JSON.parse(fs.readFileSync('dist/custom-elements.json', 'utf8'))
  .modules.flatMap((m) => m.declarations ?? [])
  .filter((d) => d.customElement && d.tagName)
  .map((d) => d.tagName);

/**
 * Serve every document with the policy, and collect every sign of a
 * violation: the securitypolicyviolation event (CSP and Trusted Types both
 * fire it), page errors (a Trusted Types sink throws a TypeError), and console
 * errors (the browser logs each refusal).
 */
async function enforce(page, fixtures = {}) {
  const problems = [];
  page.on('pageerror', (e) => problems.push(`pageerror: ${e}`));
  page.on('console', (m) => m.type() === 'error' && problems.push(`console: ${m.text()}`));

  await page.addInitScript(() => {
    window.__violations = [];
    document.addEventListener('securitypolicyviolation', (e) => {
      window.__violations.push(
        `${e.effectiveDirective} blocked ${e.blockedURI || 'inline'} (${e.sourceFile}:${e.lineNumber})`
      );
    });
  });

  await page.route('**/*', async (route) => {
    if (route.request().resourceType() !== 'document') return route.continue();
    const url = new URL(route.request().url());
    const fixture = fixtures[url.pathname];
    if (fixture) url.pathname = fixture.from;
    const response = await route.fetch({ url: url.href });
    return route.fulfill({
      response,
      body: fixture ? fixture.transform(await response.text()) : undefined,
      headers: { ...response.headers(), 'content-security-policy': CSP },
    });
  });

  return async () => [...problems, ...(await page.evaluate(() => window.__violations))];
}

/**
 * Remove inline <script> elements and inline event handlers. The browser parses
 * the markup, because a regular expression can miss a tag that a browser still
 * runs. DOMParser runs no scripts. Call this before enforce(), while the page
 * has no policy: parseFromString is a Trusted Types sink.
 */
function stripInlineScripts(page, html) {
  return page.evaluate((source) => {
    const doc = new DOMParser().parseFromString(source, 'text/html');
    for (const script of doc.querySelectorAll('script:not([src])')) script.remove();
    for (const element of doc.querySelectorAll('*')) {
      for (const name of element.getAttributeNames()) {
        if (name.startsWith('on')) element.removeAttribute(name);
      }
    }
    return `<!DOCTYPE html>\n${doc.documentElement.outerHTML}`;
  }, html);
}

/**
 * Prove the policy is really in force, so a passing test cannot mean the
 * header never arrived. Run it last: the refusal is itself a violation.
 */
async function expectTrustedTypesEnforced(page) {
  const outcome = await page.evaluate(() => {
    try {
      document.createElement('div').innerHTML = '<b>string</b>';
      return 'allowed';
    } catch (e) {
      return e.name;
    }
  });
  expect(outcome).toBe('TypeError');
}

test.describe('Strict CSP and Trusted Types (ADR-0006)', () => {
  test('the starter runs with no violation', async ({ page }) => {
    const collect = await enforce(page);
    // A stored choice, so the theme script in <head> has something to apply.
    await page.addInitScript(() => localStorage.setItem('theme', 'dark'));

    await page.goto('/');

    // The theme script, the enhancement script and the components all ran.
    expect(await page.evaluate(() => document.documentElement.style.colorScheme)).toBe('dark');
    await expect(page.locator('hs-toggle').first()).toHaveJSProperty('checked', true);
    await page.locator('hs-alert[dismissible]').first().evaluate((el) => el.dismiss());

    expect(await collect()).toEqual([]);
    await expectTrustedTypesEnforced(page);
  });

  test('every component runs with no violation', async ({ page, request }) => {
    // examples.html has every component, but its demo wiring is inline
    // script and inline handlers, which this policy blocks. That is page
    // content, not framework code, so the fixture serves the same markup with
    // the inline scripts and handlers removed, and adds the enhancement script
    // and a <site-header>, which the starter only has in its built form.
    const examples = await stripInlineScripts(page, await (await request.get('/examples.html')).text());
    const collect = await enforce(page, {
      '/csp-components.html': {
        from: '/examples.html',
        transform: () =>
          examples.replace(
            '</body>',
            `<site-header><span slot="title">&lt;img src=x&gt;</span></site-header>
            <script src="js/html.style.classic.js" defer></script>
            </body>`
          ),
      },
    });

    await page.goto('/csp-components.html');

    await page.evaluate(
      (tags) => Promise.all(tags.map((tag) => customElements.whenDefined(tag))),
      TAGS
    );

    // The components that build DOM after load, exercised once each.
    await page.evaluate(async () => {
      document.querySelector('#toast-region')?.show('Saved.', { variant: 'success' });
      document.querySelector('#dialog-demo')?.show();
      document.querySelector('hs-alert[dismissible]')?.dismiss();
      document.querySelector('dialog:not(hs-dialog dialog)')?.showModal();
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    });

    // <hs-toast> is only ever created by the region, so this comes after show().
    const missing = await page.evaluate(
      (tags) => tags.filter((tag) => !document.querySelector(tag)),
      TAGS
    );
    expect(missing, 'the fixture must contain every shipped element').toEqual([]);

    // SiteHeader renders slot text as text, never as markup.
    const header = page.locator('site-header');
    await expect(header.locator('h1')).toHaveText('<img src=x>');
    await expect(header.locator('img')).toHaveCount(0);

    expect(await collect()).toEqual([]);
    await expectTrustedTypesEnforced(page);
  });
});
