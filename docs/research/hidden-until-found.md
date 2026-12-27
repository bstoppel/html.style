# `hidden="until-found"`: evidence for ADR-0013

> Research note, not a decision record. Written 2026-12-26 against commit
> `fef68b7` (branch `typography-research`).
> Question from the maintainer: gather the HTML ADR evidence for
> `hidden="until-found"`.
> Method: Playwright 1.66.1 with its Chromium 161.0.8219.4, Firefox 162.0.1,
> and WebKit 27.2 builds, on macOS. Support data: MDN browser-compat-data
> 8.1.14 and web-features 3.51.0. Playwright cannot press Cmd+F, so the tests
> use a text fragment (`#:~:text=`), which runs the same reveal steps and
> fires `beforematch`. The scripts are at the end.

## Short answer

`hidden="until-found"` meets [ADR-0013](../adr/0013-html-features-that-safely-degrade.md),
and `hs-tabs` can use it with four changes.

- **A browser without it shows today's page.** It takes the attribute's
  invalid value default, the Hidden state. All three engines give an
  invalid value (`hidden="bogus"`) the same box as `hidden=""`:
  `display: none`, height 0, and a text fragment does not reveal it.
- **A browser with it reveals the content.** All three engines remove the
  attribute, fire `beforematch`, and scroll the content into view. This
  also works for slotted light-DOM text inside a shadow root, which is how
  `hs-tabs` renders its panels.
- **It is not Baseline at the floor**, so it ships as an enhancement.
  web-features: `baseline: false`. BCD marks Safari 26.2 and later partial:
  "does not correctly scroll to the matching text" (WebKit bug 304174).
  Playwright's WebKit 27.2 scrolled correctly with a text fragment. The bug
  may affect only Cmd+F in Safari, which needs a hand check.
- **Supporting browsers draw the element's own box.** The user agent style
  is `content-visibility: hidden`, not `display: none`. Padding renders, and
  `tabindex="0"` makes the hidden element an empty tab stop. `hs-tabs` has
  both today.

## Support

| Browser | `hidden="until-found"` | `beforematch` | Note |
|---|---|---|---|
| Chrome, Edge | 102 | 102 | |
| Firefox | 148 | 139 | 139–147 were partial (scroll bug) |
| Safari, iOS | 26.2, partial | 26.2 | Scroll bug, WebKit 304174 |

## Results

Each test page also had a `<div>` with `padding-block: 20px`.

| Test | Chromium 161 | Firefox 162 | WebKit 27.2 |
|---|---|---|---|
| `hidden="until-found"`: computed style | `display: block`, `content-visibility: hidden` | same | same |
| …its box height with 20px padding | 40px | 40px | 40px |
| …with `tabindex="0"`: in the Tab order? | yes | yes | yes |
| …text in the accessibility tree (CDP)? | no | not measured | not measured |
| `hidden="bogus"` (simulates no support) | `display: none`, 0px, `el.hidden === true` | same | same |
| Text fragment on `until-found` | attribute removed, `beforematch` fired | same | same |
| Text fragment on `hidden="bogus"` | not revealed | same | same |
| Text fragment on slotted text in a shadow-root `until-found` `<div>` | revealed, `beforematch` fired | same | same |
| Text fragment 3000px down: in view after reveal? | yes | yes | yes |
| Text fragment inside closed `<details>` | opened, `toggle` fired | same | same |

Only Chromium exposes the accessibility tree to Playwright (through the
Chrome DevTools Protocol). For Firefox and WebKit, the CSS Containment
specification says the content of a `content-visibility: hidden` element is
skipped. That matches today's `display: none`, but nobody has checked it with
a screen reader.

## What `hs-tabs` needs

`src/components/hs-tabs.js` renders each panel inside its shadow root:

```html
<div part="panel" role="tabpanel" ?hidden=${index !== this.selected} tabindex="0">
  <slot name="panel-N"></slot>
</div>
```

1. **Render `hidden="until-found"`** on inactive panels instead of the
   boolean `?hidden`. Lit: `hidden=${index !== this.selected ? 'until-found' : nothing}`.
2. **Set `tabindex="0"` only on the selected panel.** Otherwise each
   inactive panel is an empty tab stop in supporting browsers.
3. **Remove the padding from hidden panels:**
   `[part='panel'][hidden] { padding-block-start: 0 }`. Otherwise each
   inactive panel adds `--hs-tabs-panel-spacing` of empty space.
4. **Select the tab on `beforematch`.** The browser removes `hidden` from the
   panel, but the tab buttons do not know. The handler sets `selected` and
   fires `hs-tab-change`, as a click does.

A browser without support keeps today's behavior: the inactive panels stay
`display: none`, `beforematch` never fires, and find-in-page skips them.

`hs-accordion` needs nothing. It wraps `<details>`, which find-in-page
already opens in all three engines.

## Open

- **Safari Cmd+F scrolling** (WebKit 304174). Test by hand in Safari 27.3:
  search for text in an inactive tab and check that the page scrolls to it.
- **Screen readers in Firefox and Safari.** Check that inactive panel text
  is not read before the panel is revealed.

## Reproduce

Save each script in the repo root and run it with `node`, after
`npx playwright install firefox webkit`. Each
script serves its page through `page.route`, so no server is needed.

