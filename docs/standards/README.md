# Platform feature lists

Mission check 2 asks two questions each year. Does the release adopt the
standards that every floor browser shipped that year, plus the features that
safely degrade? Does a record give the reason for each one it adopts or skips?
This folder is that record. It holds one list per year and this method file.
Adopt and skip choices live in the list, not in decision records. Each choice
expires when the floor catches up ([ADR-0011](../adr/0011-graceful-degradation-enhancements.md)
rule 4).

| File | Content |
|---|---|
| `README.md` | Method: scope, data sources, hand checks, schema, completeness rule |
| [`2026.md`](2026.md) | The 2026 list |

## The floor and Baseline

- **Floor:** the last stable release of each browser in the calendar year
  ([ADR-0012](../adr/0012-floor-is-last-release-of-year.md)). Read it from
  `browsers.*.releases` in MDN browser-compat-data (BCD).
- **Baseline at the floor:** every floor browser ships the feature enabled at
  or below the floor. The floor browsers are Chrome, Edge, Firefox, and Safari,
  desktop and mobile. "Ships" means no prefix, no flag, and no partial
  implementation.
- **Browser, not engine.** Edge counts on its own. Edge disables JPEG XL, which
  Blink ships, so JPEG XL is not Baseline. web-features already counts this
  way: its Baseline covers seven browser keys, Edge included.
- **Mobile-only features.** Some features have no use on desktop, such as
  `<meta name="theme-color">` and `interactive-widget`. Check only Chrome
  Android, Firefox Android, and Safari iOS for them.

## Scope

html.style tracks 15 platform areas. The area names are the maintainer's.

