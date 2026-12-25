import { test, expect } from '@playwright/test';

/**
 * src/components/position.js — the anchor positioning shared by the floating
 * components. docs/positioning.md has the decision record.
 *
 * CSS Anchor Positioning does the placing; the module only pairs each box with
 * its anchor. So these tests pin down geometry — where the box lands, when it
 * flips, how it centres — and that detach leaves nothing behind.
 *
 * The fixture imports the module straight from `/components/position.js`. That
 * only works because the module imports nothing — a component module would
 * fail here on Lit's bare specifier.
 */

const VIEWPORT = { width: 800, height: 600 };

/** The anchor is 120x40 and the panel 200x100, so viewport room is predictable. */
async function mount(page, options = {}) {
  await page.evaluate(async (opts) => {
    window.__detach?.();
    document.getElementById('position-fixture')?.remove();

    const { tether, anchorStyles } = await import('/components/position.js');

    const host = document.createElement('div');
    host.id = 'position-fixture';
    host.style.direction = opts.direction ?? 'ltr';

    const root = host.attachShadow({ mode: 'open' });
    root.adoptedStyleSheets = [anchorStyles];
    root.innerHTML = `
      <button id="trigger" style="${opts.anchorCss} inline-size: 120px; block-size: 40px; margin: 0;">go</button>
      <div id="panel" popover="manual" style="inline-size: 200px; block-size: 100px; padding: 0; border: 0;"></div>
    `;
    document.body.append(host);

    const trigger = root.getElementById('trigger');
    const panel = root.getElementById('panel');
    if (opts.gap) panel.style.setProperty('--hs-anchor-gap', opts.gap);

    panel.showPopover();

    window.__trigger = trigger;
    window.__panel = panel;
    window.__detach = tether(panel, trigger, {
      placement: opts.placement,
      align: opts.align,
    });
  }, options);
}

async function measure(page) {
  return page.evaluate(() => {
    const anchor = window.__trigger.getBoundingClientRect();
    const panel = window.__panel.getBoundingClientRect();
    return {
      anchor: { top: anchor.top, bottom: anchor.bottom, left: anchor.left, right: anchor.right },
      panel: { top: panel.top, bottom: panel.bottom, left: panel.left, right: panel.right },
    };
  });
}

/** Anchor positioning settles within a frame after a scroll. */
const settle = (page) =>
  page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

