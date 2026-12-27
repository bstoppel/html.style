import { test, expect } from '@playwright/test';

/**
 * A page can end up loading the components twice: the module bundle and the
 * classic bundle, two versions, or a bundler that duplicates a module. A second
 * customElements.define() for the same name throws NotSupportedError at module
 * top level, which in a bundle stops every component defined after it (#136).
 * Every define is therefore guarded with customElements.get().
 */
test('loading both bundles on one page defines every element without an error', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/404.html');

  // Every element the package ships, read from the manifest it ships.
  const tags = await page.evaluate(async () => {
    const manifest = await (await fetch('/custom-elements.json')).json();
    return manifest.modules
      .flatMap((m) => m.declarations ?? [])
      .map((d) => d.tagName)
      .filter(Boolean);
  });
  expect(tags.length).toBeGreaterThan(0);

  // Module first, then classic: the classic bundle runs every define again.
  await page.addScriptTag({ url: '/js/html.style.components.js', type: 'module' });
  await page.waitForFunction((t) => t.every((tag) => customElements.get(tag)), tags);
  await page.addScriptTag({ url: '/js/html.style.components.classic.js' });

  const undefinedTags = await page.evaluate(
    (t) => t.filter((tag) => !customElements.get(tag)),
    tags
  );
  expect(undefinedTags).toEqual([]);
  expect(errors).toEqual([]);
});

test('an element defined before the bundle does not stop the rest', async ({ page }) => {
  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));

  await page.goto('/404.html');
  const tags = await page.evaluate(async () => {
    const manifest = await (await fetch('/custom-elements.json')).json();
    return manifest.modules
      .flatMap((m) => m.declarations ?? [])
      .map((d) => d.tagName)
      .filter(Boolean);
  });

  // hs-accordion is the bundle's first define. Without the guard, its throw
  // would leave every later element undefined.
  await page.evaluate(() => customElements.define('hs-accordion', class extends HTMLElement {}));
  await page.addScriptTag({ url: '/js/html.style.components.classic.js' });

  const undefinedTags = await page.evaluate(
    (t) => t.filter((tag) => !customElements.get(tag)),
    tags
  );
  expect(undefinedTags).toEqual([]);
  expect(errors).toEqual([]);
});
