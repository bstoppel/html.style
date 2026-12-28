import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';

/**
 * Get started, followed as a visitor would follow it.
 *
 * The page once told people to link files that it never said where to get, and
 * to install a package that did not exist. Nothing failed, because nothing
 * tried the steps. These tests copy the code from the page and open it.
 */

const SITE = 'https://html.style/';
const { version } = JSON.parse(fs.readFileSync('package.json', 'utf8'));

/** Answer for the live site from website/, before it is deployed. */
const serveSite = (page) =>
  page.route(`${SITE}**`, (route) => {
    const file = path.join('website', new URL(route.request().url()).pathname);
    // The real site sends this header, and a page on disk needs it for a module.
    const headers = { 'access-control-allow-origin': '*' };
    return fs.existsSync(file) ? route.fulfill({ path: file, headers }) : route.fulfill({ status: 404 });
  });

test('the code on the page makes a working page, opened from disk', async ({ page }, testInfo) => {
  await serveSite(page);
  await page.goto(`${SITE}getting-started.html`);
  const code = (id) => page.locator(`#${id}`).textContent();

  const first = await code('gs-page');
  const script = await code('gs-script');
  const tabs = await code('gs-tabs');

  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (r) => r.status() >= 400 && errors.push(r.url()));

  // Step 1.
  const file = testInfo.outputPath('index.html');
  fs.writeFileSync(file, first);
  await page.goto(`file://${file}`);
  const button = page.getByRole('button', { name: 'Sign up' });
  await expect(button).not.toHaveCSS('background-color', 'rgb(239, 239, 239)');
  await expect(button).toHaveCSS('border-radius', /[1-9]/);

  // Step 2, put where the page says to put it.
  const second = first
    .replace('</head>', `${script}\n</head>`)
    .replace('<button>Sign up</button>', `<button>Sign up</button>\n${tabs}`);
  expect(second).toContain(script);
  expect(second).toContain(tabs);
  fs.writeFileSync(file, second);
  await page.goto(`file://${file}`);
  await page.getByRole('tab', { name: 'Yearly' }).click();
  await expect(page.getByText('$50 each year')).toBeVisible();
  expect(errors).toEqual([]);
});

test('the ZIP opens as a page that works from disk', async ({ page }, testInfo) => {
  await serveSite(page);
  await page.goto(`${SITE}getting-started.html`);
  const href = await page.getByRole('link', { name: 'Download the ZIP' }).getAttribute('href');

  const dir = testInfo.outputPath('zip');
  execFileSync('unzip', ['-q', path.join('website', href), '-d', dir]);
  const errors = [];
  page.on('requestfailed', (r) => r.url().startsWith('file:') && errors.push(r.url()));
  page.on('pageerror', (error) => errors.push(String(error)));
  await page.goto(`file://${dir}/html.style/index.html`);
  await expect(page.getByRole('button').first()).toHaveCSS('border-radius', /[1-9]/);
  expect(errors).toEqual([]);
  expect(fs.existsSync(`${dir}/html.style/LICENSE`)).toBe(true);
});

test('the site names one release, and it is the newest', () => {
  const files = fs.readdirSync('website').filter((f) => /\.(html|txt)$/.test(f)).map((f) => `website/${f}`);
  const named = new Set();
  for (const file of [...files, 'README.md']) {
    const text = fs.readFileSync(file, 'utf8');
    for (const [, v] of text.matchAll(/(?:releases\/|html\.style-)(\d{4}\.\d+\.\d+)/g)) named.add(v);
    // Remove this check when the package is published.
    if (file !== 'README.md') expect(text, file).not.toMatch(/npm (install|i) @bstoppel/);
  }
  expect([...named]).toEqual([version]);
});

// Browsers keep these files for a year, so a changed one reaches only some
// visitors. A search and replace over website/ is all it takes.
for (const release of fs.readdirSync('website/releases')) {
  test(`release ${release} has not changed`, () => {
    const folder = path.join('website/releases', release);
    const sums = fs.readFileSync(path.join(folder, 'SHA256SUMS'), 'utf8').trim().split('\n');
    const listed = sums.map((line) => line.split('  ')[1]);
    const present = fs
      .readdirSync(folder, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && entry.name !== 'SHA256SUMS')
      .map((entry) => path.relative(folder, path.join(entry.parentPath, entry.name)));
    expect(present.sort()).toEqual(listed.sort());

    for (const line of sums) {
      const [hash, file] = line.split('  ');
      const actual = crypto.createHash('sha256').update(fs.readFileSync(path.join(folder, file))).digest('hex');
      expect(actual, `${file}: never edit a release, run npm run release`).toBe(hash);
    }
  });
}
