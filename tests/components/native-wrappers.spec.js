import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { settled } from '../settled.js';
import { chromeHasNamedNode } from '../ax-query.js';

/**
 * These two components exist to test the "build on the platform, never
 * reimplement it" rule. So most of what is asserted here is that the NATIVE
 * element is still doing the work — a wrapper that quietly took over would pass
 * a behavioural test and fail the rule.
 */

/**
 * Wait until the dialog is genuinely in the top layer. Clicking the "backdrop"
 * before that lands on ordinary page content instead, which made these tests
 * pass alone and fail in a full run.
 */
const openAndWaitForModal = async (page) => {
  await page.locator('#open-dialog').click();
  await page.waitForFunction(
    () => document.querySelector('#dialog-demo dialog')?.matches(':modal') === true
  );
};

/**
 * Click a point that is provably on the backdrop, derived from the dialog's own
 * box rather than assumed. A fixed coordinate was intermittently landing inside
 * the dialog, which made these tests flaky for reasons unrelated to what they
 * assert.
 */
const clickBackdrop = async (page) => {
  const point = await page.evaluate(() => {
    const box = document.querySelector('#dialog-demo dialog').getBoundingClientRect();
    return { x: Math.max(2, Math.round(box.left / 2)), y: Math.max(2, Math.round(box.top / 2)) };
  });
  await page.mouse.click(point.x, point.y);
  return point;
};