| Area | What html.style uses today | How a missing feature degrades | Data source |
|---|---|---|---|
| HTML with accessibility | Every atom; `src/*.html`; `popover`; `<dialog closedby>`; ARIA in every component; `axe` tests in `tests/a11y` | An unknown attribute is ignored. An unknown value takes the spec's invalid-value default, which is safe only if it is today's state. A missing reference target loses an accessible name, which is not safe | web-features `html`; BCD `html.*`, `api.Element.aria*`, `api.ElementInternals.*`; hand check: screen readers |
| CSS | `src/css/html.style.css`; shadow styles in `src/components/` | The engine drops what it does not parse. Positive `@supports` and cascade fallbacks also qualify (ADR-0011) | web-features `css`; BCD `css.*` |
| JavaScript and Web APIs | `src/js/html.style.js`; `src/components/*.js`; Lit; `navigator.clipboard` (`hs-copy.js:84`); `localStorage` (`hs-theme-toggle.js:76`) | New syntax fails to parse and stops the whole script: never safe. A missing method throws unless a guard with no `else` skips it. A missing property reads `undefined`; an unknown dictionary member is ignored | web-features `javascript`, `dom`, `web-components`, `custom-elements`, `storage`, `clipboard`, `fetch`, `selection`; BCD `javascript.*`, `api.*` |
| Typography and internationalization | Logical properties; `text-wrap` (`html.style.css:376`, `:403`); `Intl.Collator` (`hs-sortable.js:59`) | CSS drops. A missing hyphenation dictionary gives no hyphens. A missing `Intl` constructor throws | web-features `text`, `text-wrap`, `white-space`, `ruby`, `intl`; BCD `css.properties.hyphens.*`, `javascript.builtins.Intl.*`; hand check: locale data |
| Fonts | Three system stacks (`html.style.css:148-150`); `ui-monospace`; no `@font-face` | Negotiation: the engine skips a `src` item whose `format()` or `tech()` it lacks, then walks the `font-family` stack. A color font with no `tech()` draws monochrome outlines, which is not safe | web-features `fonts` and children, plus `font-loading`, `font-family-system`, `local-fonts` (no group); BCD `css.at-rules.font-face.*`, `css.properties.font*`, `api.FontFace*`; hand checks: system fonts, `tech()` keywords |
| Images | `favicon.svg`; reset for `img` (`html.style.css:40-47`); `.frame` (`:953-954`) | Negotiation: `<source type>`, `image-set(type())`. A bare `<img src>` in an unsupported format is a broken image, which is not safe | web-features `images` and children, `srcset`, `loading-lazy`, `sizes-auto`, `fetch-priority`; BCD `mediatypes.image.*`, `html.elements.{img,picture,source}.*` |
| Audio and video | Reset for `video` (`html.style.css:42`, `:713-717`, `:954`) | Negotiation: `<source type>`. A new pseudo-class in a selector list drops the whole rule. Codecs are content the consumer supplies, not framework code | web-features `media-elements`, `webvtt`, `text-tracks`; BCD `html.elements.{video,audio,track}.*`, `api.HTMLMediaElement.*`, `css.selectors.cue`; hand check: codecs |
| SVG | `favicon.svg`; reset for `svg` (`html.style.css:44`) | Drop | web-features `svg`; BCD `svg.*` |
| User preferences and media features | `forced-colors`, `prefers-contrast`, `prefers-reduced-motion`, `print` (`html.style.css:319-336`); `prefers-color-scheme` in `favicon.svg` and `theme-color` | An unknown media feature evaluates false, so its block does not apply | web-features `media-queries`; BCD `css.at-rules.media.*` |
| Input and devices | Keyboard handling and roving focus in `hs-tabs`, `hs-menu`, `hs-combobox` | Drop for attributes and CSS; guard for APIs | web-features `reading-order`; BCD `api.PointerEvent.*`, `api.CloseWatcher`, `html.global_attributes.{inputmode,enterkeyhint,autocorrect,focusgroup}`, `css.properties.touch-action` |
| Navigation and transitions | `@view-transition` (`html.style.css:837`, [ADR-0008](../adr/0008-view-transitions.md)) | Drop. An unknown `<script type>` is a data block: not run, no error | web-features `view-transitions`, `navigation`, `text-fragments`, `speculation-rules`; BCD `css.at-rules.view-transition`, `api.Navigation*`, `html.elements.link.rel.expect` |
| Printing | `@media print` (`html.style.css:336`) | Drop | web-features `print`; BCD `css.at-rules.page.*` |
| Delivery | `dist/` as static files; the classic `file://` component bundle; the starter's `<head>` | Drop: an unknown `rel`, `<script type>`, or header is ignored. Host-only headers get a row with the reason "host decides" | web-features `resource-hints`, `http`, `js-modules`, `import-maps`; BCD `http.*`, `html.elements.link.rel.*`, `html.elements.script.type.*`; hand check: `file://` |
| Security and privacy | Constraint, not adoption: html.style must work under a strict CSP and Trusted Types (security ADR, being written). Today: inline theme script (`src/index.html:37-49`), `innerHTML` (`html.style.js:107`, `:297`) | An unknown CSP directive is ignored. An enforced Trusted Types policy makes `innerHTML` throw. A security feature never degrades safely, because its fallback is the hole it closes | web-features `security`, `permissions-policy`, `integrity`, `gpc`, `trusted-types`, `csp`; BCD `http.headers.Content-Security-Policy.*`, `api.TrustedType*`; hand checks: storage rules, strict CSP |
| Installability | `src/site.webmanifest`; `<link rel="manifest">`, `<meta name="theme-color">`, icons (`src/index.html:8-9`, `:32-35`) | An unknown manifest member or `<meta name>` is ignored. Check mobile browsers only where desktop has no use | web-features `progressive-web-app`, `manifest`, `meta-theme-color`; BCD `manifests.webapp.*`, `html.elements.link.rel.{icon,manifest}`, `html.elements.meta.name.theme-color` |

### Not tracked

html.style ships no code that uses these, and no component would. An area
moves in when a component needs it. The move costs one row in the table above.

| Area | Reason |
|---|---|
| MathML | html.style does not style it. Content renders as plain inline text |
| Performance APIs | Only the test suite uses them (`tests/performance`), in Playwright, not in a user's browser |
| Agent APIs (`webmcp`) | No engine ships them. **Judgment:** watch, because mission principle 2 names agents as users |
| Canvas 2D API | The reset styles the `<canvas>` box only |
| WebGL, WebGPU, WebAssembly, WebXR, WebRTC, WebTransport, Web Audio | No use in a CSS framework |
| Workers, worklets, streams, reporting, messaging | No use in a CSS framework |
| Sensors, gamepad, geolocation, payments, credentials, file system, speech, window management, compute pressure, cookies, XML, WebDriver, web extensions | No use in a CSS framework |

### Area of a feature

1. Take the feature's web-features groups. If any group maps to a tracked
   area, the feature is in scope. Use the most specific mapped group.
2. If the feature has no group, use its first `compat_features` BCD tree:
   `html` to HTML with accessibility, `css` to CSS, `javascript` and `api` to
   JavaScript and Web APIs, `http` to Delivery, `svg` to SVG, `mediatypes` to
   Images, `manifests` to Installability. `webassembly` is not tracked.
