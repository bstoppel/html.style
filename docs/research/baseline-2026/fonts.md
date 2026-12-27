# 2026 baseline proposal: fonts as a platform capability

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

> Agent proposal, not a decision. Written 12/26/2026 on branch
> `typography-research` (HEAD `0347dab`, with the working-tree CLAUDE.md that
> states the 159/162/27.3 floor and ADR-0004).
> Data: MDN browser-compat-data (BCD) 8.1.14 and web-features 3.51.0, read as
> local JSON. Scripts:
> `/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/fonts_bcd.py`
> (support per BCD key at the floor) and
> `/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/fonts_2026.py`
> (font keys with a 2026 release in any engine).
> Floor: Chrome/Edge 159, Firefox 162, Safari 27.3; mobile versions are the
> same. "At floor" means unprefixed, unflagged, not partial, in every engine.
> Builds on `docs/research/typography-platform-features.md` in the repo
> (the "research note"). It does not repeat that note's CSS property tables;
> `text-box`, `font-size-adjust`, units, and `font-variant-*` belong to the
> CSS agent. **Judgment:** marks my opinion.

## Summary

- Moving the floor from Chrome 157 to 159 changes nothing for fonts. No font
  key in BCD has a Chrome 158 or 159 entry.
- The one font capability that became Baseline in 2026 and matters to
  html.style is **font metric overrides** (`ascent-override`,
  `descent-override`, `line-gap-override`), Baseline on 12/14/2026 with
  Safari 27.3. `browser-landings-2026.md` does not list it. It completes the
  no-script CLS recipe for web fonts.
- Color fonts are still not interoperable at the format level. COLRv1 lacks
  WebKit; OpenType-SVG lacks Blink. A `src` list with `tech()` serves each
  engine a format it can draw, with no script. That is an enhancement under
  ADR-0005, and it is a consumer recipe, not something html.style ships.
- Fonts degrade through the platform's own fallback lists (`src`, the
  `font-family` stack, per-glyph fallback). ADR-0005 rule 1 names three
  mechanisms and none of them is this one. Proposal: add it.
- web-features hides three non-interoperable font formats inside features
  marked Baseline (`svg`, `font-face`). Font tracking must read BCD keys, not
  web-features feature status.
- Recommendation for what to ship: **no fonts, no new tokens, a recipe
  section in the docs**, and two small cleanups to the shipped font stacks.

## 1. Baseline at the floor

Versions are Chrome / Firefox / Safari. "New in 2026" means the last engine
shipped it in a 2026 release.

| Capability | BCD key | Versions | New in 2026 | Used today |
|---|---|---|---|---|
| WOFF2 | `css.at-rules.font-face.WOFF_2` | 36 / 39 / 10 | | No |
| COLRv0 (flat color layers) | `css.at-rules.font-face.OpenType_COLRv0` | 53 / 31 / 11.1 | | No |
| `src: format(<keyword>)` | `…font-face.src.format_keyword` | 108 / 105 / 4 | | No |
| `src: tech(<keyword>)` | `…font-face.src.tech_keyword` | 108 / 107 / 17 | | No |
| `@supports font-tech()` / `font-format()` | `css.at-rules.supports.font-tech`, `.font-format` | 108 / 106 / 17 | | No |
| `local()`, `unicode-range` | `…font-face.src`, `…font-face.unicode-range` | 4 / 3.5 / 3.1; 1 / 36 / 3.1 | | No |
| `font-display` | `…font-face.font-display` | 60 / 58 / 11.1 | | No |
| `size-adjust` | `…font-face.size-adjust` | 92 / 92 / 17 | | No |
| `ascent-override`, `descent-override`, `line-gap-override` | `…font-face.*-override` (web-features `font-metric-overrides`) | 87 / 89 / **27.3** | **Yes, 12/14/2026** | No |
| `font-feature-settings` descriptor | `…font-face.font-feature-settings` | 140 / 34 / 10 | No (2025) | No |
| `font-weight`, `font-style`, `font-stretch` descriptors | `…font-face.font-*` | all far below floor | | No |
| `font-palette` (`normal`, `light`, `dark`, named) | `css.properties.font-palette` | 101 / 107 / 15.4 | | No |
| `@font-palette-values` (`base-palette`, `override-colors`) | `css.at-rules.font-palette-values` | 101 / 107 / 15.4 | | No |
| `system-ui` | `css.properties.font-family.system-ui` | 56 / 92 / 11 | | Yes, `--p-font-sans` (`src/css/html.style.css:148`) |
| `font-family: math` | `css.properties.font-family.math` | 109 / **149** / 26.2 | **Yes, 03/24/2026** | No |
| Font Loading API core (`document.fonts`, `FontFace`, `ready`, `load()`, `check()`) | `api.FontFace`, `api.FontFaceSet` (web-features `font-loading`) | 35 / 41 / 10 (`check()` Chrome 120) | | No |
| `FontFace` in workers | `api.FontFace.worker_support` | 69 / 105 / 15 | | No |
| `FontFace.width` | `api.FontFace.width` | 154 / 155 / 18.5 | Yes (no web-features tag) | No |
| `FontFaceSet` `loading` event | `api.FontFaceSet.loading_event` | 35 / 41 / 26.2 | No (2025) | No |
| `<link rel="preload" as="font">` | `html.elements.link.rel.preload.as-font` | 50 / 85 / 11.1 | | No |
| CSP `font-src` | `http.headers.Content-Security-Policy.font-src` | 25 / 23 / 7 | | No |

