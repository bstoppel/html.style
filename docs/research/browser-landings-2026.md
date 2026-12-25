# Browser landings in 2026

What reached the web platform in 2026, and where each feature touches
html.style. This is the input to the 2026 lock under
[ADR-0004](../adr/0004-yearly-standards-snapshot.md).

## Method

- Source: the `web-features` npm package, version 3.51.0, read on
  12/24/2026. MDN and caniuse draw their Baseline badges from the same data.
- "Baseline in 2026" means the feature's `baseline_low_date` falls in 2026,
  so Blink, Gecko, and WebKit all shipped it by that date.
- "Shipped in 2026, not Baseline" means one or two engines shipped it in a
  2026 release, by the release dates in the same package.
- Usage counts come from `grep` over `src/css`, `src/components`, `src/js`,
  and `src/*.html`.
- The dataset lists 86 features that became Baseline in 2026, and 107 more
  that one or two engines shipped in 2026. The tables keep only the features
  that touch a CSS framework, its components, or its starter template. They
  leave out JavaScript language features, WebAssembly, WebGL, streams, and
  workers.

The stated floor on 12/24/2026 was Chrome 131, Firefox 133, and Safari 18.
The 2026 lock raised it to Chrome 157, Firefox 162, and Safari 27.3, which
deleted the three fallbacks in the first table.

## Baseline in 2026, with a fallback already waiting to be deleted

The code already uses these features when the browser has them. Below the
feature, it falls back to a hand-built path, and a code comment explains why.
If the floor passes the feature, the fallback can go.

| Feature | Baseline | Versions | Where html.style waits for it |
|---|---|---|---|
| Anchor positioning | 12/08/2026 | C157 F162 S27 | `src/components/position.js`: script positioning when `position-anchor` is not supported |
| `<dialog closedby>` | 12/14/2026 | C134 F141 S27.3 | `src/components/hs-dialog.js`: backdrop-click handler when `closedby` is not supported |
| `popover="hint"` | 12/14/2026 | C151 F153 S27.3 | `src/components/hs-tooltip.js`: uses `manual` because `hint` is above the floor |

## Baseline in 2026, with a clear fit

| Feature | Baseline | Versions | Fit | Status |
|---|---|---|---|---|
| `contrast-color()` | 04/10/2026 | C147 F146 S26 | Readable text on any brand color a user sets, which supports ADR-0003 | Used for text on action fills (buttons, skip link, `hs-menu`, `hs-copy`, `hs-tooltip`) |
| `field-sizing: content` | 06/16/2026 | C123 F152 S26.2 | Auto-growing `<textarea>` with no JavaScript | Used for textareas; closes spike [#88](https://github.com/bstoppel/html.style/issues/88) |
| `text-box` | 08/18/2026 | C133 F154 S18.2 | Optical centering of text in buttons and badges | Not used |
| Scroll-driven animations | 10/27/2026 | C115 F159 S26 | Motion with no JavaScript, through the motion tokens | Not used; spike [#89](https://github.com/bstoppel/html.style/issues/89) |
| Cross-document view transitions | 12/08/2026 | C126 F162 S18.2 | Page transitions for static multi-page sites | Used since ADR-0008 |
| `blocking="render"`, `<link rel="expect">` | 12/08/2026 | C124 F162 S18.2 | Pairs with cross-document view transitions in the starter template | Not used |
| `:open` | 05/11/2026 | C133 F136 S26.5 | Styles open `<details>`, `<dialog>`, and `<select>` | Not used; `details[open]` instead |
| Container style queries | 05/19/2026 | C111 F151 S18 | Theme variants by custom property | Declined in [ADR-0010](../adr/0010-container-style-queries.md) |
| `@scope` | 03/24/2026 | C143 F146 S26.4 | Scoped light-DOM component styles | Declined in [#76](https://github.com/bstoppel/html.style/issues/76), with revisit criteria |
| `ariaNotify()` | 09/14/2026 | C141 F150 S27 | Announcements for `hs-toast` with no live-region element | Not used |
| `CloseWatcher` | 12/14/2026 | C126 F149 S27.3 | Escape and the Android back gesture for menus and popovers | Not used |
| Typed `attr()` | 12/14/2026 | C133 F155 S27.3 | Attribute values as CSS values, for the CSS-only elements | Used for the textarea `rows`/`cols` minimums under `field-sizing` |
| Scoped custom element registries | 10/27/2026 | C146 F159 S26 | Two html.style versions on one page | Not used |
| `light-dark()` for images | 09/14/2026 | C150 F150 S27 | Theme-aware background images | Not used |
| `sibling-index()`, `sibling-count()` | 08/18/2026 | C138 F154 S26.2 | Staggered motion with no inline styles | Not used |
| Global Privacy Control | 12/14/2026 | C159 F120 S27.3 | `src/js/html.style.js` already reads it | Used |

Invoker commands (`command`, `commandfor`) became Baseline on 12/12/2025, at
C135 F144 S26.2. They are above the current floor. Spike
[#87](https://github.com/bstoppel/html.style/issues/87) covers them.

## Baseline in 2026, with a smaller fit

Typography and visual detail: `text-indent: hanging` and `each-line`,
`hyphenate-limit-chars`, `text-decoration-skip-ink: all`, `::marker`, `shape()`,
`background-clip: border-area`, and the root font units `rcap`, `rch`, `rex`,
and `ric`.

CSS functions and rules: `progress()`, `random()`, `alpha()`, `revert-rule`,
`at-rule()` in `@supports`, name-only container queries, and
`:active-view-transition`.

Other: `ToggleEvent.source`, Custom Highlights, multiple import maps, and
unprefixed `user-select`.

## Shipped in one or two engines in 2026, not Baseline

These are candidates for progressive enhancement, or for a later floor.

| Feature | Versions | Fit |
|---|---|---|
| Customizable `<select>` | C135 S27 | `hs-combobox`; spike [#86](https://github.com/bstoppel/html.style/issues/86) |
| CSS carousel (`::scroll-marker`, `::scroll-button()`) | C135 | Spike [#85](https://github.com/bstoppel/html.style/issues/85) |
| `@function`, `if()` | C139 S27.3 | Derived tokens without repeated expressions |
| `corner-shape` | C139 S27.3 | Shape tokens for the design system |
| Interest invokers (`interestfor`) | C149 | Tooltips with no JavaScript |
| Reference target | C152 | ARIA references into shadow DOM, for the shadow components |
| Element-scoped view transitions | C147 | Possible answer to the shadow-DOM limit in ADR-0008 |
| Container scroll-state queries | C144 | Sticky and snapped states with no JavaScript |
| Speculation rules | C109 S27.3 | Faster navigation in the starter template |
| `text-wrap: pretty` | C117 S26 | Already used; unsupported browsers ignore it |
| `hidden="until-found"` | C102 F148 | Searchable collapsed content |
| Heading offset, heading pseudo-classes | F162 S27.3 | Heading levels inside components |
| Gap decorations | C149 | Rules between grid and flex items |

## Reproduce

Download the package into an empty directory, then filter `data.json`:

```bash
npm pack web-features && tar -xzf web-features-*.tgz
node -e '
const d = require("./package/data.json");
for (const [id, f] of Object.entries(d.features))
  if ((f.status?.baseline_low_date ?? "").startsWith("2026"))
    console.log(f.status.baseline_low_date, id);'
```
