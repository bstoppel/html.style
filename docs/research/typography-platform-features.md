# Typography and fonts on the modern web platform

> Research note, not a decision record. Written 2026-12-25 against commit
> `99f3603` (branch `add-mission-doc`).
> Question from the maintainer: "Fonts and the modern web platform — do we
> cover it anywhere?" Prompted by Google Fonts' Nabla, a COLRv1 color font. The
> maintainer is also weighing whether to relax the support rule so that any
> feature that degrades gracefully is allowed even if not all three engines ship
> it. This note supplies facts for that decision. It does not make it.
>
> Every external source was read on 2026-12-25. Inline citations give the URL and
> that date. Browser support comes from MDN browser-compat-data (BCD) at commit
> [`7944de4`](https://github.com/mdn/browser-compat-data/commit/7944de4fe6bee415fe9a593b2dc58428181bc292)
> (committed 2026-12-25), read as raw JSON, not caniuse. Repo claims cite
> `file:line`. Sentences marked **Judgment:** are my reading, not a sourced fact.
>
> Two floors are reported. **Current**: Chrome 131 / Firefox 133 / Safari 18
> (CLAUDE.md). **Lock**: Chrome 157 / Firefox 162 / Safari 27.3, the floor the
> maintainer chose for the 2026 pinned release (lock 2026-12-31). A version
> marked "no" means BCD records no shipped, unprefixed, unflagged support.

## Short answer

No. Nothing in the repo covers fonts beyond a system font stack. There is no
`@font-face` rule, no web-font loading guidance, and no mention of color fonts,
font metrics, or font loading in `src/`, `docs/`, `website/`, or `README.md`
(`grep` for `@font-face`, `googleapis`, `fonts.google`: no matches). Typography
today is three font-stack primitives (`src/css/html.style.css:148-150`), three
semantic font tokens (`:248-250`), a seven-step fluid size scale (`:152-158`,
`:252-258`), hardcoded line heights (`:35`, `:374`), and two `text-wrap` values
(`:376`, `:403`). Weights use `font-variation-settings`, which is already filed
as a bug ([#127](https://github.com/bstoppel/html.style/issues/127)); this note
does not re-research it.

Findings that matter for the decisions ahead:

1. **Color fonts are not interoperable at the format level.** COLRv1 ships in
   Chrome and Firefox only; OpenType-SVG ships in Firefox and Safari only. No
   vector color format with gradients is in all three engines. Google Fonts
   handles this by sniffing the user agent: it serves Nabla to Safari as an
   OpenType-SVG file with **no `CPAL` table**, so `font-palette` and
   `@font-palette-values` have nothing to act on in Safari (section 1).
2. **Palette colors cannot be tokens.** `override-colors` requires an absolute
   color. `light-dark()`, `currentColor`, and system colors are excluded by
   definition, and an at-rule descriptor has no element to resolve `var()`
   against. This conflicts with mission principle 5 (section 1.3).
3. **The CLS tools are mostly at the floor.** `font-display` and `size-adjust`
   are at the current floor; `ascent-override`, `descent-override`, and
   `line-gap-override` reach Safari exactly at 27.3, the lock floor (section 2).
4. **The stylesheet already depends on graceful degradation.** `text-wrap:
   pretty` (`:403`) is not shipped in Firefox at either floor and needs Safari
   26. `ui-monospace` (`:150`) is Safari-only. Both fail silently and both are in
   the shipped stylesheet today (section 3).
5. **The failure-mode column (section 4) splits cleanly.** Most typography
   features fall to class (a) or (b), ignored with an identical or cosmetic
   result. The ones that change layout are new length units, `text-box`, and
   the `@font-face` metric overrides.

## 1. Color fonts

### 1.1 Format support

From BCD `css/at-rules/font-face.json`.

| Format | Chrome | Firefox | Safari | Current floor | Lock floor |
|---|---|---|---|---|---|
| COLRv0 (flat color layers) | 53 | 31 | 11.1 | Yes | Yes |
| COLRv1 (gradients, compositing, variable) | 98 | 107 | no | No (Safari) | No (Safari) |
| OpenType-SVG | no | 31 | 12.1 | No (Chrome) | No (Chrome) |
| sbix (Apple bitmap) | 66 | no | 9.1 | No (Firefox) | No (Firefox) |
| CBDT/CBLC (Google bitmap) | 66 | no | no | No | No |
| `src: … tech(color-COLRv1)` keyword | 108 | 107 | 17 | Yes | Yes |
| `@supports font-tech(…)` / `font-format(…)` | 108 | 106 | 17 | Yes | Yes |
| `src` drops an invalid item instead of the whole list | 108 (partial: `tech()` only) | 109 | no | No | No |

The Chromium team's own guidance is to serve COLRv1 where it is supported and
an alternative format (COLRv0, bitmap, or OpenType-SVG) elsewhere
([Chrome for Developers, COLRv1 fonts](https://developer.chrome.com/blog/colrv1-fonts),
2026-12-25). `tech()` inside `src` lets a stylesheet do that selection with no
script, at both floors.

### 1.2 Palette controls

From BCD `css/properties/font-palette.json` and
`css/at-rules/font-palette-values.json`.

| Feature | Chrome | Firefox | Safari | Current floor | Lock floor |
|---|---|---|---|---|---|
| `font-palette` (`normal`, `light`, `dark`, `<dashed-ident>`) | 101 | 107 | 15.4 | Yes | Yes |
| `@font-palette-values` with `font-family`, `base-palette`, `override-colors` | 101 | 107 | 15.4 | Yes | Yes |
| `palette-mix()` | 121 | no | no | No | No |
| `font-palette` animation (computed interpolation) | 121 | no | no | No | No |

The properties are at both floors. What they act on is not: a palette exists
only if the served font has a `CPAL` table (see 1.4).

### 1.3 Can palette descriptors take tokens?

From CSS Fonts 4 Editor's Draft of 24 December 2026,
[§ override-colors](https://drafts.csswg.org/css-fonts-4/#override-color) and
[§ base-palette](https://drafts.csswg.org/css-fonts-4/#base-palette-desc)
(2026-12-25):

- Grammar: `base-palette: light | dark | <integer [0,∞]>`;
  `override-colors: [ <integer [0,∞]> <color> ]#`.
- "Each specified `<color>` must be an absolute color, otherwise the descriptor
  is invalid." Colors "may use any supported colorspace", and the spec's own
  example uses `oklch()`.
- CSS Color 5 defines an absolute color as one that is not `currentColor`, a
  `<system-color>`, a `<light-dark-color>`, `contrast-color()`, or
  `device-cmyk()` ([css-color-5, absolute color](https://drafts.csswg.org/css-color-5/#absolute-color),
  ED of 18 December 2026, 2026-12-25).

| Value in `override-colors` | Allowed? | Basis |
|---|---|---|
| Literal `oklch(…)` | Yes | Absolute color |
| Relative color from a literal origin, `oklch(from oklch(…) calc(l + .1) c h)` | Yes by definition | Result is absolute. WPT has `font-palette-values-relative-colors.html`; I did not run it in each engine |
| `light-dark(…)` | No | Excluded from "absolute color" by css-color-5 |
| `currentColor`, system colors | No | Same |
| `var(--token)` | Unresolvable | A descriptor has no element to inherit a custom property from. The Fonts 4 draft is inconsistent here: one example writes `2 var(--highlight)` and a note talks about "the value of variables inside the `@font-palette-values` rule", next to the absolute-color requirement. Not tested in engines |

What *can* be a token is the palette **selection**: `font-palette` is an
ordinary inherited property, so
`font-palette: var(--hs-display-palette, normal)` works, and a theme can point
it at a different `@font-palette-values` name. The colors inside each named
palette must be literals.

`light`/`dark` keywords select palettes the font itself flags as light- or
dark-background. Those flags exist only in `CPAL` version 1. Nabla's `CPAL` is
version 0 (7 palettes of 10 entries, read from the served TTF header), so for
Nabla `light` and `dark` behave as `normal`.

### 1.4 What Google Fonts serves for Nabla

Probed on 2026-12-25 by requesting
`https://fonts.googleapis.com/css2?family=Nabla&display=swap` with desktop
Chrome 143, Firefox 146, and Safari 26.2 user-agent strings, then reading the
table directory of the `latin` WOFF2 file each one received.

| Requesting UA | Marker Google adds to `body` | Tables in the `latin` WOFF2 | Size |
|---|---|---|---|
| Chrome | `--google-font-color-nabla: colrv1` | `COLR` (v1) + `CPAL` + `glyf` | 40 KB |
| Firefox | `--google-font-color-nabla: colrv1` | same file as Chrome | 40 KB |
| Safari | `--google-font-color-nabla: otsvg` | `SVG ` + `glyf`, **no `COLR`, no `CPAL`** | 111 KB |
| Unknown UA (`curl`) | `--google-font-color-nabla: none` | one TTF with `COLR`, `CPAL`, and `SVG ` | 1.4 MB |

With the variation axes requested (`Nabla:EDPT,EHLT@0..200,0..24`) Safari's file
gains `fvar`/`gvar` but is still `SVG `-only (116 KB vs 52 KB for Chrome).
Nabla is OFL-licensed, so self-hosting is permitted
([google/fonts `ofl/nabla/METADATA.pb`](https://github.com/google/fonts/blob/main/ofl/nabla/METADATA.pb),
2026-12-25).

Consequences:

- In Safari, `font-palette` and `@font-palette-values` do nothing for
  Google-served Nabla, because the file has no palette table.
- **Judgment:** the Safari file's variation axes probably do not move the color
  artwork, because OpenType-SVG glyphs are static SVG documents and `gvar` only
  varies the `glyf` outlines. Not verified in a browser.
- An engine that supports none of the font's color tables draws the plain
  `glyf` outlines in the element's `color`. The spec requires
  `@font-palette-values` to be ignored where color fonts are unsupported or
  disabled ([§ @font-palette-values](https://drafts.csswg.org/css-fonts-4/#font-palette-values),
  2026-12-25).

## 2. Loading web fonts without hurting CLS

From BCD `css/at-rules/font-face.json` and `html/elements/link.json`.

| Feature | Chrome | Firefox | Safari | Current floor | Lock floor | What it does |
|---|---|---|---|---|---|---|
| `font-display` | 60 | 58 | 11.1 | Yes | Yes | Block/swap periods. `optional` gives a short block and no swap, so a late font never shifts layout ([§ font-display](https://drafts.csswg.org/css-fonts-4/#font-display-desc), 2026-12-25) |
| `size-adjust` | 92 | 92 | 17 | Yes | Yes | Scales a fallback face so its glyph widths match the web font |
| `ascent-override`, `descent-override`, `line-gap-override` | 87 | 89 | **27.3** | No (Safari) | Yes, exactly at floor | Fixes line box height of the fallback so the swap does not move lines |
| `unicode-range` | 1 | 36 | 3.1 | Yes | Yes | Download only the subsets a page uses. Google Fonts already splits by subset (seen in the Nabla CSS) |
| `local()` in `src` | (part of `src`, 4) | 3.5 | 3.1 | Yes | Yes | Uses an installed font, or names a local fallback face for metric overrides |
| WOFF2 | 36 | 39 | 10 | Yes | Yes | |
| `<link rel="preload" as="font">` | 50 | 85 | 11.1 | Yes | Yes | Font preloads need `crossorigin`, even same-origin, because fonts are fetched in anonymous CORS mode ([MDN rel=preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload), 2026-12-25) |
| `fetchpriority` on `<link>` | 101 | 132 | 17.2 | Yes | Yes | |
| `@font-face` `font-feature-settings` descriptor | 140 | 34 | 10 | No (Chrome) | Yes | |
| `@font-face` `font-variation-settings` descriptor | 140 | 62 | no | No | No | |
| `@font-face` `font-width` descriptor | 154 | no | 18.4 | No | No | `font-stretch` descriptor is the interoperable spelling (62 / 62 / 10.1) |

The standard no-build CLS recipe is a second `@font-face` that points
`src: local("Arial")` (or similar) at a fallback and sets `size-adjust` plus the
three overrides to match the web font. All of it is plain CSS. Below Safari 27.3
the three overrides are ignored and only `size-adjust` applies, so line heights
can still jump on swap in older Safari.

**Self-hosting vs Google Fonts, facts only:**

- Every request to `fonts.googleapis.com` / `fonts.gstatic.com` sends the
  visitor's IP address to Google, as any HTTP request does.
- Landgericht München I, judgment of 20 January 2022, Az. 3 O 17493/20, held that
  embedding Google Fonts dynamically without consent transmitted the visitor's
  IP address to Google unlawfully under the GDPR, granted an injunction, and
  awarded €100 damages under Art. 82(1) GDPR
  ([gesetze-bayern.de, GRURRS 2022, 612](https://www.gesetze-bayern.de/Content/Document/Y-300-Z-GRURRS-B-2022-N-612),
  2026-12-25). It is a regional court decision, not binding EU-wide precedent.
- The shared-cache argument for a CDN no longer holds: Chrome partitions its
  HTTP cache by top-level site from Chrome 86, and the same page lists Safari as
  partitioning by top-level eTLD+1
  ([Chrome for Developers, HTTP cache partitioning](https://developer.chrome.com/blog/http-cache-partitioning),
  2026-12-25). The page names fonts as an example of resources affected.
- Google Fonts does UA-specific format selection (section 1.4). A self-hosted
  color font has to replicate that with `tech()` in `src`, or pick one format and
  accept the fallback in the other engines.

## 3. Typography features not used today

From BCD `css/properties/*.json`, `css/types/length.json`.

### 3.1 Existing usage, checked against both floors

| Usage | Location | Chrome | Firefox | Safari | Current floor | Lock floor |
|---|---|---|---|---|---|---|
| `text-wrap: balance` | `:376` (headings) | 114 | 121 | 17.5 | Yes | Yes |
| `text-wrap: pretty` | `:403` (`p`) | 117 | **no** | **26** | No (Firefox, Safari) | No (Firefox) |
| `system-ui` | `:148` | 56 | 92 | 11 | Yes | Yes |
| `ui-monospace` | `:150` (first in the mono stack) | **no** | **no** | 13.1 | No | No |
| `text-size-adjust` (unprefixed) | `:30` | 54 | no | no | No | No (prefixed forms cover the rest, `:28-29`) |

`text-wrap: pretty` and `ui-monospace` are both silently skipped where
unsupported: normal line breaking, and the next family in the stack. The
stylesheet already relies on this.

### 3.2 Candidates

| Feature | Chrome | Firefox | Safari | Current | Lock | Notes |
|---|---|---|---|---|---|---|
| `font-size-adjust: <number>` | 127 | 3 | 16.4 | Yes | Yes | Keeps x-height constant across the fallback chain |
| `font-size-adjust: from-font` | 127 | 118 | 17 | Yes | Yes | |
| `font-size-adjust` two-value (`cap-height 0.7`) | 127 | 92 | 17 | Yes | Yes | |
| `font-optical-sizing` | 79 | 62 | 13.1 | Yes | Yes | Initial value `auto` already applies `opsz` |
| `font-synthesis` shorthand (`weight`, `style`, `small-caps`) | 97 | 34 | 9 | Yes | Yes | |
| `font-synthesis-weight` / `-style` / `-small-caps` longhands | 97 | 111 | 16.4 | Yes | Yes | |
| `font-synthesis-position` / `position` keyword | no | 118 | no | No | No | |
| `font-synthesis-style: oblique-only` | no | 137 | preview | No | No | |
| `font-variant-numeric` (`tabular-nums`, `slashed-zero`, fractions) | 52 | 34 | 9.1 | Yes | Yes | |
| `font-variant-caps` | 52 | 34 | 9.1 | Yes | Yes | |
| `font-variant-alternates` | 111 | 34 | 9.1 (functional values 16.2) | Yes | Yes | Needs `@font-feature-values` (111 / 34 / 9.1) |
| `font-variant-position: sub/super` | 117 (partial) | 34 | 9.1 (partial) | Yes | Yes | Chrome and Safari do not synthesize when the font lacks the glyphs |
| `font-variant-emoji` | 131 | 141 | preview | No | No (Safari) | |
| `text-box`, `text-box-trim`, `text-box-edge` (`cap`, `alphabetic`, `text`, `ex`) | 133 | 154 | 18.2 | No (Chrome, Firefox) | Yes | `ideographic` edges Firefox only; inline-element trimming not in Chrome |
| `hanging-punctuation` | no | no | 26.5 (partial from 10) | No | No | |
| `initial-letter` | 110 | no | `-webkit-` only | No | No | |
| `text-autospace` | 140 (only `normal`, `no-autospace`) | 145 | 18.4 | No | Yes (partial in Chrome) | CJK/Latin spacing |
| `text-spacing-trim` | 123 | no | no | No | No | |
| `font-language-override` | 143 | 34 | no | No | No | |
| `font-width` property | no | 155 | 18.4 | No | No | Use `font-stretch` (60 / 9 / 11; percentages 62 / 61 / 11.1) |
| `font-weight: <number>` (1-1000) | 62 | 61 | 11 | Yes | Yes | The fix in #127 |
| `font-style: oblique <angle>` | 62 (partial) | 61 | 11.1 (partial) | Partial | Partial | Chrome and Safari snap: 14-90deg acts as 14deg, below 14deg acts as `normal` |
| `font-variation-settings` | 62 | 62 | 11 | Yes | Yes | For custom axes only once #127 lands |

Variable-font axis mapping: `font-weight` drives `wght`, `font-stretch` drives
`wdth`, `font-style: italic`/`oblique <angle>` drives `ital`/`slnt`, and
`font-optical-sizing: auto` drives `opsz`. Custom axes (Nabla's `EDPT`, `EHLT`)
have no property and need `font-variation-settings`.

### 3.3 Generic families

| Family | Chrome | Firefox | Safari | Current | Lock |
|---|---|---|---|---|---|
| `system-ui` | 56 | 92 | 11 | Yes | Yes |
| `ui-sans-serif`, `ui-serif`, `ui-monospace`, `ui-rounded` | no | no | 13.1 | No | No |
| `math` | 109 | 149 | 26.2 | No | Yes |
| `fangsong` | not in BCD at this commit | | | | |

### 3.4 Font-relative length units

| Unit | Chrome | Firefox | Safari | Current | Lock |
|---|---|---|---|---|---|
| `cap` | 118 | 97 | 17.2 | Yes | Yes |
| `ic` | 106 | 97 | 15.4 | Yes | Yes |
| `lh` | 109 | 120 | 16.4 | Yes | Yes |
| `rlh` | 111 | 120 | 16.4 | Yes | Yes |
| `rcap`, `rex`, `ric`, `rch` | 111-118 | 147 | 17.2 | No (Firefox) | Yes |

`lh` and `rlh` would let spacing follow line height. Line heights are
hardcoded today (`:35` body 1.5, `:374` headings 1.2), not tokens.

## 4. Failure mode when unsupported

Classes: **(a)** ignored, page identical to today; **(b)** ignored, cosmetic
difference only; **(c)** layout, legibility, or accessibility changes;
**(d)** needs `@supports` or JS to be safe.

"Missing at lock" names the engine(s) still lacking it at the lock floor.

| Feature | Missing at lock | Class | What the unsupported engine shows |
|---|---|---|---|
| `text-wrap: pretty` (in use) | Firefox | b | Normal greedy line breaks; occasional orphan |
| `ui-monospace` (in use) | Chrome, Firefox | a | Next family in the stack |
| `ui-sans-serif` etc. in a stack | Chrome, Firefox | a | Next family. As the only family: UA default font, class c |
| `font-family: math` in a stack | none | a | Next family |
| COLRv1 font alone | Safari | b | Monochrome `glyf` outlines in `color`. **Judgment:** for a display face this is a large visual change but text stays legible |
| OpenType-SVG font alone | Chrome | b | Same as above |
| COLRv1 + SVG via `tech()` in `src` | none | b | Each engine downloads the format it supports; no script |
| `font-palette` / `@font-palette-values` | none (but Safari gets no `CPAL` from Google Fonts) | b, can be c | Default palette. Class c if the palette was chosen for contrast against a dark background |
| `palette-mix()` | Firefox, Safari | b | Declaration invalid; earlier `font-palette` applies |
| `font-display` | none | a | |
| `size-adjust` | none | c | Fallback-to-web-font swap shifts layout (CLS) |
| `ascent/descent/line-gap-override` | none at lock; Safari below 27.3 | c | Line boxes jump on swap (CLS) |
| `unicode-range` | none | a | |
| `font-size-adjust` | none | b | Fallback font renders at a different apparent size |
| `font-optical-sizing` | none | a | Initial value is already `auto` |
| `font-synthesis*` | Chrome, Safari for `position` | b | Faux bold/italic/small caps where you asked for none, or the reverse |
| `font-variant-numeric/caps/alternates` | none | b | Proportional digits, real caps instead of small caps. Table columns may not align |
| `font-variant-emoji` | Safari | b | Default emoji presentation |
| `text-box-trim` / `text-box-edge` | none at lock; Chrome, Firefox below it | c | Half-leading stays; boxes are taller and optical centering is off. Becomes visible if other values (negative margins, tight padding) assume the trim |
| `hanging-punctuation` | Chrome, Firefox | b | Punctuation sits inside the text block |
| `initial-letter` | Firefox, Safari unprefixed | d | Alone: nothing (a). With a fallback `font-size` for older engines: an oversized inline letter unless gated by `@supports` |
| `text-autospace` | partial Chrome | a | No extra CJK/Latin spacing |
| `font-width` property | Chrome | b | Use `font-stretch` instead and nothing is lost |
| `font-style: oblique <angle>` | partial Chrome, Safari | b | Snaps to 14deg or upright |
| `cap`, `ic`, `lh`, `rlh` | none | c | Whole declaration invalid; falls back to the previous declaration or the initial value |
| `rcap`, `rex`, `ric`, `rch` | none at lock; Firefox below it | c | Same |
| `@font-face` `font-variation-settings` | Safari | b | Face uses default axis values unless the property is also set |

**Judgment:** for typography the rule "unsupported means ignored" holds for
almost every property, because a property the engine does not know drops only
that declaration. The real risks are (1) new length units, which take the whole
declaration with them, and (2) anything that changes box geometry (`text-box`,
metric overrides) where other values were tuned against the supported result.
A graceful-degradation policy would need to say whether class (c) qualifies,
not only whether (a) and (b) do.

## 5. Token implications

Mission principle 5: every setting is a custom property with a token default.

| Feature | Fits as | Example |
|---|---|---|
| Font families | Exists | `--p-font-*` (`:148-150`), `--font-*` (`:248-250`) |
| Weights | `--p-font-weight-*` → semantic | Proposed in #127 |
| Line height | `--p-leading-*` → `--leading-body`, `--leading-heading` | Hardcoded today (`:35`, `:374`). Pairs with `lh`/`rlh` |
| `font-size-adjust` | Semantic token next to each font token | `--font-body-size-adjust: from-font` |
| `font-variant-numeric` | `--hs-*` setting where numbers align (tables, `hs-badge`) | `--hs-table-numeric: tabular-nums` |
| `text-wrap` | Semantic | `--text-wrap-heading: balance` |
| `text-box` | Semantic | `--text-box-heading: trim-both cap alphabetic` |
| `font-palette` selection | `--hs-*` or semantic, value is a palette name | `font-palette: var(--font-display-palette, normal)` |
| `font-optical-sizing`, `font-synthesis` | Semantic, rarely changed | |

Cannot be routed through custom properties:

| Feature | Why |
|---|---|
| Every `@font-face` descriptor (`src`, `font-display`, `size-adjust`, the three overrides, `unicode-range`) | At-rule descriptors take no `var()`. A consumer overrides by declaring their own `@font-face` with the same family; that needs no build step or JS, but it is not a custom property |
| `@font-palette-values` colors (`override-colors`) | Must be absolute colors; `light-dark()` and token references are excluded or unresolvable (1.3). Palette colors cannot follow the theme or `--p-brand-hue` |
| Dark-mode palette switching | `light-dark()` takes colors and (from 150 / 150 / 27) images, not a `font-palette` identifier. `prefers-color-scheme` is not on CLAUDE.md's list of allowed preference queries, and a media query would not follow a theme toggle anyway. **Judgment:** container style queries on a custom property (Chrome 111 / Firefox 151 / Safari 18, at the lock floor, the former container style queries record) could switch `font-palette`, but that needs the theme toggle to set a property |
| Custom variation axes (`EDPT`, `EHLT`) | Settable via `font-variation-settings: "EDPT" var(--x)`, but `font-variation-settings` is all-or-nothing: setting one axis resets others not listed |

OKLCH-only (out-of-scope table) is compatible: `override-colors` accepts literal
`oklch()`.

## Candidates

**Adoptable at the current floor** (all three engines at Chrome 131 / Firefox 133 / Safari 18):

- `font-weight` in place of `font-variation-settings` (#127).
- `font-size-adjust` (number, `from-font`, two-value) on the font tokens.
- `font-variant-numeric: tabular-nums` where digits align.
- `font-synthesis` longhands, `font-optical-sizing` (no-op today).
- `cap`, `ic`, `lh`, `rlh` units; line-height tokens.
- Documented consumer recipes: `@font-face` with `font-display`, `size-adjust`,
  `unicode-range`, `local()`, preload with `crossorigin`; COLRv1/SVG selection
  with `tech()`; `font-palette` + `@font-palette-values` with OKLCH literals.

**Adoptable at the 2026 lock floor** (Chrome 157 / Firefox 162 / Safari 27.3):

- `text-box` / `text-box-trim` / `text-box-edge` (Firefox 154, Chrome 133).
- `ascent-override`, `descent-override`, `line-gap-override` in a recipe
  (Safari 27.3, the floor exactly).
- `rcap`, `rex`, `ric`, `rch` (Firefox 147).
- `font-family: math` (Firefox 149, Safari 26.2).
- `@font-face` `font-feature-settings` descriptor (Chrome 140).

**Only under a graceful-degradation rule** (one engine missing at the lock floor, class a or b):

- `text-wrap: pretty`. Already shipped at `:403`; Firefox missing.
- `ui-monospace` and the other `ui-*` generics in a stack. `ui-monospace`
  already shipped at `:150`.
- COLRv1 or OpenType-SVG color fonts (one format each misses an engine; `tech()`
  covers both if both files ship).
- `hanging-punctuation` (Safari only), `font-variant-emoji` (Safari missing),
  `text-autospace` (Chrome partial).

**Not recommended:**

- `palette-mix()` and animated `font-palette` (Chrome only).
- `initial-letter` (Firefox missing, Safari prefixed, needs `@supports`, class d).
- `font-width` property (Chrome missing; `font-stretch` does the same job).
- `text-spacing-trim`, `font-language-override`, `font-synthesis-position`,
  `oblique-only` (one engine each).
- A framework-shipped web font or color font in `dist/`. **Judgment:** nothing
  in the mission asks for it, it adds bytes for every user, and the palette
  colors could not be themed through tokens (section 5). Recipes keep it
  delete-key friendly.

## Sources

**Specifications** (all read 2026-12-25)
- [CSS Fonts 4 ED, 24 December 2026](https://drafts.csswg.org/css-fonts-4/):
  [§ font-palette](https://drafts.csswg.org/css-fonts-4/#font-palette-prop),
  [§ @font-palette-values](https://drafts.csswg.org/css-fonts-4/#font-palette-values),
  [§ base-palette](https://drafts.csswg.org/css-fonts-4/#base-palette-desc),
  [§ override-colors](https://drafts.csswg.org/css-fonts-4/#override-color),
  [§ font-display](https://drafts.csswg.org/css-fonts-4/#font-display-desc).
- [CSS Color 5 ED, 18 December 2026](https://drafts.csswg.org/css-color-5/#absolute-color),
  [CSS Color 4 ED, 22 December 2026](https://drafts.csswg.org/css-color-4/).

**Browser support:** BCD at
[`7944de4`](https://github.com/mdn/browser-compat-data/tree/7944de4fe6bee415fe9a593b2dc58428181bc292):
`css/at-rules/font-face.json`, `font-palette-values.json`,
`font-feature-values.json`, `supports.json`; `css/properties/` `font-palette`,
`font-size-adjust`, `font-optical-sizing`, `font-synthesis*`, `font-variant-*`,
`font-variation-settings`, `font-feature-settings`, `font-family`,
`font-weight`, `font-stretch`, `font-width`, `font-style`,
`font-language-override`, `text-box*`, `text-wrap*`, `hanging-punctuation`,
`initial-letter`, `text-autospace`, `text-spacing-trim`, `text-size-adjust`;
`css/types/length.json`, `css/types/color.json`; `html/elements/link.json`.

**Other**
- [Chrome for Developers, COLRv1 Color Gradient Vector Fonts](https://developer.chrome.com/blog/colrv1-fonts).
- [Chrome for Developers, HTTP cache partitioning](https://developer.chrome.com/blog/http-cache-partitioning).
- [MDN, rel=preload](https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Attributes/rel/preload).
- [LG München I, 3 O 17493/20 (GRURRS 2022, 612)](https://www.gesetze-bayern.de/Content/Document/Y-300-Z-GRURRS-B-2022-N-612).
- [google/fonts `ofl/nabla`](https://github.com/google/fonts/tree/main/ofl/nabla).

**Local probes:** `curl` against `fonts.googleapis.com/css2?family=Nabla` with
three desktop UA strings on 2026-12-25; WOFF2 table directories and the TTF
`COLR`/`CPAL` headers parsed by a short Python script. No browser rendering was
done; nothing here was checked in Firefox, WebKit, or Chromium directly.