3. The editor may pick a closer area by subject, for example
   `arianotify` (tree `api`) to HTML with accessibility. The area name says
   what the feature is for; nothing else depends on it.

| web-features group | Area |
|---|---|
| `html`, `html-elements`, `landmark-elements`, `forms` | HTML with accessibility |
| `css` and its children not named below; `animation`, `scrolling`, `clipping-shapes-masking` | CSS |
| `javascript` and its children except `intl`; `dom`, `web-components`, `custom-elements`, `storage`, `clipboard`, `fetch`, `selection` | JavaScript and Web APIs |
| `text`, `text-wrap`, `white-space`, `ruby`, `intl` | Typography and internationalization |
| `fonts`, `font-features`, `font-synthesis` | Fonts |
| `images`, `image-formats`, `image-scaling` | Images |
| `media-elements` | Audio and video |
| `svg` | SVG |
| `media-queries` | User preferences and media features |
| `reading-order` | Input and devices |
| `view-transitions`, `navigation`, `text-fragments` | Navigation and transitions |
| `print` | Printing |
| `resource-hints`, `http` | Delivery |
| `security`, `permissions-policy`, `integrity` | Security and privacy |
| `progressive-web-app` | Installability |

Read BCD keys, not only web-features status, for fonts and images.
web-features puts OpenType-SVG inside the Baseline `svg` feature, and sbix and
CBDT inside the Baseline `font-face` feature. None of the three is Baseline.
BCD `mediatypes` covers image formats; web-features does not cover JPEG or GIF.

## Hand checks

Some areas have no machine data. Each check takes under an hour. Record the
result in the year's list with ID `manual:<area>:<slug>`.

| ID | What to check | How |
|---|---|---|
| `manual:audio-video:codecs` | Which of AV1, VP9, H.264, HEVC, Opus, AAC, MP4, and WebM each floor browser decodes | One fixture page that calls `MediaCapabilities.decodingInfo()` and `canPlayType()` per codec string, run in real floor browsers. Record the OS: support also depends on OS and hardware. Playwright's Chromium lacks proprietary codecs, and its WebKit is not Safari |
| `manual:html:screen-readers` | Whether component roles, names, and announcements work in VoiceOver, NVDA, and JAWS | Read the ARIA-AT results for the patterns the components use. Note the axe-core version in `tests/a11y`. Smoke-test new components by hand |
| `manual:fonts:system-families` | What `system-ui`, `ui-serif`, `ui-monospace`, `emoji`, and `math` resolve to on macOS, iOS, Windows, Android, and Linux | A fixture page renders each family with a test string and reports the face through `document.fonts` and a width check |
| `manual:fonts:tech-keywords` | Whether each engine parses each `tech()` keyword, and whether a COLRv1 plus OpenType-SVG `src` list picks the right file | Log `CSS.supports("font-tech(...)")` per keyword. Render Nabla (or a similar font) in both formats. WebKit has no `drop_invalid_item`: one unparsed `src` item drops the whole descriptor |
| `manual:typography:locale-data` | Whether `Intl.Collator` with `numeric: true` sorts the `hs-sortable` fixtures the same in each engine | Run the component tests in all three Playwright engines |
| `manual:security:storage-rules` | Whether the `localStorage` theme choice survives Safari's limits on script-written storage | Engine release notes, plus one manual check |
| `manual:security:strict-csp` | Whether components and `html.style.js` run under `require-trusted-types-for 'script'; script-src 'self'` | A test fixture with that policy in `<meta http-equiv>` |
| `manual:delivery:file-protocol` | Whether the starter and `example-vanilla.html` work when opened from disk | The Playwright `file://` test (`tests/components/framework-interop.spec.js:149`), extended to the starter |
| `manual:installability:icons` | Which icon formats each floor browser uses (SVG, PNG, ICO) | BCD has no row for this. Open the starter on each device and note the icon shown |
| `manual:all:floor-browsers` | Whether the release works in the floor versions, not only in the newer test browsers | Run the suite once in each floor browser. Playwright ships newer builds |

## Schema

One Markdown table per section. Every feature row has these columns:

