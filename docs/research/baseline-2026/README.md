# 2026 baseline review

> **Note:** these reports are evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers here were updated: ADR-0004 was then
> two records, ADR-0004 (the yearly snapshot) and ADR-0012 (the floor is the
> last release of the year), and ADR-0005 was then ADR-0011. Where a passage
> needs the two old records apart, it keeps their old numbers and says so.
> Comments about what an ADR says or should change refer to the earlier text.

> Research note, not a decision record. Written 2026-12-26 on branch
> `typography-research`, after [ADR-0004](../../adr/0004-browser-floor-and-yearly-release.md)
> set the 2026 floor to Chrome and Edge 159, Firefox 162, and Safari 27.3.
> Data: MDN browser-compat-data 8.1.14 and web-features 3.51.0.
> Seven agents each reviewed one area. Their reports are in this folder. Paths
> under `/private/tmp` in those reports are session files and are not kept.

| Report | Area |
|---|---|
| [css.md](css.md) | CSS properties, selectors, at-rules, units |
| [html-a11y.md](html-a11y.md) | HTML elements and attributes, accessibility |
| [js-webapi.md](js-webapi.md) | JavaScript and the Web APIs that components use |
| [fonts.md](fonts.md) | Font formats, `@font-face`, font loading |
| [media.md](media.md) | Images, audio, video, SVG |
| [delivery.md](delivery.md) | The starter's `<head>`, delivery, security, privacy |
| [taxonomy.md](taxonomy.md) | Every platform area, its data source, and the yearly list |

## Short answer

The move from Chrome 157 to 159 adds almost nothing. Three features become
Baseline:

