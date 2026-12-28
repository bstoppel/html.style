import fs from 'node:fs';
import path from 'node:path';
import { test, expect } from '@playwright/test';
import sitePages from '../../website-pages.js';

/**
 * The shared header and footer. `npm run build:check` proves that they are up
 * to date. These tests prove that they work for a visitor.
 */

const { SECTIONS, OUTSIDE } = sitePages;
const SITE = 'http://website.test/';

/** Answers like the live host: any missing address gets 404.html. */
const open = async (page, address) => {
  await page.route(`${SITE}**`, (route) => {
    const file = path.join('website', new URL(route.request().url()).pathname);
    return fs.existsSync(file)
      ? route.fulfill({ path: file })
      : route.fulfill({ status: 404, path: 'website/404.html' });
  });
  await page.goto(SITE + address);
};

for (const { name, pages } of SECTIONS) {
  for (const [file, label] of pages) {
    test(`${file} shows that the visitor is in ${name}`, async ({ page }) => {
      await open(page, file);
      const here = page.getByRole('navigation', { name: 'Primary' }).locator('[aria-current]');
      await expect(here).toHaveText([name]);
      await expect(here).toHaveAttribute('aria-current', file === pages[0][0] ? 'page' : 'true');

      const section = page.getByRole('navigation', { name, exact: true });
      if (pages.length === 1) return expect(section).toHaveCount(0);
      await expect(section.getByRole('link')).toHaveText(pages.map((p) => p[1]));
      await expect(section.locator('[aria-current="page"]')).toHaveText([label]);
    });
  }
}

test('every link in the shared parts leads to a page', async ({ page }) => {
  for (const file of OUTSIDE) {
    await open(page, file);
    const links = await page
      .locator('.site-header a, .site-footer a')
      .evaluateAll((all) => all.map((a) => a.href));
    const local = links.filter((href) => href.startsWith(SITE));
    expect(local.length).toBeGreaterThan(SECTIONS.length);
    for (const href of local) expect(fs.existsSync(path.join('website', new URL(href).pathname)), href).toBe(true);
  }
});

test('a missing address inside a folder still gets a styled page with working links', async ({ page }) => {
  await open(page, 'releases/2020.1.0/missing');
  await expect(page.getByRole('link', { name: 'Back to html.style' })).toHaveCSS('border-radius', /[1-9]/);
  await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Reference' }).click();
  await expect(page).toHaveURL(`${SITE}elements.html`);
});

test('on a phone, the menu opens the sections and the header stays one row', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 700 });
  await open(page, 'style.html');
  const why = page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Why' });
  await expect(why).toBeHidden();
  await page.getByRole('button', { name: 'Menu' }).click();
  await expect(why).toBeVisible();
  // The header covers the page while a visitor reads, so its height matters.
  expect((await page.locator('.site-header').boundingBox()).height).toBeLessThan(100);
});