| Column | Content |
|---|---|
| ID | The web-features ID (`anchor-positioning`). Without one, the BCD key (`css.at-rules.font-face.OpenType_COLRv1`). For a hand check, `manual:<area>:<slug>` |
| Feature | Readable name |
| Area | One area from the scope table |
| Baseline | Date the feature became Baseline (`YYYY-MM-DD`), or `no` |
| Engines | First versions with plain support: `C157 F162 S27.3`. `E<v>` is added when Edge differs from Chrome. A missing letter means that browser does not ship it. `*` marks a partial implementation |
| Status | One value from the list below |
| Reason | One sentence. Required for every status except `Already used` |
| Where | `file:line`, an issue, an ADR, or a research report |

Statuses:

| Status | Meaning |
|---|---|
| `Adopted` | Baseline at the floor, used from this release |
| `Enhancement` | Not Baseline at the floor. Used because it safely degrades: ADR-0011 for CSS, the HTML and JavaScript records for those |
| `Already used` | Used in the previous pinned release, and still Baseline. No reason needed |
| `Fallback deleted` | Baseline at the floor, and this release deleted a stand-in that waited for it |
| `Skipped` | No use for it, or it fails a rule. The reason says which |
| `Later` | Wanted, but not done this year. Cite an issue where one exists |
| `Removed` | The platform removed or changed something. The reason says what it means for html.style |

Mark opinions in a reason with **Judgment:**.

### Safely degrades

A feature is an `Enhancement` only if an engine without it renders and
exposes the page as it is today, and no code stands in for it. The mechanisms
that qualify:

- **Drop:** the engine ignores a declaration, at-rule, attribute, or header.
- **Guard:** a positive `@supports`, or a script check with no `else` branch.
- **Cascade fallback:** an earlier declaration wins where the later one does
  not parse.
- **Negotiation:** the engine skips a listed resource it cannot use and takes
  the next (`src` with `tech()`, a `font-family` stack, `<source type>`,
  `image-set(type())`).
- **Default:** an unknown value of a known HTML attribute takes the spec's
  invalid-value default. This qualifies only when that default is today's
  state. `hidden="until-found"` falls back to `hidden`, which qualifies.
  `popover="hint"` falls back to `manual`, which loses light dismiss and does
  not.

New JavaScript syntax never qualifies. A prefixed alias never qualifies, even
next to the standard property.

## Completeness rule

1. Every web-features feature whose `baseline_low_date` falls in the year,
   and whose area is tracked, has exactly one row. It sits in "Baseline at the
   floor" or "Fallback deleted".
2. Every enhancement in `src/` has an `Enhancement` row.
3. Every hand check has a row, with a result or "not done".
4. A feature that is not Baseline, or that became Baseline in an earlier
   year, needs a row only when html.style adopts, plans, or declines it in
   that year.

The rule gives stable IDs, so a script can check it. When the scanner from
[ADR-0004](../adr/0004-yearly-standards-snapshot.md) exists, it reads these
tables and fails if a required ID is missing.

## Start next year's file

On January 1, create `<year>.md` with the sections of the previous file.

1. Copy every row from the previous file's "Carried to" section.
2. During the year, add a row when html.style adopts, plans, or declines a
   feature.
3. When the final PRs of the year are prepared, read the floor from BCD:
   the last stable release of each browser in the year (ADR-0012).
4. Run the completeness query below for the year. Give each new ID a row and
   a status.
5. Promote each `Enhancement` that is now Baseline at the floor. It becomes
   `Adopted` in "Baseline at the floor", and its guard is deleted (ADR-0011
   rule 2).
6. Recheck each `Later` row. Carry it, adopt it, or skip it.
7. List removals: BCD entries whose `version_removed` falls between the old
   and the new floor, in any floor browser that has no current support entry.
   Keep the ones in tracked areas. Add web-features features marked
   `discouraged` that `src/` uses.
8. Run the hand checks.
9. Update the data line at the top of the file and the table below.

### Completeness query

Download the package into an empty directory, then filter `data.json`:

```bash
npm pack web-features && tar -xzf web-features-*.tgz
node -e '
const d = require("./package/data.json");
const year = "2026";
for (const [id, f] of Object.entries(d.features))
  if ((f.status?.baseline_low_date ?? "").startsWith(year))
    console.log(f.status.baseline_low_date, id, [].concat(f.group ?? []).join(","));'
```

Map each group to an area with the table above, and drop the features in
areas that are not tracked.

## Data versions

| List | BCD | web-features | Read |
|---|---|---|---|
| [2026](2026.md) | 8.1.14 (2026-12-17) | 3.51.0 | 2026-12-26 |