## 2. Not Baseline at the floor

| Capability | Versions | Missing | Standards track |
|---|---|---|---|
| COLRv1 (gradients, compositing) | 98 / 107 / no | WebKit | Yes |
| OpenType-SVG | no / 31 / 12.1 | Blink | Yes |
| sbix (Apple bitmap color) | 66 / no / 9.1 | Gecko | Yes |
| CBDT/CBLC (Google bitmap color) | 66 / no / no | Gecko, WebKit | Yes |
| SVG fonts (SVG 1.1) | no / no / 3.1 | Blink, Gecko | No, deprecated |
| `src` drops one invalid item, not the whole list | 108 partial (`tech()` only) / 109 / no | WebKit | Yes |
| `font-variation-settings` descriptor | 140 / 62 / no | WebKit | Yes |
| `font-width` descriptor | 154 / no / 18.4 | Gecko | Yes |
| `FontFace.variationSettings` | 140 / 62 / no | WebKit | Yes |
| `FontFaceSet` `loadingdone` / `loadingerror` events | 35 / 41 / 10 partial | WebKit (partial) | Yes |
| `FontFaceSetLoadEvent` | 35 / 41 / no | WebKit | Yes |
| `FontFaceSet.entries()` / `keys()` / `values()` | 48 / 41 partial / 10 | Gecko (partial) | Yes |
| `CSSFontFaceDescriptors` (typed `CSSFontFaceRule.style`) | no / 150 / 26 | Blink | Yes |
| `ui-monospace`, `ui-sans-serif`, `ui-serif`, `ui-rounded` | no / no / 13.1 | Blink, Gecko | Yes |
| `font-palette` animation, `palette-mix()` | 121 / no / no | Gecko, WebKit | Yes |
| Local Font Access (`queryLocalFonts()`, `FontData`) | 103 desktop / no / no | Gecko, WebKit, Chrome Android | Yes |
| `<meta name="text-scale">` | 146 / no / no | Gecko, WebKit | Yes, experimental |
| `env(preferred-text-scale)` | 138 / no / no | Gecko, WebKit | Yes, experimental |
| `-webkit-font-smoothing` / `-moz-osx-font-smoothing` (BCD `font-smooth`) | prefixed only | all, unprefixed | **No** |

## 3. Corrections to the research note

| Note says | Data now says | Effect |
|---|---|---|
| Lock floor Chrome 157 | Chrome 159 (ADR-0004) | None for fonts. No font key changes in Chrome 158 or 159 |
| `font-variant-position: sub/super` is at both floors | BCD marks Chrome 117 and Safari 9.1 partial; web-features `font-variant-position` is not Baseline | Not Baseline. Hand to the CSS agent |
| OpenType-SVG, sbix, CBDT appear only as BCD rows | web-features places `OpenType_SVG` in the `svg` feature and sbix and CBDT in `font-face`. Both features are Baseline "high" | A tracker that reads web-features feature status would call all three Baseline. Read the BCD key, or web-features `by_compat_key` |
| `tech()` selection works "with no script, at both floors" | True for keywords an engine parses. WebKit has no `drop_invalid_item`: a `src` item it cannot parse invalidates the whole `src` descriptor | The recipe needs a cascade fallback for any keyword WebKit may not parse (section 5, recipe C) |
| (not covered) | `FontFace.width` is Baseline (154 / 155 / 18.5) while the `font-width` descriptor is not (Gecko) | Data inconsistency; no effect on html.style. Report only |