test.describe('anchor positioning', () => {
  test.beforeEach(async ({ page }) => {
    await page.setViewportSize(VIEWPORT);
    await page.goto('/examples.html');
  });

  test('the box sits after the anchor, start edges lined up', async ({ page }) => {
    await mount(page, { anchorCss: 'position: fixed; top: 100px; left: 200px;' });
    const { anchor, panel } = await measure(page);

    expect(panel.top).toBeGreaterThan(anchor.bottom);
    expect(panel.left).toBeCloseTo(anchor.left, 0);
  });

  test('the box flips before the anchor when there is no room after it', async ({ page }) => {
    // 40px below the anchor, and the panel is 100 tall.
    await mount(page, { anchorCss: 'position: fixed; top: 520px; left: 200px;' });
    const { anchor, panel } = await measure(page);

    expect(panel.bottom).toBeLessThan(anchor.top);
  });

  test('the alignment flips when the box would leave the viewport', async ({ page }) => {
    // Start-aligned the panel would end at 850 in an 800 viewport; end-aligned
    // it fits exactly.
    await mount(page, { anchorCss: 'position: fixed; top: 100px; left: 650px;' });
    const { anchor, panel } = await measure(page);

    expect(panel.right).toBeCloseTo(anchor.right, 0);
    expect(panel.right).toBeLessThanOrEqual(VIEWPORT.width);
  });

  test('a preferred side that fits is never flipped away from', async ({ page }) => {
    await mount(page, {
      anchorCss: 'position: fixed; top: 300px; left: 200px;',
      placement: 'block-start',
    });
    const { anchor, panel } = await measure(page);

    expect(panel.bottom).toBeLessThan(anchor.top);
  });

  test('a centred box sits on the anchor midpoint when there is room', async ({ page }) => {
    await mount(page, {
      anchorCss: 'position: fixed; top: 200px; left: 360px;',
      align: 'center',
    });
    const { anchor, panel } = await measure(page);

    expect((panel.left + panel.right) / 2).toBeCloseTo((anchor.left + anchor.right) / 2, 0);
  });

  test('a centred box near an edge shifts back into view', async ({ page }) => {
    // Centring has no opposite to flip to, so the box shifts instead.
    for (const anchorCss of [
      'position: fixed; top: 200px; left: 10px;',
      // Fully on screen, but a centred 200px box would hang 10px off the end.
      'position: fixed; top: 200px; left: 650px;',
    ]) {
      await mount(page, { anchorCss, align: 'center' });
      const { panel } = await measure(page);

      expect(panel.left, anchorCss).toBeGreaterThanOrEqual(0);
      expect(panel.right, anchorCss).toBeLessThanOrEqual(VIEWPORT.width);
    }
  });

  test('a centred box is not wrapped into a column', async ({ page }) => {
    // position-area cells are containing blocks, so `center` capped the box at
    // the anchor's width and a tooltip on a small button became four lines of
    // one word. `span-all` is what keeps it at its own width.
    await mount(page, {
      anchorCss: 'position: fixed; top: 200px; left: 360px;',
      align: 'center',
    });
    const { anchor, panel } = await measure(page);

    expect(panel.right - panel.left).toBeGreaterThan(anchor.right - anchor.left);
  });

  test('the box follows the anchor when the page scrolls', async ({ page }) => {
    await mount(page, { anchorCss: 'position: absolute; top: 400px; left: 200px;' });
    const before = await measure(page);

    await page.evaluate(() => window.scrollTo(0, 200));
    await settle(page);
    const after = await measure(page);

    // The popover is in the top layer, so nothing scrolls it along — the
    // anchor reference is what keeps it attached.
    expect(await page.evaluate(() => window.scrollY)).toBe(200);
    expect(after.anchor.top).toBeCloseTo(before.anchor.top - 200, 0);
    expect(after.panel.top - after.anchor.bottom).toBeCloseTo(before.panel.top - before.anchor.bottom, 0);
  });

  test('RTL lines the start edges up on the right', async ({ page }) => {
    await mount(page, {
      anchorCss: 'position: fixed; top: 100px; left: 200px;',
      direction: 'rtl',
    });
    const { anchor, panel } = await measure(page);

    // Start alignment is logical: in RTL the inline-start edge is the right one.
    expect(panel.right).toBeCloseTo(anchor.right, 0);
    expect(panel.left).toBeLessThan(anchor.left);
  });

  test('the gap comes from --hs-anchor-gap', async ({ page }) => {
    await mount(page, {
      anchorCss: 'position: fixed; top: 100px; left: 200px;',
      gap: '24px',
    });
    const { anchor, panel } = await measure(page);

    expect(panel.top - anchor.bottom).toBeCloseTo(24, 0);
  });

  test('detach undoes everything it set', async ({ page }) => {
    await mount(page, { anchorCss: 'position: fixed; top: 100px; left: 200px;' });

    const leftovers = await page.evaluate(() => {
      window.__detach();
      window.__detach = null;
      const panel = window.__panel;
      return {
        anchorName: window.__trigger.style.getPropertyValue('anchor-name'),
        data: { ...panel.dataset },
        properties: ['--hs-anchor-name', '--hs-anchor-area']
          .map((name) => panel.style.getPropertyValue(name))
          .filter(Boolean),
      };
    });

    expect(leftovers.anchorName).toBe('');
    expect(leftovers.data).toEqual({});
    expect(leftovers.properties).toEqual([]);
  });
});