`probe.mjs` (box, Tab order, accessibility, text fragments):

```js
import { chromium, firefox, webkit } from 'playwright';

const page_html = `<!doctype html><html lang="en"><body>
<button id="before">before</button>
<div id="uf" hidden="until-found" style="padding-block: 20px">alpha secret text</div>
<div id="bogus" hidden="bogus" style="padding-block: 20px">bravo bogus text</div>
<div id="plain" hidden style="padding-block: 20px">charlie plain text</div>
<div id="ufTab" hidden="until-found" tabindex="0" style="padding-block: 20px">delta tabbable text</div>
<details id="det"><summary>more</summary><p>echo details text</p></details>
<button id="after">after</button>
<script>
  window.events = [];
  for (const el of document.querySelectorAll('[hidden], details')) {
    el.addEventListener('beforematch', () => events.push('beforematch:' + el.id));
  }
  document.getElementById('det').addEventListener('toggle', e => events.push('toggle:det:' + e.newState));
</script></body></html>`;

const probe = () => {
  const r = {};
  for (const id of ['uf', 'bogus', 'plain', 'ufTab']) {
    const el = document.getElementById(id);
    const cs = getComputedStyle(el);
    r[id] = { attr: el.getAttribute('hidden'), prop: String(el.hidden), display: cs.display,
      cv: cs.contentVisibility, height: Math.round(el.getBoundingClientRect().height) };
  }
  r.detOpen = document.getElementById('det').open;
  r.events = window.events.slice();
  return r;
};

for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  const browser = await type.launch();
  const serve = p => p.route('http://probe.test/**', r => r.fulfill({ contentType: 'text/html', body: page_html }));
  const page = await browser.newPage();
  await serve(page);
  await page.goto('http://probe.test/p.html');
  const initial = await page.evaluate(probe);
  await page.focus('#before');
  const order = [];
  for (let i = 0; i < 4; i++) {
    await page.keyboard.press('Tab');
    order.push(await page.evaluate(() => document.activeElement?.id || document.activeElement?.tagName));
  }
  let ax = 'not measured';
  if (name === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const { nodes } = await cdp.send('Accessibility.getFullAXTree');
    const names = nodes.filter(n => !n.ignored).map(n => n.name?.value).filter(Boolean).join(' | ');
    ax = { alpha: names.includes('alpha secret'), delta: names.includes('delta tabbable') };
  }
  const frag = {};
  for (const [label, text] of [['uf', 'alpha%20secret'], ['bogus', 'bravo%20bogus'], ['det', 'echo%20details']]) {
    const p2 = await browser.newPage();
    await serve(p2);
    await p2.goto('http://probe.test/p.html#:~:text=' + text);
    await p2.waitForTimeout(600);
    frag[label] = await p2.evaluate(probe);
    await p2.close();
  }
  console.log(name, browser.version(), JSON.stringify({ initial, order, ax, frag }));
  await browser.close();
}
```

`shadow.mjs` (slotted text in a shadow-root panel):

```js
import { chromium, firefox, webkit } from 'playwright';
const html = `<!doctype html><html lang="en"><body>
<x-tabs><p slot="p1">first panel words</p><p slot="p2">foxtrot slotted words</p></x-tabs>
<script>
customElements.define('x-tabs', class extends HTMLElement {
  constructor() { super();
    const r = this.attachShadow({ mode: 'open' });
    r.innerHTML = '<div id="a"><slot name="p1"></slot></div><div id="b" hidden="until-found"><slot name="p2"></slot></div>';
    window.events = [];
    r.getElementById('b').addEventListener('beforematch', () => events.push('beforematch:b'));
  }
});
</script></body></html>`;
for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  const browser = await type.launch();
  const page = await browser.newPage();
  await page.route('http://probe.test/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('http://probe.test/s.html#:~:text=foxtrot%20slotted');
  await page.waitForTimeout(700);
  console.log(name, browser.version(), JSON.stringify(await page.evaluate(() => {
    const b = document.querySelector('x-tabs').shadowRoot.getElementById('b');
    return { attr: b.getAttribute('hidden'), events: window.events };
  })));
  await browser.close();
}
```

`scroll.mjs` (does the revealed text scroll into view):

```js
import { chromium, firefox, webkit } from 'playwright';
const html = `<!doctype html><html lang="en"><body style="margin:0">
<div style="block-size: 3000px">spacer</div>
<div id="uf" hidden="until-found">golf hidden words</div>
<div style="block-size: 3000px">spacer</div></body></html>`;
for (const [name, type] of [['chromium', chromium], ['firefox', firefox], ['webkit', webkit]]) {
  const browser = await type.launch();
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.route('http://probe.test/**', r => r.fulfill({ contentType: 'text/html', body: html }));
  await page.goto('http://probe.test/t.html#:~:text=golf%20hidden');
  await page.waitForTimeout(1000);
  console.log(name, browser.version(), JSON.stringify(await page.evaluate(() => {
    const el = document.getElementById('uf'); const b = el.getBoundingClientRect();
    return { revealed: !el.hasAttribute('hidden'), inView: b.top >= 0 && b.bottom <= innerHeight };
  })));
  await browser.close();
}
```