## 4. Candidates that safely degrade

Failure mode is what an engine without the feature shows.

| Candidate | Missing at floor | Failure mode | Decision |
|---|---|---|---|
| `ui-monospace` first in `--p-font-mono` (already shipped, `:150`) | Blink, Gecko | Next family in the stack | **Adopt** (keep). List it as an enhancement, as ADR-0005 already says |
| Color font recipe: `src` with `tech(color-COLRv1)`, then `tech(color-SVG)`, then a plain outline file | None, if all three files exist | Each engine takes the first item it supports. No script | **Adopt** as a documented consumer recipe. html.style ships no font |
| Single-format color font, annotated with `tech()` | WebKit (COLRv1) or Blink (SVG) | Engine skips the only item, the face fails, the `font-family` stack applies: the page as it is today | **Adopt** as recipe guidance: always annotate `tech()` |
| Single-format color font, not annotated | Same | Engine loads the file and draws the monochrome outlines in `color`. That is a third rendering, neither today's page nor the design | **Skip**. It fails ADR-0005 rule 1 read strictly |
| `font-palette` with `@font-palette-values` in the recipe | None (properties are Baseline) | Where the served file has no `CPAL` table (Google Fonts' Safari file), the default artwork | **Adopt** in the recipe, with the note's caveat that palette colors must be literals |
| `ui-serif`, `ui-sans-serif`, `ui-rounded` in the shipped stacks | Blink, Gecko | Next family | **Skip**. `system-ui` already gives the Apple face for sans; `ui-serif` would change only Safari's serif. Allowed is not wanted |
| Incremental Font Transfer, `tech(incremental)` | No BCD key | If WebKit does not parse the keyword, the whole `src` drops (section 3) | **Later**. Fails ADR-0005 rule 3: no BCD key to check |
| `font-variation-settings` descriptor | WebKit | Default axis values unless the property also sets them | **Skip**. html.style ships no faces; the property does the job |
| `font-width` descriptor or property | Gecko (descriptor), Blink (property) | Normal width | **Skip**. `font-stretch` is the Baseline spelling |
| `palette-mix()`, animated `font-palette` | Gecko, WebKit | Earlier `font-palette` applies | **Skip**. One engine, no use |
| `<meta name="text-scale" content="scale">` in the starter | Gecko, WebKit | Unknown `name` ignored; text stays at browser size | **Later**. It is HTML; ADR-0005 covers CSS only. **Judgment:** the strongest font item for the HTML record, because the rem-based type scale would follow the OS text size in Chrome |
| `env(preferred-text-scale)` | Gecko, WebKit | Declaration invalid; earlier declaration applies | **Skip**. The meta tag gives the effect without new CSS |
| Local Font Access | Gecko, WebKit | A call throws | **Skip**. JavaScript, permission prompt, no use |
| `FontFaceSetLoadEvent`, `loadingdone` | WebKit | Listener never fires with the data | **Skip**. If a component ever waits for fonts, `document.fonts.ready` is Baseline |

## 5. What html.style should ship or document

### Decisions

| Proposal | Decision | Reason |
|---|---|---|
| Ship a web font or color font in `dist/` | **Skip** | Bytes for every user, against principle 7. Palette colors cannot be tokens (research note 1.3) |
| Ship `@font-face` rules, for example a metric-matched fallback face | **Skip** | Override values depend on the consumer's font. Descriptors take no `var()`, so a shipped face cannot meet principle 5 |
| New font tokens (`--font-display`, palette selection) | **Skip** | No display face exists to point them at. Today's `--font-heading`, `--font-body`, `--font-code` already switch a page to a web font |
| A "Fonts" recipe section in `docs/design-system.md` | **Adopt** | All of it is plain CSS and HTML at the floor. It completes the CLS story, which became possible at Baseline on 12/14/2026 |
| Remove `-apple-system, BlinkMacSystemFont` from `--p-font-sans` | **Adopt**, low priority | Pre-`system-ui` aliases. `system-ui` is Baseline far below the floor and resolves to the same face, so the next two entries never supply a glyph |
| `-webkit-font-smoothing` / `-moz-osx-font-smoothing` in the reset (`:36-37`) | **Later**, maintainer call | Non-standard and prefix-only, macOS only. Principle 6 read literally excludes it. **Judgment:** remove it; it overrides the platform's text rendering |
| `font-family: math` | **Skip** | The UA stylesheet already applies it to `<math>`; html.style does not style MathML |
| Font Loading API in components | **Skip** | No component measures text before fonts load |

### The recipe section

Four recipes, each standalone CSS the consumer pastes into their own
stylesheet, after `html.style.css`:

- **A. Self-hosted variable font.** `@font-face` with `src: url(…)
  format(woff2)`, `font-weight: 100 900`, `font-display: swap`, and
  `unicode-range` when subsetting. A `<link rel="preload" as="font"
  type="font/woff2" crossorigin>` for the one face above the fold. Then point
  a token at it: `:root { --font-body: "Inter", var(--p-font-sans); }`. The
  token, not the face, is the override (principle 5). Depends on #127, which
  moves weights off `font-variation-settings`.
- **B. Metric-matched fallback (CLS).** A second face, for example
  `font-family: "Inter fallback"; src: local("Arial");` with `size-adjust`
  and the three overrides, listed second in the token. Baseline at the floor
  as of Safari 27.3. **Judgment:** state the limit plainly. `local("Arial")`
  is absent on many Linux and Android systems, and override values tuned for
  one local face are wrong for another. No dataset lists which local fonts
  each platform has.
- **C. Color font served per engine.** One `src` list: COLRv1 file with
  `tech(color-COLRv1)`, OpenType-SVG file with `tech(color-SVG)`, plain
  outline file last. Put COLRv1 first so Firefox, which supports both, gets
  the smaller file with palettes. For any keyword WebKit may not parse (today:
  `incremental`), write a safe `src` first and the enhanced `src` second in
  the same rule; WebKit keeps the first when it rejects the second. That is
  ADR-0005's cascade fallback applied to a descriptor.
- **D. Palettes.** `@font-palette-values --brand { font-family: …;
  override-colors: 0 oklch(…); }` with literal OKLCH colors, selected by
  `font-palette: var(--hs-…-palette, normal)`. State that palette colors do
  not follow `light-dark()` or `--p-brand-hue`, and that Google Fonts serves
  Safari a file with no palette table.

Recipes stay out of `dist/`, so the delete-key cost is zero.

## 6. Tracking fonts in the yearly feature list

### How fonts degrade

CSS has one failure behavior: an engine drops what it does not parse. Fonts
add a second one, which ADR-0005 rule 1 does not name. The platform walks a
fallback list and takes the first entry it can use:

1. **`src` list.** The engine skips an item whose `format()` or `tech()` it
   does not support. If no item loads, the face fails.
2. **`font-family` stack.** A family that does not exist or fails to load
   gives way to the next one, ending at a generic.
3. **Per-glyph fallback.** A character missing from the face is drawn from
   the next family that has it.

When the list ends at a family the page already used, the result is the page
as it is today, and no code stands in for the feature. The mechanism is the
same one `<picture>`/`<source type>` and `image-set(type())` use for media.

**Proposal: add a fourth mechanism to ADR-0005 rule 1**, "the engine skips an
entry in a platform fallback list (`src`, `font-family`, `image-set()`) and
uses the next." Rule 3's BCD check applies to the entry's own key (for example
`OpenType_COLRv1`). **Judgment:** amend ADR-0005 rather than write a fonts
record, because `@font-face` is CSS syntax. `<source type>` for media goes in
the HTML record and cites the same mechanism.

