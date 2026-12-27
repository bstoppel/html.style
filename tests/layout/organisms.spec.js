import { test, expect } from '@playwright/test';

/**
 * Organism layouts that change with their own width (#133).
 *
 * An element is never its own query container: `@container` in a rule that
 * targets the container resolves against the nearest ANCESTOR container. With
 * no ancestor the rule never applies; with one, it follows the wrong width.
 * These render each organism in a sized box on a page with no container, at a
 * narrow and a wide width, and then narrow inside a wide ancestor container,
 * which is the case a self-query gets wrong.
 */

const fixture = (body) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>layout fixture</title>
  <link rel="stylesheet" href="/css/html.style.css">
</head>
<body>
${body}
</body>
</html>`;

const items = (n) => Array.from({ length: n }, (_, i) => `<div>Item ${i + 1}</div>`).join('');

// The organism sits in a plain block of the given width, so the result does
// not depend on the viewport, a scrollbar, or the body's padding.
async function render(page, inner, width) {
  await page.setViewportSize({ width: 2000, height: 900 });
  const body = `<div style="inline-size: ${width}px">${inner}</div>`;
  await page.route('**/__layout-fixture.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: fixture(body) })
  );
  await page.goto('/__layout-fixture.html');
}

const columns = (page, selector) =>
  page
    .locator(selector)
    .evaluate((el) => getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length);

const paddingBlock = (page, selector) =>
  page.locator(selector).evaluate((el) => Number.parseFloat(getComputedStyle(el).paddingBlockStart));

// A wide ancestor container around a narrow organism. A self-query would read
// the 1900px ancestor and lay the organism out wide.
const insideWideContainer = (inner) =>
  `<div style="container-type: inline-size">
     <div style="inline-size: 400px">${inner}</div>
   </div>`;

// The value of --p-space-3xl in px, which depends on the root font size.
const space3xl = (page) =>
  page.evaluate(() => {
    const probe = document.createElement('div');
    probe.style.blockSize = 'var(--p-space-3xl)';
    document.body.append(probe);
    return probe.getBoundingClientRect().height;
  });

const grids = [
  // [class, items, columns at 400px, columns at 1300px, columns at 1900px]
  ['card-grid', 6, 1, 4, 4],
  ['feature-grid', 6, 1, 3, 3],
];

for (const [name, count, narrow, wide, widest] of grids) {
  test.describe(`.${name}`, () => {
    const markup = `<div class="${name}" id="probe">${items(count)}</div>`;

    test('one column at 400px', async ({ page }) => {
      await render(page, markup, 400);
      expect(await columns(page, '#probe')).toBe(narrow);
    });

    test(`${wide} columns at 1300px`, async ({ page }) => {
      await render(page, markup, 1300);
      expect(await columns(page, '#probe')).toBe(wide);
    });

    test(`stops at ${widest} columns on a wider page`, async ({ page }) => {
      await render(page, markup, 1900);
      expect(await columns(page, '#probe')).toBe(widest);
    });

    test('follows its own width, not a wider ancestor container', async ({ page }) => {
      await render(page, insideWideContainer(markup), 1900);
      expect(await columns(page, '#probe')).toBe(narrow);
    });
  });
}

test.describe('.feature-grid two-column step', () => {
  test('two columns at 700px', async ({ page }) => {
    await render(page, `<div class="feature-grid" id="probe">${items(6)}</div>`, 700);
    expect(await columns(page, '#probe')).toBe(2);
  });
});

test.describe('.hero--split', () => {
  const markup = `<section class="hero hero--split" id="probe"><div>Copy</div><div>Media</div></section>`;

  test('one column at 400px', async ({ page }) => {
    await render(page, markup, 400);
    expect(await columns(page, '#probe')).toBe(1);
  });

  test('two columns at 1300px', async ({ page }) => {
    await render(page, markup, 1300);
    expect(await columns(page, '#probe')).toBe(2);
  });

  test('follows its own width, not a wider ancestor container', async ({ page }) => {
    await render(page, insideWideContainer(markup), 1900);
    expect(await columns(page, '#probe')).toBe(1);
  });
});

test.describe('.hero', () => {
  const markup = `<section class="hero" id="probe"><h1>Title</h1></section>`;

  test('base block padding at 400px', async ({ page }) => {
    await render(page, markup, 400);
    expect(await paddingBlock(page, '#probe')).toBeCloseTo(await space3xl(page), 1);
  });

  test('one and a half times the block padding at 1300px', async ({ page }) => {
    await render(page, markup, 1300);
    expect(await paddingBlock(page, '#probe')).toBeCloseTo(1.5 * (await space3xl(page)), 1);
  });

  test('follows its own width, not a wider ancestor container', async ({ page }) => {
    await render(page, insideWideContainer(markup), 1900);
    expect(await paddingBlock(page, '#probe')).toBeCloseTo(await space3xl(page), 1);
  });
});