test.describe('hs-dialog', () => {
  test('wraps a real <dialog> rather than recreating one', async ({ page }) => {
    await page.goto('/examples.html');
    const shape = await page.locator('#dialog-demo').evaluate((el) => ({
      shadow: !!el.shadowRoot,
      wrapped: el.querySelector('dialog')?.tagName ?? null,
      // A form with method="dialog" only works if a real <dialog> is its
      // ancestor in the DOM tree, which is why content is moved inside.
      formHasDialogAncestor: !!el.querySelector('dialog form[method="dialog"]'),
      fakeRoles: el.querySelectorAll('[role="dialog"]').length,
    }));

    expect(shape.shadow).toBe(false);
    expect(shape.wrapped).toBe('DIALOG');
    expect(shape.formHasDialogAncestor).toBe(true);
    // No hand-rolled role: the native element supplies it.
    expect(shape.fakeRoles).toBe(0);
  });

  test('the open attribute produces a real modal, not just a visible box', async ({ page }) => {
    await page.goto('/examples.html');

    // `<dialog open>` alone is NON-modal. Only showModal() puts it in the top
    // layer and inerts the page, and :modal is how you can tell the difference.
    const state = await page.evaluate(async () => {
      const el = document.querySelector('#dialog-demo');
      el.setAttribute('open', '');
      await new Promise((r) => requestAnimationFrame(r));
      const dialog = el.querySelector('dialog');
      return { nativeOpen: dialog.open, isModal: dialog.matches(':modal') };
    });

    expect(state.nativeOpen).toBe(true);
    expect(state.isModal).toBe(true);
  });

  test('a modal is centred, which the reset had been breaking', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);

    // The UA stylesheet centres a modal with `margin: auto`. The framework's
    // reset sets `* { margin: 0 }`, which silently overrode it — every modal
    // rendered in the top-left corner. The atoms layer restores it.
    const centred = await page.evaluate(() => {
      const box = document.querySelector('#dialog-demo dialog').getBoundingClientRect();
      const slack = 2;
      return {
        leftGap: Math.round(box.left),
        rightGap: Math.round(innerWidth - box.right),
        balanced: Math.abs(box.left - (innerWidth - box.right)) <= slack,
      };
    });

    expect(centred.leftGap).toBeGreaterThan(0);
    expect(centred.balanced).toBe(true);
  });

  test('Escape closes it, because the platform handles that', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);
    await expect(page.locator('#dialog-demo')).toHaveAttribute('open', '');

    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '');
  });

  test('returns focus to whatever opened it, because the platform does', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);
    await page.keyboard.press('Escape');

    const focused = await page.evaluate(() => document.activeElement?.id);
    expect(focused).toBe('open-dialog');
  });

  test('a form method="dialog" submission closes with its returnValue', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);
    await page.locator('#dialog-demo button[value="delete"]').click();

    await expect(page.locator('#dialog-result')).toContainText('delete');
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '');
  });

  // Firefox and WebKit keep the native returnValue across an Escape close, so
  // without a reset a cancelled second dialog would report "delete".
  test('Escape after an earlier answer reports no answer', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);
    await page.locator('#dialog-demo button[value="delete"]').click();
    await expect(page.locator('#dialog-result')).toContainText('delete');

    await openAndWaitForModal(page);
    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '');
    await expect(page.locator('#dialog-result')).toContainText('(none)');
  });

  test('clicking the backdrop dismisses, which the platform does not do', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);

    // Lands on the backdrop, which targets the dialog element itself.
    await clickBackdrop(page);
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '');
  });

  test('persistent keeps the backdrop inert but leaves Escape alone', async ({ page }) => {
    await page.goto('/examples.html');
    await page.locator('#dialog-demo').evaluate((el) => el.setAttribute('persistent', ''));
    await openAndWaitForModal(page);

    await clickBackdrop(page);
    await expect(page.locator('#dialog-demo')).toHaveAttribute('open', '');

    // Escape belongs to the platform and is never overridden.
    await page.keyboard.press('Escape');
    await expect(page.locator('#dialog-demo')).not.toHaveAttribute('open', '');
  });

  test('hands dismissal to the platform through closedBy', async ({ page }) => {
    await page.goto('/examples.html');

    // The whole point: this is native dismissal, configured — not a click
    // handler reimplementing it. The earlier hand-rolled version also fought
    // DialogEnhancements in html.style.js, which closed the same dialogs.
    const state = await page.evaluate(() => {
      const el = document.querySelector('#dialog-demo');
      const dialog = el.querySelector('dialog');
      const normal = dialog.closedBy;
      el.setAttribute('persistent', '');
      const persistent = dialog.closedBy;
      el.removeAttribute('persistent');
      return { normal, persistent };
    });

    // closedBy is inside the browser floor, so there is no fallback path left
    // to excuse a missing value.
    expect(state.normal).toBe('any');
    expect(state.persistent).toBe('closerequest');
  });

  test('DialogEnhancements configures closedBy rather than handling clicks', async ({ page }) => {
    await page.goto('/examples.html');

    // examples.html loads html.style.js, which runs DialogEnhancements on page
    // load. Nothing here calls init() before the bare dialog is checked, so this
    // covers the automatic run. A bare dialog opened modally gets light dismiss
    // from the browser; one an author configured, or one hs-dialog owns, keeps
    // its own setting.
    const state = await page.evaluate(async () => {
      await customElements.whenDefined('hs-dialog');
      const nextToggle = (dialog) =>
        new Promise((r) => dialog.addEventListener('toggle', r, { once: true }));

      const bare = document.querySelector('#demo-dialog');
      let opened = nextToggle(bare);
      bare.showModal();
      await opened;
      const modal = bare.closedBy;
      bare.close();

      const { DialogEnhancements } = await import('/js/html.style.js');

      // Set before init(), so a pass means init() skipped it rather than
      // hs-dialog correcting the value afterwards.
      const el = document.querySelector('#dialog-demo');
      el.setAttribute('persistent', '');
      const before = el.querySelector('dialog').closedBy;
      DialogEnhancements.init();
      const persistent = el.querySelector('dialog').closedBy;
      el.removeAttribute('persistent');

      const authored = document.createElement('dialog');
      authored.setAttribute('closedby', 'none');
      document.body.append(authored);
      DialogEnhancements.init();
      opened = nextToggle(authored);
      authored.showModal();
      await opened;
      const authoredValue = authored.closedBy;
      authored.close();
      authored.remove();

      return { modal, before, persistent, authored: authoredValue };
    });

    expect(state.modal).toBe('any');
    expect(state.before).toBe('closerequest');
    expect(state.persistent).toBe('closerequest');
    expect(state.authored).toBe('none');
  });

  test('DialogEnhancements: a non-modal dialog survives outside clicks and closes on Escape', async ({ page }) => {
    await page.goto('/examples.html');

    // closedby=any also applies to a dialog opened with show(): any click
    // outside it would close it. A non-modal panel must survive the user
    // working with the rest of the page, and still close on Escape.
    const closedBy = await page.evaluate(async () => {
      const dialog = document.querySelector('#demo-dialog');
      const opened = new Promise((r) => dialog.addEventListener('toggle', r, { once: true }));
      dialog.show();
      await opened;
      return dialog.closedBy;
    });
    expect(closedBy).toBe('closerequest');

    // A point on plain page content, provably outside the dialog's box.
    const point = await page.evaluate(() => {
      const box = document.querySelector('#demo-dialog').getBoundingClientRect();
      const y = box.bottom + 20 < innerHeight ? box.bottom + 10 : box.top - 10;
      return { x: Math.max(1, box.left - 10), y };
    });
    await page.mouse.click(point.x, point.y);
    await expect(page.locator('#demo-dialog')).toHaveAttribute('open', '');

    await page.keyboard.press('Escape');
    await expect(page.locator('#demo-dialog')).not.toHaveAttribute('open', '');
  });

  test('only one thing closes the dialog', async ({ page }) => {
    await page.goto('/examples.html');

    // DialogEnhancements gives every bare <dialog> on the page light dismiss.
    // It must skip ones owned by hs-dialog, or it would override `persistent`.
    // Before it configured closedBy it added its own click closer, and the two
    // closers raced.
    //
    // Opened, counted and closed inside ONE evaluate. Splitting it across
    // Playwright calls left a window between "it is modal" and "count its close
    // events" in which the dialog could already be gone, and the assertion then
    // read as "expected 1, received 0" — indistinguishable from two handlers
    // firing, which is what this test is actually about. It failed that way
    // twice on Linux CI, once blocking a deploy, and never once in ~600 local
    // runs or under 50x CPU throttling. The cause is still unknown; what is
    // fixed here is that the test no longer depends on state surviving between
    // two round trips. No pointer is needed either way: the question is whether
    // ONE close path fires or two, not how the dialog was opened, and the click
    // path stays covered by every other test through openAndWaitForModal.
    const result = await page.evaluate(async () => {
      await customElements.whenDefined('hs-dialog');
      const el = document.querySelector('#dialog-demo');
      el.show();

      const dialog = el.querySelector('dialog');
      // Report state rather than a bare count, so the next failure says which
      // of these very different things went wrong.
      if (!dialog.matches(':modal')) return 'never opened';

      let count = 0;
      dialog.addEventListener('close', () => count++);
      el.close('once');
      await new Promise((r) => setTimeout(r, 50));

      return dialog.open ? 'still open after close()' : count;
    });

    expect(result).toBe(1);
  });

  test('fires hs-open and hs-close', async ({ page }) => {
    await page.goto('/examples.html');
    const events = await page.evaluate(async () => {
      const el = document.querySelector('#dialog-demo');
      const seen = [];
      el.addEventListener('hs-open', () => seen.push('open'));
      el.addEventListener('hs-close', (e) => seen.push(`close:${e.detail.returnValue}`));
      el.show();
      el.close('done');
      await new Promise((r) => setTimeout(r, 50));
      return seen;
    });
    expect(events).toEqual(['open', 'close:done']);
  });
});