### What to check each December

Add a **Fonts** section to the yearly list (`browser-landings-YYYY.md`) with
these rows, each read from BCD at the new floor:

| Check | BCD keys | web-features |
|---|---|---|
| Font file formats | `css.at-rules.font-face.WOFF`, `.WOFF_2` | `font-face` (by compat key) |
| Color font technologies | `css.at-rules.font-face.OpenType_COLRv0`, `.OpenType_COLRv1`, `.OpenType_SVG`, `.OpenType_SBIX`, `.OpenType_CBDT_CBLC` | `colrv0`, `colrv1`; SVG, sbix, CBDT have no feature of their own |
| `src` syntax and selection | `css.at-rules.font-face.src.*` (`format_keyword`, `tech_keyword`, `drop_invalid_item`), `css.at-rules.supports.font-tech`, `.font-format` | `font-face`, `supports` |
| `@font-face` descriptors | every `css.at-rules.font-face.*` not above | `font-display`, `font-metric-overrides`, `font-size-adjust`, `font-feature-settings`, `font-variation-settings`, `font-width` |
| Palettes | `css.properties.font-palette.*`, `css.at-rules.font-palette-values.*` | `font-palette`, `font-palette-animation` |
| Generic and system families | `css.properties.font-family.*` | `font-family`, `font-family-system`, `font-family-ui`, `font-family-math` |
| Loading | `api.FontFace.*`, `api.FontFaceSet.*`, `api.FontFaceSetLoadEvent.*`, `html.elements.link.rel.preload.as-font`, `http.headers.Content-Security-Policy.font-src` | `font-loading`, `link-rel-preload`, `csp` |
| Local fonts and OS text size | `api.Window.queryLocalFonts`, `html.elements.meta.name.text-scale`, `css.types.env.preferred-text-scale` | `local-fonts`, `meta-text-scale` |
| Font properties | `css.properties.font*` | groups `fonts`, `font-features`, `font-synthesis` (CSS agent's list; cross-reference only) |

Selecting by web-features group alone misses features: `font-loading`,
`font-family-system`, and `local-fonts` have no group, and `font-family-math`
sits under `mathml`. Select by BCD key prefix, then evaluate each key. The two
scripts named at the top do this and could seed the scanner ADR-0004 asks for.

### Gaps with no data source

| Capability | Why it matters | Source today | Handling |
|---|---|---|---|
| Support per `tech()` keyword (does WebKit report `color-COLRv1` unsupported, does it parse `incremental`) | Recipe C depends on it | BCD has one `tech_keyword` row for all keywords | **Judgment:** a one-page fixture that logs `CSS.supports("font-tech(…)")` for each keyword, run once a year in Playwright's three engines. **Later**: only if recipe C ships |
| Incremental Font Transfer | Smaller CJK and large-family downloads | No BCD key | Re-check each year. Fails ADR-0005 rule 3 until a key exists |
| Variable-font table versions (`avar` 2) and layout tech (`features-aat`, `features-graphite`) | Affects whether a variable or complex-script font renders as designed | No BCD key; `font-variation-settings` is the only proxy | Record as unknown |
| `emoji`, `fangsong` generics, `generic()` | Generic stacks | Not in BCD `font-family` | Record as unknown |
| Which local fonts exist per OS, and what `system-ui` resolves to | Recipe B's `local()`, the shipped stacks | None; not a standards question | State the limit in the recipe |
| Font-visibility limits for fingerprinting protection | `local()` may not see user-installed fonts | None in BCD; not checked here | Record as unknown |
| What a font service serves each engine | Google Fonts sends Safari an OpenType-SVG file with no `CPAL` | Probing with UA strings (research note 1.4) | Evidence only, not a standard |

## 7. Doc changes

| File | Change | Decision |
|---|---|---|
| `docs/research/browser-landings-2026.md` | Add a Fonts section: font metric overrides (Baseline 12/14/2026), `font-family: math` (03/24/2026), `FontFace.width`; enhancement `ui-monospace`; not adopted: COLRv1, OpenType-SVG, `text-scale` | **Adopt**. The 2026 list omits font metric overrides |
| `docs/research/typography-platform-features.md` | Add a dated note with the section 3 corrections and the 159 floor | **Adopt** |
| `docs/design-system.md` | New "Fonts" section with recipes A to D | **Adopt** |
| `docs/adr/0005-features-that-safely-degrade.md` | Rule 1 gains the fallback-list mechanism; "What it admits" names the color-font recipe with its `tech()` annotation | **Adopt**, as an amendment for the maintainer to accept |
| `src/css/html.style.css:148` | Drop `-apple-system, BlinkMacSystemFont` | **Adopt**, separate PR |
| `src/css/html.style.css:36-37` | Font-smoothing properties | **Later**, ask the maintainer |
| `docs/mission.md` | The mission names three pillars: HTML, CSS, JavaScript. Fonts and media are platform resources that none of the three covers | **Later**. The maintainer writes the wording; I flag the gap only |
| `CLAUDE.md` Browser Support | One line: "html.style ships no web fonts; the font stacks are system stacks; web-font recipes are in docs/design-system.md" | **Adopt** once the recipe section exists |