- Global Privacy Control. `src/js/html.style.js` already reads it, and the
  code is a bug ([#131](https://github.com/bstoppel/html.style/issues/131)).
- The media state pseudo-classes (`:playing`, `:paused`). Skip: nothing styles
  playback state.
- WebTransport. Out of scope.

The value of the review is elsewhere: bugs that do not depend on the floor,
text that states the old floor, and a structure for tracking every platform
area each year.

## Decisions for the maintainer

1. **Home of the yearly feature list.** The taxonomy report proposes
   `docs/standards/README.md` (method, scope, data sources) plus one file per
   year, made by moving `docs/research/browser-landings-2026.md` to
   `docs/standards/2026.md`. The move breaks links in five files, including
   the mission. The other option keeps the research file and adds a pointer.
   Recommendation: move it.
2. **Mission scope.** The mission never says what "the platform" includes.
   Next to "the three pillars", a reader can take it as HTML, CSS, and
   JavaScript only. The taxonomy report suggests one sentence in the vision
   that names fonts, media, accessibility, delivery, and security. The words
   are the maintainer's.
3. **ADR-0005 amendments.** Four agents found gaps:
   - Rule 1 reads as visual only. A missing accessibility feature can keep the
     page's look and lose an accessible name. Rule 1 should include the
     accessibility tree.
   - Fonts and media degrade by **negotiation**: the page lists several
     resources and the browser picks one it supports (`src` with `tech()`, a
     font stack, `<source type>`). Rule 1 should name it as a fourth
     mechanism. No separate fonts or media ADR is needed.
   - Prefixed aliases next to the standard property, such as
     `-webkit-text-size-adjust`: allowed or not?
   - Rule 3 fails JPEG XL and ICO, which BCD marks `standard_track: false`
     although both are ISO standards. Media types need their own test.
4. **What "Baseline" counts.** Edge disables JPEG XL, which Blink ships. The
   media report proposes that Baseline means every browser at the floor, not
   every engine. That changes both old floor records, ADR-0004 and ADR-0012,
   which are now ADR-0004.
5. **The HTML and JavaScript ADRs.** The evidence is ready:
   - HTML needs a rule for each attribute value. An unknown attribute is
     ignored. An unknown value falls back to the spec's invalid-value
     default. For `hidden="until-found"` that is plain `hidden`, which is
     safe. For `popover="hint"` it is `manual`, which loses light dismiss
     and is not safe ([html-a11y.md](html-a11y.md)).
   - JavaScript fails three ways: silently, by returning `undefined`, or by
     throwing. The JS report proposes two rules: new syntax only when it is
     Baseline, and new APIs behind a guard with no `else`
     ([js-webapi.md](js-webapi.md)).
6. **A security ADR.** Should html.style work under a strict Content Security
   Policy and Trusted Types? The inline theme script in `src/index.html` and
   the `innerHTML` uses in `src/js/html.style.js` decide it today.
7. **Global Privacy Control.** [#131](https://github.com/bstoppel/html.style/issues/131)
   gives two options.

## Bugs that do not depend on the floor

| Bug | Where | State |
|---|---|---|
| Images with `width`/`height` stretch in narrow containers | `html.style.css:40-47` | [#130](https://github.com/bstoppel/html.style/issues/130) |
| GPC toast claims html.style disabled all tracking | `html.style.js:78-120` | [#131](https://github.com/bstoppel/html.style/issues/131) |
| Starter loads `html.style.js` as a module, so it breaks from `file://`; icons 404 | `index.html:300`, templates, `site.webmanifest` | [#132](https://github.com/bstoppel/html.style/issues/132) |
| `.card-grid`, `.hero`, `.hero--split`, `.feature-grid` query their own container | `html.style.css:1542-1655` | Confirmed, not filed |
| `SmoothScroll` blocks every `#` link: no hash, no `:target`, no focus move, throws on `#1` | `html.style.js:167-192` | Not filed |
| `FormEnhancements` only runs on `novalidate` forms, where it overrides the author | `html.style.js:144-161` | Not filed |
| 14 of 19 `customElements.define` calls are unguarded; two bundles on one page stop every later component | `src/components/` | Not filed |
| `hs-dialog` has no accessible name; `hs-combobox` input has no name without its `label` attribute | `hs-dialog.js`, `hs-combobox.js` | Not filed |
| `hs-toggle` thumb moves the wrong way in right-to-left text | `hs-toggle.js:127` | Found by reading, not run |
| Dark-mode `accent-color` may fail contrast on Chrome Android, where support is partial | `html.style.css:649` | Needs a device test |
| Firefox 162: a backdrop tap with `closedby="any"` also reaches the element behind | Engine bug | List as a known engine bug |

## Adopt at the floor

Each item is Baseline at C159/F162/S27.3 and serves a need in the repo.

| Item | Where | Report |
|---|---|---|
| Invoker commands (`command="show-modal"`) replace inline `onclick` in the dialog demo; fix the `hs-dialog.js:11-13` comment | `examples.html:715-723` | html-a11y |
| `ariaLabelledByElements` names `hs-dialog` from its heading and `hs-combobox` from an outside `<label>` | components | html-a11y |
| `autocorrect="off"` and `spellcheck="false"` on the combobox filter | `hs-combobox.js` | html-a11y |
| `ariaNotify()` in `hs-copy` replaces the hidden status span | `hs-copy.js` | js-webapi |
| Implicit popover anchor (`showPopover({source})`) so `tether()` stops writing `anchor-name` on the consumer's trigger | `position.js`, `hs-menu.js:302`, `:364` | js-webapi |
| esbuild target set to the floor browsers in one constant the yearly lock edits | `build.js` | js-webapi |
| Logical `overflow-inline` / `overflow-block` | `html.style.css:459`, `hs-tabs.js:90`, `hs-combobox.js:167` | css |
| `font-weight` instead of `font-variation-settings` | [#127](https://github.com/bstoppel/html.style/issues/127) | — |
| Drop dead entries after `system-ui` in `--p-font-sans` | `html.style.css:148` | css, fonts |
| Fonts recipes (variable WOFF2, metric-matched fallback, color font per engine, palettes) and media recipes (responsive images, theme-aware images, video with captions, embeds) in `docs/design-system.md` | docs | fonts, media |
| `light-dark()` image values, documented, because they follow the theme toggle and `prefers-color-scheme` does not | docs | media |

## Enhancements to list (ADR-0005 rule 4)

Already shipped, missing from every record: `text-wrap: pretty`,
`ui-monospace`, `overlay` and the `allow-discrete` `display` transition in
`hs-tooltip` (`html.style.css:1117-1118`), and unprefixed `text-size-adjust`.

Waiting for the HTML ADR: speculation rules `prefetch` in the starter,
`hidden="until-found"` on inactive `hs-tabs` panels, `sizes="auto"`.

## Delete

Non-standard or dead declarations, which fail ADR-0005 rule 3 or never apply:
`-moz-text-size-adjust` (`:29`), `-webkit-font-smoothing` and
`-moz-osx-font-smoothing` (`:36-37`), deprecated `clip: rect()` (`:803`),
`-webkit-tap-highlight-color` (`hs-toggle.js:83`). The decision on prefixed
aliases (decision 3) settles `-webkit-text-size-adjust` (`:28`).

## Text that states the old floor or a wrong claim

- `README.md:797`, `:801`: Chrome 157, and "no fallback paths", which ADR-0005
  now contradicts.
- `website/support.html`, `website/platform-2026.html`: Chrome 157 and the
  feature-based rule.
- `README.md:504`, `hs-combobox.js:24-28`, `tests/README.md:155-157`: anchor
  positioning as above the floor, or the deleted script fallback.
- `CLAUDE.md` "Browser Fallbacks": the hex fallback example contradicts
  OKLCH-only and `CONTRIBUTING.md:48-54`.
- `CLAUDE.md:239`: says roles go through `ElementInternals`, but `hs-alert`,
  `hs-toast`, and `hs-tooltip` set `role` on the host. Narrow the rule; switch
  only after a screen-reader test.
- the former view transitions record: Firefox shipped cross-document view
  transitions in 162.
- `browser-landings-2026.md:52-53`, `website/platform-2026.html:114-115`:
  call `ariaNotify` and `CloseWatcher` drop-ins, with menus as the use case.
  Neither holds.
- Spike [#87](https://github.com/bstoppel/html.style/issues/87): says invokers
  are above the floor and asks for an `@supports` guard.
- `browser-landings-2026.md`: leaves out the font metric overrides, Baseline
  on 12/14/2026.

## Skip

`@function` and `if()` as tokens (they do not degrade safely; ADR-0005 now
says so), the media pseudo-classes, import maps, `modulepreload`, CSP in the
starter's `<head>`, `::cue` defaults (they compete with OS caption settings),
`object-view-box`, `palette-mix()`, `initial-letter`. Each report gives the
reason.