/**
 * A dialog with no accessible name is announced as just "dialog" (#137). The
 * wrapped <dialog> takes its name from its first heading, unless the consumer
 * named the host with aria-label or aria-labelledby.
 */
test.describe('hs-dialog accessible name', () => {
  /** Append an hs-dialog built from markup and open it as a modal. */
  const openDialog = (page, markup) =>
    page.evaluate(async (html) => {
      await customElements.whenDefined('hs-dialog');
      const host = document.createElement('div');
      host.innerHTML = html;
      const el = host.firstElementChild;
      document.body.append(el);
      el.show();
    }, markup);

  test('is named from its first heading', async ({ page }) => {
    await page.goto('/examples.html');
    await openDialog(
      page,
      '<hs-dialog id="named"><h2>Delete this draft?</h2><p>It cannot be undone.</p></hs-dialog>'
    );

    await expect(page.locator('#named')).toMatchAriaSnapshot(`
      - dialog "Delete this draft?"
    `);
    expect(await chromeHasNamedNode(page, 'dialog', 'Delete this draft?')).toBe(true);
  });

  test('a later heading added before show() still names it', async ({ page }) => {
    await page.goto('/examples.html');
    await page.evaluate(async () => {
      await customElements.whenDefined('hs-dialog');
      const el = document.createElement('hs-dialog');
      el.id = 'late';
      document.body.append(el);
      // Content arrives after connect, as a framework render may do.
      const heading = document.createElement('h2');
      heading.textContent = 'Rendered later';
      el.dialog.append(heading);
      el.show();
    });

    await expect(page.locator('#late')).toMatchAriaSnapshot(`
      - dialog "Rendered later"
    `);
  });

  test('aria-label on the host names the dialog instead of the heading', async ({ page }) => {
    await page.goto('/examples.html');
    await openDialog(
      page,
      '<hs-dialog id="labelled" aria-label="Confirm deletion"><h2>Delete?</h2></hs-dialog>'
    );

    await expect(page.locator('#labelled')).toMatchAriaSnapshot(`
      - dialog "Confirm deletion"
    `);
    expect(await chromeHasNamedNode(page, 'dialog', 'Confirm deletion')).toBe(true);
  });

  test('aria-labelledby on the host names the dialog instead of the heading', async ({ page }) => {
    await page.goto('/examples.html');
    await openDialog(
      page,
      '<hs-dialog id="by" aria-labelledby="by-title"><h2>Delete?</h2><p id="by-title">Remove the draft</p></hs-dialog>'
    );

    await expect(page.locator('#by')).toMatchAriaSnapshot(`
      - dialog "Remove the draft"
    `);
  });

  test('aria-labelledby set on .dialog after connect is kept over the heading', async ({ page }) => {
    await page.goto('/examples.html');
    const kept = await page.evaluate(async () => {
      await customElements.whenDefined('hs-dialog');
      const host = document.createElement('div');
      host.innerHTML =
        '<hs-dialog id="own"><h2>Delete?</h2><p id="own-title">Remove the draft</p></hs-dialog>';
      const el = host.firstElementChild;
      // Connecting names the dialog from its heading first.
      document.body.append(el);
      el.dialog.setAttribute('aria-labelledby', 'own-title');
      el.show();
      // A second sync must not take the name back either. The native close
      // event is async, so wait for it before opening again.
      const closed = new Promise((resolve) => el.addEventListener('hs-close', resolve, { once: true }));
      el.close();
      await closed;
      el.show();
      return el.dialog.getAttribute('aria-labelledby');
    });

    expect(kept).toBe('own-title');
    await expect(page.locator('#own')).toMatchAriaSnapshot(`
      - dialog "Remove the draft"
    `);
    expect(await chromeHasNamedNode(page, 'dialog', 'Remove the draft')).toBe(true);
  });

  test('the showcase dialog is named and passes axe', async ({ page }) => {
    await page.goto('/examples.html');
    await openAndWaitForModal(page);
    const heading = await page.locator('#dialog-demo dialog').locator('h1, h2, h3, h4, h5, h6').first().textContent();
    await expect(page.getByRole('dialog', { name: heading.trim() })).toBeVisible();

    await settled(page);
    const results = await new AxeBuilder({ page }).include('#dialog-demo').analyze();
    expect(results.violations).toEqual([]);
  });
});

