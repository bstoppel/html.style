import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * No page is wider than a phone.
 *
 * One long line of code or one long file name used to widen the whole page.
 * On the home page of the site, that put the Menu button off the screen.
 * 320px is the width that WCAG 1.4.10 (Reflow) uses.
 */

const WIDTH = 320;

// Redirect stubs: they leave before anything can be measured.
const REDIRECTS = ['docs.html', 'components.html'];

const htmlFiles = (dir) =>
  fs.readdirSync(dir).filter((name) => name.endsWith('.html') && !REDIRECTS.includes(name));

/** The elements that stick out, so that a failure names its cause. */
const overflow = (page) =>
  page.evaluate(() => {
    const limit = document.documentElement.clientWidth;
    if (document.documentElement.scrollWidth <= limit) return [];
    const wide = [...document.querySelectorAll('body *')].filter(
      (el) => el.getBoundingClientRect().right > limit + 1
    );
    // Name the deepest ones: a wrapper only sticks out because of what is inside.
    const names = wide
      .filter((el) => !wide.some((other) => other !== el && el.contains(other)))
      .map((el) => `${el.tagName.toLowerCase()}.${el.className}`);
    return names.length ? names.slice(0, 8) : [`page is ${document.documentElement.scrollWidth}px wide`];
  });

test.use({ viewport: { width: WIDTH, height: 700 } });

for (const name of htmlFiles('dist')) {
  test(`dist/${name} fits a phone`, async ({ page }) => {
    await page.goto(`/${name}`);
    await page.evaluate(() => document.fonts.ready);
    expect(await overflow(page)).toEqual([]);
  });
}

// The test server serves dist/ only, so the website's files come from disk.
for (const name of htmlFiles('website')) {
  test(`website/${name} fits a phone`, async ({ page }) => {
    await page.route('http://website.test/**', (route) => {
      const file = path.join('website', new URL(route.request().url()).pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
    });
    await page.goto(`http://website.test/${name}`);
    await page.evaluate(() => document.fonts.ready);
    expect(await overflow(page)).toEqual([]);
  });
}

// No hyphens: a browser can break a line at one, which hides the problem.
const LONG = 'averylongfilenamethathasnoplacetobreakinside.classic.min.js';

for (const [what, body] of [
  ['a long line of code in .page-layout', `<div class="page-layout"><main><pre><code>${LONG} ${LONG}</code></pre></main></div>`],
  ['a long word in a list', `<ul><li>Load <code>${LONG}</code> first.</li></ul>`],
  ['a long word in .alert', `<div class="alert"><p>Load <code>${LONG}</code> first.</p></div>`],
  ['a long word in hs-alert', `<hs-alert><p>Load <code>${LONG}</code> first.</p></hs-alert>`],
]) {
  test(`${what} does not widen the page`, async ({ page }) => {
    await page.route('**/__phone-fixture.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><title>fixture</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/css/html.style.css"></head><body>${body}</body></html>`,
      })
    );
    await page.goto('/__phone-fixture.html');
    expect(await overflow(page)).toEqual([]);
  });
}

// The README's alert: a bold label, then text. The label sits beside a line
// too long for 320px, and must still not shrink below its own word.
for (const [what, body] of [
  ['.alert', `<div class="alert alert--warning"><strong>Warning!</strong> Please review the settings below before you proceed with this change.</div>`],
  ['.alert with a paragraph', `<div class="alert"><strong>Warning!</strong><p>Load <code>${LONG}</code> first.</p></div>`],
  ['hs-alert with a paragraph', `<hs-alert><strong>Warning!</strong><p>Load <code>${LONG}</code> first.</p></hs-alert>`],
]) {
  test(`the bold label in ${what} keeps its word whole`, async ({ page }) => {
    await page.route('**/__phone-fixture.html', (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en"><head><title>fixture</title><meta name="viewport" content="width=device-width"><link rel="stylesheet" href="/css/html.style.css"></head><body>${body}</body></html>`,
      })
    );
    await page.goto('/__phone-fixture.html');
    await page.evaluate(() => document.fonts.ready);
    const label = await page.locator('strong').evaluate((el) => {
      const word = document.createRange();
      word.selectNodeContents(el);
      return { width: el.clientWidth, content: el.scrollWidth, lines: word.getClientRects().length };
    });
    expect(label.width).toBeGreaterThanOrEqual(label.content);
    expect(label.lines).toBe(1);
  });
}
