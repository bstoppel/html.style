#!/usr/bin/env node
/**
 * Makes html.style's own icon files from src/favicon.svg.
 *
 *   npm run icons
 *
 * It opens src/icons.html, the page that a consumer uses, and saves what the
 * page offers for download. One implementation serves both.
 *
 * This is not part of `npm run build`. PNG bytes differ between browser
 * versions, so `build:check` would fail for no reason. Run it after the logo
 * changes, then run the build. tests/components/icons.spec.js fails if the
 * files no longer match the SVG.
 */
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { chromium } from '@playwright/test';

const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(pathToFileURL(path.resolve('dist/icons.html')).href);
await page.locator('#logo').setInputFiles('src/favicon.svg');
await page.locator('#icon-results').waitFor();

for (const link of await page.locator('a[download]').all()) {
  const name = await link.getAttribute('download');
  // The source of the others.
  if (name === 'favicon.svg') continue;
  const [download] = await Promise.all([page.waitForEvent('download'), link.click()]);
  await download.saveAs(path.join('src', name));
  console.log(`src/${name}`);
}
await browser.close();