test.describe('hs-accordion', () => {
  test('leaves the <details> elements native', async ({ page }) => {
    await page.goto('/examples.html');
    const shape = await page.locator('#accordion-demo').evaluate((el) => ({
      shadow: !!el.shadowRoot,
      panels: [...el.children].map((c) => c.tagName),
      summaries: el.querySelectorAll(':scope > details > summary').length,
      fakeButtons: el.querySelectorAll('[role="button"]').length,
    }));

    expect(shape.shadow).toBe(false);
    expect(shape.panels).toEqual(['DETAILS', 'DETAILS', 'DETAILS']);
    expect(shape.summaries).toBe(3);
    // No hand-rolled toggle: <summary> is the control.
    expect(shape.fakeButtons).toBe(0);
  });

  test('exclusive uses the native name grouping, not a click handler', async ({ page }) => {
    await page.goto('/examples.html');
    const names = await page.locator('#accordion-demo').evaluate((el) =>
      [...el.querySelectorAll(':scope > details')].map((d) => d.getAttribute('name'))
    );

    expect(new Set(names).size).toBe(1);
    expect(names[0]).toBeTruthy();
  });

  test('opening one panel closes the others', async ({ page }) => {
    await page.goto('/examples.html');
    const summaries = page.locator('#accordion-demo > details > summary');

    await summaries.nth(0).click();
    await summaries.nth(1).click();

    const open = await page.locator('#accordion-demo').evaluate((el) =>
      [...el.querySelectorAll(':scope > details')].map((d) => d.open)
    );
    expect(open).toEqual([false, true, false]);
  });

  test('dropping exclusive removes the grouping', async ({ page }) => {
    await page.goto('/examples.html');
    const names = await page.locator('#accordion-demo').evaluate((el) => {
      el.removeAttribute('exclusive');
      return [...el.querySelectorAll(':scope > details')].map((d) => d.getAttribute('name'));
    });
    expect(names).toEqual([null, null, null]);
  });

  test('reports one event for the whole group', async ({ page }) => {
    await page.goto('/examples.html');
    const detail = await page.evaluate(() => {
      const el = document.querySelector('#accordion-demo');
      return new Promise((resolve) => {
        el.addEventListener('hs-accordion-toggle', (e) => resolve(e.detail), { once: true });
        el.querySelectorAll(':scope > details > summary')[2].click();
        setTimeout(() => resolve(null), 500);
      });
    });
    expect(detail).toEqual({ index: 2, open: true });
  });

  test('panels added later join the group', async ({ page }) => {
    await page.goto('/examples.html');
    const name = await page.evaluate(async () => {
      const el = document.querySelector('#accordion-demo');
      const details = document.createElement('details');
      details.innerHTML = '<summary>Added</summary><p>Late.</p>';
      el.append(details);
      await new Promise((r) => setTimeout(r, 50));
      return details.getAttribute('name');
    });
    expect(name).toBeTruthy();
  });

  test('openAll is refused under exclusive rather than half-working', async ({ page }) => {
    await page.goto('/examples.html');
    const open = await page.evaluate(() => {
      const el = document.querySelector('#accordion-demo');
      el.openAll();
      return [...el.querySelectorAll(':scope > details')].map((d) => d.open);
    });
    // The browser would close all but one anyway, so it is a no-op by design.
    expect(open.filter(Boolean).length).toBeLessThanOrEqual(1);
  });

  test('closeAll closes everything', async ({ page }) => {
    await page.goto('/examples.html');
    const open = await page.evaluate(() => {
      const el = document.querySelector('#accordion-demo');
      el.querySelectorAll(':scope > details')[0].open = true;
      el.closeAll();
      return [...el.querySelectorAll(':scope > details')].map((d) => d.open);
    });
    expect(open).toEqual([false, false, false]);
  });
});

test.describe('Native wrapper accessibility', () => {
  for (const scheme of ['light', 'dark']) {
    test(`no violations in ${scheme} mode`, async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme });
      await page.goto('/examples.html');
      await settled(page);
      const results = await new AxeBuilder({ page }).include('#custom-elements').analyze();
      expect(results.violations).toEqual([]);
    });
  }
});
