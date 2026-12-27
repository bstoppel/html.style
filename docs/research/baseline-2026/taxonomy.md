# Platform areas html.style tracks each year

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

> Proposal from the structure agent, 2026-12-26. Read-only against the repo at
> branch `typography-research` (`0347dab`). Data: web-features 3.51.0 and MDN
> browser-compat-data (BCD) 8.1.14 (timestamp 2026-12-17), read locally. The
> raw counts are in `taxonomy-inspect.txt` and `taxonomy-inspect2.txt` next to
> this file; the scripts are in `../agents-scripts/taxonomy_*.py`.
> Floor used: Chrome/Edge 159, Firefox 162, Safari 27.3 (the lead's decision).
> Sentences marked **Judgment:** are opinion. Everything else is from the data
> or the repo.

## Summary

- HTML, CSS, and JavaScript are the materials html.style is written in. They
  are not the full list of what the platform gives a page. Fonts, images,
  audio and video, SVG, accessibility, preferences, internationalization,
  delivery, security, and installability all change from year to year, and
  html.style already uses some of each.
- Each area falls into one of four scopes: **Adopt** (html.style ships code
  that uses it), **Constraint** (html.style adopts nothing from it but must
  keep working under it), **Watch** (not used, but likely to matter), and
  **Out**.
- Fonts, images, and media add one way to degrade that ADR-0005 does not
  name: **negotiation**. The page lists more than one resource and the engine
  picks one it supports. **Judgment:** name it in the HTML ADR and in
  ADR-0005 rule 1. Do not write a separate fonts or media ADR.
- Two areas have no machine data at all: audio and video codecs, and
  assistive-technology behavior. Two have partial data: system font
  availability and locale data. Each needs a short hand check every year.
- web-features groups are not enough to scope the list. 13 of the 86
  features that reached Baseline in 2026 have no group, among them
  `arianotify`, `closewatcher`, and `gpc`. The area of a feature has to fall
  back to its BCD tree.

## 1. Taxonomy of platform areas

### How each area degrades

An engine without a feature does one of six things. Four are safe for an
enhancement, two are not:

| Code | Behavior | Safe? |
|---|---|---|
| **drop** | The parser ignores the declaration, attribute, member, or header | Yes |
| **negotiate** | The engine skips a listed resource it cannot use and takes the next one (`<source type>`, `@font-face src` with `format()`/`tech()`, `image-set(type())`, a `font-family` stack) | Yes, if a usable resource is listed |
| **default** | An unknown value of a known attribute falls back to the invalid-value default (`popover="hint"` becomes `manual`, `<input type="x">` becomes `text`) | Only if the default is today's behavior |
| **guard** | Script checks for the API first and does nothing when it is absent | Yes, if the guard leaves today's behavior |
| **throw** | A call to a missing API throws `TypeError` or `ReferenceError` | No |
| **syntax** | New JavaScript syntax fails to parse, and the whole script or module does not run | No, never |

There is also the reverse case: the platform **removes** or changes something
html.style relies on. BCD records 132 entries whose `version_removed` falls
between the old floor (C131 F133 S18) and the data date, for example
`MutationEvent` (Firefox 140, Safari 26). It also records changes to UA
defaults as subfeatures. `html.elements.h1.no_ua_styles_in_article_aside_nav_section`
(C140 F140 S26.2) removed the default heading sizes inside sectioning
elements. web-features marks 59 features `discouraged`.

### The areas

"Today" cites what the repo already uses. "ADR" says whether the area needs
its own adoption rule beside ADR-0005.

| Area | Today in html.style | Scope | Degrades by | ADR |
|---|---|---|---|---|
| **HTML** elements, attributes, parser | Every atom; `src/*.html` templates; `popover`, `<dialog closedby>` | Adopt | drop (attribute), default (value), unknown element renders inline. Parser changes, such as content inside a customizable `<select>`, parse differently in older engines | HTML ADR (planned) |
| **CSS** | `src/css/html.style.css`, shadow styles | Adopt | drop; negotiate inside `image-set()` and `src` | ADR-0005 (accepted) |
| **JavaScript language**, syntax and built-ins | `src/js/html.style.js`, `src/components/*.js`, Lit | Adopt | syntax for new grammar; throw or guard for new built-ins | JS ADR (planned) |
| **Web APIs**: DOM, events, custom elements, shadow DOM, `ElementInternals`, Popover, `CloseWatcher`, Clipboard, storage | Components; `navigator.clipboard` (`hs-copy.js:84`); `localStorage` (`hs-theme-toggle.js:76`) | Adopt | guard or throw | JS ADR. **Judgment:** split the JS ADR into a syntax half (Baseline only, no exceptions) and an API half (guarded enhancement allowed) |
| **Accessibility**: ARIA attributes and roles, ARIA reflection, `ariaNotify()`, reference target, accessibility tree mapping, screen-reader behavior | Every component; `axe` tests in `tests/a11y` | Adopt (engine half); Constraint (screen-reader half) | drop (unknown role falls back to the implicit role); guard or throw (`ariaNotify`). A missing reference target breaks an accessible name, which is not safe | **Judgment:** no separate ADR, but see the gap below |
| **Fonts**: formats (WOFF2), color tables (COLRv0, COLRv1, OpenType-SVG, sbix, CBDT), `@font-face` descriptors, metric overrides, `font-variant-*`, generic families (`system-ui`, `ui-*`), `FontFace` API | Three font stacks (`html.style.css:148-150`), `ui-monospace` already shipped as an enhancement; no `@font-face` yet | Adopt | negotiate (`src` list with `tech()`, family stack); drop (`font-variant-*`). A color font without `tech()` in an engine that lacks its table may render nothing | Covered by ADR-0005 once it names negotiation |
| **Images**: formats (AVIF, WebP, JPEG XL, HEIF), `<picture>`, `srcset`/`sizes`, `sizes="auto"`, `loading`, `decoding`, `fetchpriority`, `light-dark()` images | `favicon.svg`, PNG icons in `site.webmanifest`, `og.jpg`; atoms style `img` | Adopt (templates and docs guidance) | negotiate (`<source type>`, `image-set(type())`). A bare `<img src>` in an unsupported format shows a broken image, which is not safe | HTML ADR, through negotiation |
| **Audio and video**: elements, tracks and WebVTT, media pseudo-classes, PiP, codecs and containers | Atoms style `video` (`html.style.css:42`, `:715`, `.frame > video` `:955`) | Adopt (elements, attributes, pseudo-classes); Watch (codecs) | negotiate (`<source type>`); drop (pseudo-classes inside a selector list fail the whole rule, so they need their own rule). A codec with no listed alternative fires `error` | HTML ADR for elements; codecs are content, not framework |
| **SVG** | `favicon.svg`; atoms reset `svg` (`html.style.css:44`) | Adopt | drop | HTML ADR (inline SVG goes through the HTML parser) plus ADR-0005 for presentation properties |
| **MathML** | Nothing | Watch | Content renders as plain inline text | None now |
| **Typography and internationalization**: writing modes, logical properties, `lang`/`dir`, ruby, hyphenation dictionaries, `text-autospace`, `Intl` APIs, locale data | Logical properties everywhere (CLAUDE.md); `Intl.Collator` (`hs-sortable.js:59`) | Adopt | drop (CSS); a missing hyphenation dictionary gives no hyphens; `Intl` negotiates locales but a missing constructor throws | CSS and JS ADRs |
| **User preferences and media features**: `prefers-*`, `forced-colors`, `color-gamut`, `dynamic-range`, `pointer`, `hover`, `scripting` | `forced-colors`, `prefers-contrast`, `prefers-reduced-motion`, `print` (`html.style.css:319-337`) | Adopt | An unknown media feature evaluates false, so its block does not apply | ADR-0005 |
| **Input and devices**: pointer events, `touch-action`, keyboard, `inputmode`, `enterkeyhint`, `focusgroup`, `reading-flow`, `interactivity` | Keyboard handling in components | Adopt | drop (attributes, CSS); guard or throw (APIs) | HTML and JS ADRs |
| **Navigation and transitions**: view transitions, Navigation API, bfcache, text fragments, `<link rel="expect">`, `blocking="render"` | `@view-transition` (the former view transitions record) | Adopt | drop | ADR-0005 for CSS; HTML ADR for `<link>` and attributes |
| **Delivery**: `<head>` hints (`preload`, `modulepreload`, `preconnect`), import maps, speculation rules, MIME types, CORS for modules, compression, caching headers | `dist/` as static files; the `file://` classic-script build (CLAUDE.md delivery model); `<link rel="manifest">` in `src/index.html:35` | Adopt for what goes in the starter's `<head>`; Out for headers, which the host sets | drop (unknown `rel`, unknown `<script type>`, unknown header) | HTML ADR for `<head>` markup |
| **Security and privacy**: CSP, Trusted Types, SRI, COOP/COEP, Permissions Policy, GPC, storage partitioning, user activation | `navigator.globalPrivacyControl` (`html.style.js:79`); an inline theme script in `src/index.html`; `innerHTML` at `html.style.js:107` and `:297` | Constraint | drop (unknown CSP directive). An enforced Trusted Types policy makes the `innerHTML` assignments throw | **Judgment:** "html.style works under a strict CSP and Trusted Types" is a core decision worth its own ADR, separate from adoption |
| **Installability**: web app manifest members, icons, `theme-color` | `src/site.webmanifest`, `<meta name="theme-color">` | Adopt (only the members the starter ships) | drop (unknown member) | None |
| **Printing**: `@page`, `print-color-adjust`, page selectors | `@media print` (`html.style.css:337`) | Adopt | drop | ADR-0005 |
| **Performance APIs**: LCP, CLS, INP, event timing, long animation frames | `tests/performance/web-vitals.spec.js` only | Out of the floor (test tooling runs in Playwright, not in a user's browser). Watch for metric definition changes | Not applicable | None |
| **Agent APIs**: `declarative-webmcp`, `document-modelcontext` | Nothing | Watch. Mission principle 2 names AI agents as primary users. No engine ships either (web-features `support: {}`) | Not yet known | None now |
| **Removals, deprecations, UA default changes** | Anything | Constraint | The platform takes something away | None. The yearly list records them |
| WebGL, WebGPU, WebAssembly, WebXR, WebRTC, Web Audio, sensors, gamepad, payments, credentials, file system, workers, worklets, streams, speech, window management, WebDriver, web extensions | Nothing | Out | Not applicable | None |

**Judgment:** the out-of-scope line is "html.style ships no code that uses it
and no component would". Any row can move in when a component needs it. The
move costs one line in the scope table of the method file (section 3).

### A gap in ADR-0005 rule 1

Rule 1 says an engine without the feature "renders the page as it is today".
"Renders" reads as visual. Accessibility features can leave the visual page
unchanged and still remove a role or an accessible name. Reference target is
the clear case: without it, an `aria-labelledby` into a shadow root resolves
to nothing. **Judgment:** the HTML and JS ADRs, and a later edit to ADR-0005,
should say "renders and exposes the page as it is today", so the accessibility
tree is part of the test.

## 2. Data sources per area

### What the local data holds

**web-features 3.51.0** has top-level keys `browsers`, `features`, `groups`,
and `snapshots`. It lists 1,244 features (plus 10 `moved` and 2 `split`
redirects) and 107 groups. 256 features have no group. Baseline in
web-features covers seven browsers: Chrome, Chrome Android, Edge, Firefox,
Firefox Android, Safari, and Safari iOS.

Root groups by feature count, descendants included (a feature can sit in more
than one): `css` 380, `html` 147, `javascript` 126, `webgl` 42, `scrolling`
24, `webassembly` 22, `performance` 20, `progressive-web-app` 15, `images` 13,
`canvas` 13, `security` 13, `clipping-shapes-masking` 12, `animation` 11,
`web-components` 11, `webxr` 11, `dom` 9, `workers` 9, `reporting` 9,
`clipboard` 8, `credential-management` 8, `storage` 8, `fetch` 7, `sensors` 7,
`print` 7, `svg` 7, then 29 groups with 6 or fewer, down to `webmcp` 2 and
`integrity` 2.

Subgroups relevant here: `fonts` 34 (under `css`; children `font-features`,
`font-synthesis`), `image-formats` 6 and `image-scaling` 3 (under `images`),
`media-elements` 12 (under `html`), `intl` 9 (under `javascript`),
`custom-elements` 5 and `forms` 42 (under `html`), `media-queries` 23 (under
`css`).

**Snapshots** are ECMAScript editions only: 11 snapshots, from `ecmascript-1`
to `ecmascript-2023`, tagging 45 features. They are useful for the JavaScript
syntax half and for nothing else.

The `compat_features` keys of web-features features point into these BCD
trees: `api` 566 features, `css` 467, `html` 221, `javascript` 130, `http` 86,
`svg` 33, `webassembly` 23, `manifests` 9, `mediatypes` 7, `mathml` 4,
`webdriver` 4.

**BCD 8.1.14** top-level trees, with compat entries counted:

| Tree | Entries | Subtrees |
|---|---|---|
| `api` | 10,626 | 1,147 interfaces |
| `css` | 4,476 | `at-rules`, `properties`, `selectors`, `types` |
| `webextensions` | 2,115 | Out of scope |
| `javascript` | 1,413 | `builtins`, `classes`, `functions`, `grammar`, `operators`, `regular_expressions`, `statements` |
| `html` | 849 | `elements`, `global_attributes` |
| `webdriver` | 551 | `bidi`, `classic` (test tooling only) |
| `svg` | 486 | `elements`, `global_attributes` |
| `http` | 426 | `data-url`, `headers`, `methods`, `mixed-content`, `status` |
| `webassembly` | 342 | Out of scope |
| `mathml` | 138 | `attribute_values`, `elements`, `global_attributes` |
| `manifests` | 38 | `webapp` (25 members) |
| `mediatypes` | 17 | `image` only: avif, bmp, gif, heif, ico, jpeg, jxl, png, svg, tiff, webp |

### Map from area to data

| Area | web-features | BCD | Machine data? |
|---|---|---|---|
| HTML | `html` and children (`html-elements`, `forms`, `custom-elements`, `landmark-elements`) | `html.*` | Yes |
| CSS | `css` and children | `css.*` | Yes |
| JavaScript language | `javascript` and children; `ecmascript-*` snapshots | `javascript.*` | Yes |
| Web APIs | `dom`, `web-components`, `clipboard`, `storage`, `selection`, `fetch`, plus many ungrouped features | `api.*` | Yes |
| Accessibility, engine half | Ungrouped: `aria-attribute-reflection`, `arianotify`; `referencetarget` (in `web-components`); `reading-order` | `api.Element.aria*`, `api.ElementInternals.*`, `html.global_attributes.*` | Yes |
| Accessibility, screen-reader half | None | None | **No** |
| Fonts | `fonts` (34 features, including `colrv0`, `colrv1`, `font-metric-overrides`, `font-family-ui`) | `css.at-rules.font-face.*` (includes `WOFF_2`, `OpenType_COLRv1`, `OpenType_SVG`, `OpenType_SBIX`, `OpenType_CBDT_CBLC`, `src.tech_keyword`), `css.properties.font-*`, `api.FontFace*` | Yes for formats and color tables. **No** for which fonts each OS installs behind a generic family |
| Images | `images` (`image-formats`, `image-scaling`) | `mediatypes.image.*`, `html.elements.img.*`, `html.elements.picture`, `html.elements.source.*` | Yes |
| Audio and video | `media-elements`, `webvtt` (ungrouped) | `html.elements.video.*`, `html.elements.audio.*`, `html.elements.track.*`, `api.HTMLMediaElement.*`, `api.MediaCapabilities` | Elements yes. **No** codecs or containers: BCD `mediatypes` holds images only |
| SVG | `svg` | `svg.*` | Yes |
| MathML | `mathml` | `mathml.*` | Yes |
| Typography and i18n | `text`, `text-wrap`, `white-space`, `ruby`, `intl` | `css.properties.hyphens.language_*` (63 language entries), `javascript.builtins.Intl.*` | Yes for features and hyphenation dictionaries. **No** for locale data content (CLDR/ICU version per engine) |
| User preferences | `media-queries` | `css.at-rules.media.*` | Yes |
| Input and devices | `reading-order`, parts of `html` and `css` | `api.PointerEvent.*`, `css.properties.touch-action`, `html.global_attributes.inputmode` | Yes |
| Navigation and transitions | `view-transitions`, `navigation`, `text-fragments`, `scrolling` | `css.at-rules.view-transition`, `api.Navigation*` | Yes |
| Delivery | `resource-hints`, `http`, `integrity`, ungrouped (`import-maps`, `speculation-rules`, `zstd`, `brotli`) | `http.*`, `html.elements.link.rel.*`, `html.elements.script.type.*` | Yes |
| Security and privacy | `security`, `permissions-policy`, ungrouped `gpc` | `http.headers.Content-Security-Policy.*`, `api.TrustedTypePolicy*` | Features yes. **No** for storage-partitioning and storage-lifetime rules |
| Installability | `progressive-web-app` (15 features, none Baseline) | `manifests.webapp.*` | Yes |
| Printing | `print` | `css.at-rules.page.*` | Yes |
| Removals and UA changes | `discouraged` field (59 features) | `version_removed`, `deprecated`, UA-default subfeatures | Yes |

### Hand checks for areas with no machine data

Each takes under an hour a year. Record the result as a row in the year's
list with source `manual`.

| Area | What to check | How |
|---|---|---|
| Audio and video codecs | Which of AV1, VP9, H.264, HEVC, Opus, AAC, and the MP4 and WebM containers each engine decodes at the floor | Run one fixture page in each browser at the floor that calls `MediaCapabilities.decodingInfo()` and `canPlayType()` for each codec string, and record the results. Playwright's Chromium build lacks proprietary codecs and its WebKit is not Safari, so the run needs real browsers. Cross-check with the release notes of each engine. Codec support also depends on the OS and hardware, so record the OS too |
| Screen-reader behavior | Whether the components' roles, names, and announcements work with VoiceOver, NVDA, and JAWS | Read the ARIA-AT results (aria-at.w3.org) for the patterns the components use, and note the axe-core version in `tests/a11y`. Smoke-test new components by hand with VoiceOver and NVDA |
| System fonts behind generic families | What `system-ui`, `ui-serif`, `ui-monospace`, `emoji`, and `math` resolve to on macOS, iOS, Windows, Android, and Linux | A fixture page that renders each family with a known test string and reports the computed `font-family` through `document.fonts` and a width check. Matters because the font stacks at `html.style.css:148-150` depend on it |
| Locale data | Whether `Intl.Collator` with `numeric: true` sorts the `hs-sortable` fixtures the same in each engine | The existing component tests, run in all three Playwright engines |
| Storage rules | Whether a `localStorage` theme choice survives Safari's limits on script-written storage | The release notes of each engine, plus one manual check |
| Color fonts in practice | Whether a COLRv1 and an OpenType-SVG font, served with `tech()`, render in each engine | A fixture page with Nabla (or a similar font) in both formats. BCD has the support data; the fixture confirms the `tech()` negotiation |

## 3. The yearly feature list

### What it must do

Mission check 2 asks whether the release adopts the standards every engine
shipped that year, plus the ones that safely degrade, and whether the list
records each adopt-or-skip choice with a reason. ADR-0005 rule 4 asks the
list to mark enhancements separately. To check both by machine, the list
needs a stable ID for every row, and a defined set of features that must
have a row.

### Proposal

**Judgment:** one Markdown file per year, plus one method file. No JSON yet.

```
docs/standards/
  README.md      # method, scope table, data versions, hand-check list, schema
  2026.md        # the 2026 list
  2027.md        # started January 1, 2027
```

**Why Markdown and not JSON.** Agents and people read Markdown with no tool,
it renders on GitHub, and a table with fixed columns is easy to parse.
A JSON file plus a generator plus a rendered view is three things to keep in
step. That fails principle 7 until the scanner from ADR-0004 exists. When the
scanner arrives, it reads the table, adds missing rows as `Candidate`, and
fails CI if a row is missing. If the table becomes hard to parse, move to
JSON then. That change is cheap to make later.

**Columns:**

| Column | Content |
|---|---|
| ID | The web-features ID (`anchor-positioning`). Without one, the BCD key (`css.at-rules.font-face.OpenType_COLRv1`). For a hand check, `manual:<area>:<slug>` (`manual:media:codecs`) |
| Feature | Readable name |
| Area | One value from the scope table in `README.md` |
| Baseline | Date the feature became Baseline, or `no` |
| Engines | First versions, such as `C157 F162 S27.3`, or the engines that ship it, such as `C139 S27.3` |
| Status | One of the values below |
| Reason | One sentence. Required for every status except `Already used` |
| Where | `file:line`, an issue, or an ADR |

**Status values:**

- `Adopted`: Baseline at the floor, used from this release.
- `Enhancement`: not Baseline at the floor, used under ADR-0005 or its HTML
  and JS siblings. This satisfies rule 4.
- `Already used`: in use before the year started.
- `Fallback deleted`: Baseline at the floor, and the release deleted a stand-in
  (the three in the 2026 first table).
- `Skipped`: no use for it. Example: container style queries, the former container style queries record.
- `Later`: wanted but not done this year, with an issue.
- `Removed`: the platform removed or changed something html.style used.

**Sections of each year's file:** method line (data versions, floor, read
date); Baseline at the floor; enhancements; skipped and later; removals and
UA changes; hand checks; enhancements carried from the previous year,
promoted when they reach Baseline (the step ADR-0005 adds to ADR-0004).

**Completeness rule** (`README.md`): every web-features feature whose
`baseline_low_date` falls in the year and whose area is in scope gets a row.
The area comes from the feature's root group. A feature with no group takes
the area of its first `compat_features` BCD tree. The 2026 numbers with this
rule: 86 features reached Baseline in 2026. 62 are in scope by group, 11 are
out of scope (`webassembly`, `webgl`, `workers`, `streams`, `reporting`), and
13 have no group: `arianotify`, `autocorrect`, `closewatcher`,
`devicepixelratio`, `explicit-resource-management`, `gpc`, `highlight`,
`highlightsfrompoint`, `import-maps-multiple`, `light-dark-image`,
`link-rel-expect`, `webtransport`, `zstd`. The tree fallback puts all but
`webtransport` in scope. That gives about 74 rows for 2026. The non-Baseline
features need rows only when html.style adopts or plans one.

### What happens to `browser-landings-2026.md`

**Judgment:** move it to `docs/standards/2026.md` and reshape it to the
schema. Do not keep two lists. Its method section moves to
`docs/standards/README.md`. It is already the list in all but name: mission
check 2 calls it "the list for 2026", and ADR-0004 and ADR-0005 cite it as
data. It is not research that a later note replaces.

The move breaks links in five files: `CLAUDE.md`, `docs/mission.md`,
`docs/adr/0004-browser-floor-and-yearly-release.md`,
`docs/adr/0005-features-that-safely-degrade.md`, and
`website/platform-2026.html`. The mission link is the maintainer's to change.
The other option is to leave the research file in place and add one line at
its top that points to `docs/standards/2026.md` as the current list. That
keeps the ADR evidence links stable, which matters if ADRs are treated as
frozen.

`website/platform-2026.html` stays as the public, readable page. **Judgment:**
it should link to `docs/standards/2026.md` as its source and not repeat rows
that can drift.

## 4. Mission fit

Tracking fonts and media does not conflict with what the mission means. It
does stretch three sentences, which read as if HTML, CSS, and JavaScript are
the whole platform. None of this edits the mission; the options are for the
maintainer.

**Sentence 1.** "Semantic HTML, well-structured CSS, and minimal JavaScript are
the three pillars of html.style." (`docs/mission.md:11-12`)

The pillars name what html.style is written in. Fonts and media are not a
fourth material. A font arrives through CSS `@font-face`, and an image arrives
through HTML `<picture>`. No conflict. **Judgment:** leave it.

**Sentence 2.** "The web platform gains new features every year, and
html.style moves with it. It adopts each standard as soon as it can safely do
so: when every browser engine ships it, or earlier if it safely degrades."
(Vision)

"The web platform" and "each standard" are not defined. Next to the three
pillars, a reader can take them to mean HTML, CSS, and JavaScript only. Also,
"every browser engine ships it" is not well defined for codecs and system
fonts: support there depends on the OS and hardware, not only on the engine
version. Options:

- (a) Leave the vision as it is, and define the areas in
  `docs/standards/README.md`.
- (b) Add one sentence to the vision that names the scope. For example: "The
  platform is everything a browser gives a page: markup, styles, and script,
  and also fonts, media, accessibility, and the rules for delivery and
  security."
- (c) Add a principle 8 for platform scope. **Judgment:** too heavy.
  Principle 6 already carries the adoption rule.

**Judgment:** (b) is the clearest. Otherwise an agent that reads only the
mission will not look past HTML, CSS, and JavaScript. The words are the
maintainer's to choose.

**Sentence 3.** "Baseline means that all three browser engines ship the
feature: Blink, Gecko, and WebKit." (Principle 6)

This works for fonts and images, which have Baseline status in web-features
(`colrv1` is not Baseline; `avif` has been Baseline since 2024-01-25). It
does not work for codecs, which have no Baseline status. Options: (a) say
nothing, and treat codecs as content the consumer chooses, outside the floor
(the taxonomy above does this); (b) add a clause that areas with no Baseline
data are checked by hand each year. **Judgment:** (a). Codecs are a content
choice, and html.style ships no media.

**Other text that is stale or narrow, outside the mission:**

- `CLAUDE.md` "Browser Support (2026 Baseline)" still states Chrome 131,
  Firefox 133, Safari 18, and lists only CSS features. It needs the new floor
  and the areas.
- `CLAUDE.md` "Core Philosophy" says "Modern web standards first (no
  polyfills)". It fits the expanded scope as written.
- The ADR-0004 amendment gives the floor as Chrome 157. The lead's decision
  is Chrome 159. The replacement ADR the lead is writing should settle it.
