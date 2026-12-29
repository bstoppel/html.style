import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from '../settled.js';

/**
 * The page of each element, and of each task under Replace. The build fails if a page or a description is
 * missing. These tests open the pages: an example that does not run teaches
 * something wrong.
 */

const SITE = 'http://website.test/';
// The same filter as the build, so a stray file is not tested as a page.
const tasks = fs.readdirSync('src/replace').filter((f) => f.endsWith('.html'));
const pages = [...fs.readdirSync('website').filter((f) => /^hs-.+\.html$/.test(f)), ...tasks];

const open = async (page, address) => {
  const errors = [];
  page.on('pageerror', (error) => errors.push(String(error)));
  page.on('response', (r) => r.status() >= 400 && errors.push(r.url()));
  // The accessibility scan opens many pages in one tab: drop the last route so handlers don't pile up.
  await page.unroute(`${SITE}**`);
  await page.route(`${SITE}**`, (route) => {
    const file = path.join('website', new URL(route.request().url()).pathname);
    return fs.existsSync(file) ? route.fulfill({ path: file }) : route.fulfill({ status: 404 });
  });
  await page.goto(SITE + address);
  return errors;
};

for (const file of pages) {
  test(`${file}: the examples run, and every link leads somewhere`, async ({ page }) => {
    const errors = await open(page, file);
    if (!tasks.includes(file)) {
      await expect(page.getByRole('heading', { level: 1 })).toHaveText(`<${path.basename(file, '.html')}>`);
    }
    await expect(page.locator(':not(:defined)')).toHaveCount(0);

    const problems = await page.evaluate(() => {
      const found = [];
      const ids = [...document.querySelectorAll('[id]')].map((el) => el.id);
      // A demo and the page around it share one document, so ids can collide.
      for (const id of ids) if (ids.indexOf(id) !== ids.lastIndexOf(id)) found.push(`id used twice: ${id}`);
      for (const copy of document.querySelectorAll('hs-copy[for]')) {
        if (!document.getElementById(copy.getAttribute('for'))) found.push(`copies nothing: ${copy.outerHTML}`);
      }
      for (const a of document.querySelectorAll('main a[href^="#"]')) {
        if (!document.getElementById(a.hash.slice(1))) found.push(`link to nowhere: ${a.hash}`);
      }
      return found;
    });
    const links = await page.locator('main a').evaluateAll((all) => all.map((a) => a.href));
    for (const href of links.filter((h) => h.startsWith(SITE))) {
      const { pathname, hash } = new URL(href);
      const target = path.join('website', pathname);
      if (!fs.existsSync(target)) problems.push(`missing page: ${href}`);
      else if (hash && !fs.readFileSync(target, 'utf8').includes(`id="${hash.slice(1)}"`)) problems.push(`missing part: ${href}`);
    }
    expect([...problems, ...errors]).toEqual([]);
  });
}

for (const colorScheme of ['light', 'dark']) {
  test(`the ${colorScheme} reference has no accessibility violations`, async ({ page }) => {
    // One scan for each page.
    test.slow();
    await page.emulateMedia({ colorScheme });
    for (const file of ['elements.html', ...pages]) {
      await open(page, file);
      await settled(page);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target)}`), file).toEqual([]);
    }
  });
}

test('the demos that need a script have one', async ({ page }) => {
  await open(page, 'hs-dialog.html');
  await page.getByRole('button', { name: 'Delete file' }).click();
  await page.getByRole('dialog', { name: 'Delete this file?' }).getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await page.getByRole('button', { name: 'About' }).click();
  await expect(page.getByRole('dialog', { name: 'About' })).toBeVisible();

  await open(page, 'hs-toast.html');
  await page.getByRole('button', { name: 'Save draft' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Draft saved' })).toBeVisible();
});

test('the dialog on the Replace page needs no script', async ({ browser }) => {
  // What the page promises, so JavaScript is off.
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await open(page, 'dialogs.html');
  const dialog = page.getByRole('dialog', { name: 'Delete this file?' });
  const button = page.getByRole('button', { name: 'Delete file' });

  for (const close of [
    () => dialog.getByRole('button', { name: 'Cancel' }).click(),
    () => page.keyboard.press('Escape'),
    () => page.mouse.click(5, 300),
  ]) {
    await button.click();
    await expect(dialog).toBeVisible();
    await close();
    await expect(dialog).toBeHidden();
    await expect(button).toBeFocused();
  }
  await context.close();
});

test('the reference has the facts from the source', async ({ page }) => {
  await open(page, 'hs-menu.html');
  const about = (term) => page.locator('dt', { hasText: term }).locator('+ dd').first();
  // From a JSDoc tag, from the CSS that uses it, and from a helper element.
  await expect(about('hs-menu-select')).toContainText('Fired when an item is chosen');
  await expect(about('--hs-menu-radius')).toContainText('Default: --p-radius-md');
  await expect(page.getByRole('heading', { name: '<hs-menu-item>' })).toBeVisible();
});

// Cloudflare replaces an email address in the text of a page with "[email
// protected]", also inside code. That broke the first example on the site.
test('no page has an email address in its text', () => {
  for (const file of fs.readdirSync('website').filter((f) => f.endsWith('.html'))) {
    const text = fs.readFileSync(`website/${file}`, 'utf8').replace(/<[^>]+>/g, ' ');
    expect(text, file).not.toMatch(/[\w.+-]+@[\w-]+\.[a-z]{2,}/i);
  }
});
