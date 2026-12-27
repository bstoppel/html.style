# 2026 baseline proposals: CSS

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

Scope: CSS properties, values, selectors, at-rules, units, color, layout,
animation, and CSS typography properties. Font formats and media are covered
by other agents.

Data: MDN browser-compat-data 8.1.14 (2026-12-17) and web-features 3.51.0.
Engine support means unprefixed, unflagged, and not partial, unless a row
says otherwise. Repo state: branch `typography-research` at `76c1955` (ADR-0004
committed). Scripts are in
`/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/` (`bcd.py`,
`wf.py`, `audit.py`).

Floor: Chrome/Edge 159, Firefox 162, Safari 27.3, with the same numbers on
Android and iOS. "Old floor" means C157/F162/S27.3. "Older floor" means
C131/F133/S18.

## 1. Newly Baseline at C159/F162/S27.3 vs C157

In CSS, the move from 157 to 159 unlocks one feature group, and nothing
else. I checked every `css.*` key in BCD, so this includes keys that
web-features does not map.

| Feature | BCD keys | Versions | Fit for html.style | Proposal |
|---|---|---|---|---|
| Media state pseudo-classes (web-features `media-pseudos`, Baseline 2026-11-19) | `css.selectors.playing`, `paused`, `seeking`, `buffering`, `stalled`, `muted`, `volume-locked` | C158 F150 S15.4 | html.style styles no custom media controls. `<video>` gets only a radius (`src/css/html.style.css:713-717`) | **Skip.** Nothing in the repo needs to style playback state. The media agent may want it for a controls recipe |

Outside CSS, so for the JS agent: **Global Privacy Control** (`gpc`,
`api.Navigator.globalPrivacyControl`) is Baseline at exactly C159
(2026-12-14). `src/js/html.style.js` already reads it, and
`docs/research/browser-landings-2026.md` lists it as "Used". At the old C157
floor it was not Baseline. The C159 floor makes that usage correct after the
fact.

## 2. Already Baseline but unused, worth adopting

Only items with a concrete place in the repo are listed. Most of them became
Baseline after the older C131/F133/S18 floor.

| Feature | BCD key | Versions | Where it applies | Proposal |
|---|---|---|---|---|
| `overflow-inline` / `overflow-block` | `css.properties.overflow-inline`, `overflow-block` | C135 F69 S26 (not at the older floor) | `src/css/html.style.css:459` (`pre { overflow-x }`), `src/components/hs-tabs.js:90` (`overflow-x`), `src/components/hs-combobox.js:167` (`overflow-y`) | **Adopt.** CLAUDE.md says to use logical properties. These three were physical only because the logical forms were above the older floor. Same pass: `width: 100%` at `:687`, `border-bottom` at `:696`, `width`/`height: auto` at `:1526-1527`, and `90vw` to `90vi` at `:786` and `:1398` (all Baseline for years) |
| `:dir()` | `css.selectors.dir` | C120 F49 S16.4 | `src/components/hs-toggle.js:127`: `:host([checked]) .thumb { translate: calc(...) 0 }` moves the thumb in the physical +x direction | **Adopt, as a bug fix.** In a right-to-left context the flex track starts the thumb on the right, so a positive x-translate moves it off the track. Add `:host([checked]:dir(rtl)) .thumb` with the negated offset. **Judgment:** found by reading the code, not run in a browser. No RTL test covers `hs-toggle` (the only RTL test is `tests/components/position.spec.js:166`) |
| `overscroll-behavior-block: contain` | `css.properties.overscroll-behavior-block.contain` | C77 F73 S16 (the value). The parent key is partial in Safari: "no effect on scroll containers that have no scrollable overflow", which does not matter here | `src/components/hs-combobox.js:167`, the 16rem listbox | **Adopt.** **Judgment:** when the user scrolls past the end of the listbox, the page scrolls and the input moves away while the list is open. One declaration fixes it. web-features marks the feature as not Baseline because of the Safari partial note. The `contain` value itself is supported in all three engines |
| `::details-content` | `css.selectors.details-content` | C131 F143 S18.4 (not at the older floor in Firefox) | `src/css/html.style.css:748-773`: `details` pads itself, and `summary` uses `margin: calc(-1 * var(--space-component))` and `padding-block-end: 0` to undo that padding | **Later.** The pseudo-element gives the content its own box, so the negative-margin workaround can go. The current code works. Refactor it the next time the details styling is opened, with visual snapshots |
| `text-box` (`trim-both cap alphabetic`) | `css.properties.text-box` | C133 F154 S18.2 | Buttons (`:527-547`), badges (`:1027-1039`), the `hs-menu` trigger, and the `hs-tabs` buttons | **Later.** Optical centering is a real improvement, but the property changes the geometry of every control and every visual snapshot. Spike it with a semantic token, as `docs/research/typography-platform-features.md` section 5 suggests (`--text-box-*`) |
| `@supports at-rule(...)` | `css.at-rules.supports.at-rule` | C148 F157 S27.3 | None today | **Note, no change.** This is the guard that ADR-0005 rule 1 needs for an at-rule enhancement, such as `@supports at-rule(@function)`. Worth a line in ADR-0005 or CLAUDE.md "Browser Fallbacks" |
| `font-weight: <number>` | `css.properties.font-weight` | Baseline for years | 11 `font-variation-settings: "wght"` declarations in `html.style.css` (`:372`, `:429`, `:513`, `:544`, ...) and `hs-menu.js:157`. `:1331` and `hs-combobox.js:140` already use `font-weight` | **Adopt.** Already filed as #127. Listed here only because the stylesheet currently mixes the two forms |

Considered and skipped:

| Feature | Versions | Reason to skip |
|---|---|---|
| `:open` (`css.selectors.open`) | C133 F136 S26.5 | `details[open]` at `:771` matches the same elements, and an agent reads the attribute directly. No gain |
| `scrollbar-gutter`, `scrollbar-color`, `scrollbar-width` | C121 F64 S26.2 (color) | No layout-shift or theming problem in the repo. `color-scheme` already gives scrollbars dark mode |
| `font-size-adjust` | C127 F118 S17 (`from-font`) | Useful only with a web-font fallback chain. The stylesheet uses system fonts only. Revisit together with the fonts agent's `@font-face` recipe |
| `font-variant-numeric: tabular-nums` | Baseline for years | **Judgment:** this would help `hs-sortable` numeric columns, but no one has asked for it. Later, as an `--hs-*` setting, if tables get a numeric variant |
| `position-visibility: anchors-visible` | Partial in all engines; `anchor-visible` is at C157 F162 S27 | Per the spec it is the initial value, so engines that implement it already apply it to `hs-menu` and `hs-tooltip` |
| `sibling-index()`, scroll-driven animations, `light-dark()` for images | Baseline 2026 | No current need. Scroll-driven animations stay in spike #89 |

## 3. Safely degrades: candidates (not Baseline at the floor)

ADR-0005 rule 4 requires the year's list to record every enhancement. Part A
lists the ones **already shipped** in `src/`. Four of them are not recorded
anywhere today.

### 3A. Already shipped, must be listed

| Feature | BCD key | Engines at the floor | Where | Failure in an engine without it | Proposal |
|---|---|---|---|---|---|
| `text-wrap: pretty` | `css.properties.text-wrap.pretty` | Blink, WebKit (no Firefox) | `html.style.css:403` | Normal line breaking | **Keep, list.** Already named in ADR-0005 |
| `ui-monospace` | `css.properties.font-family.ui-monospace` | WebKit only | `html.style.css:150` | The next family in the stack | **Keep, list.** Already named in ADR-0005 |
| `overlay` in a transition list | `css.properties.overlay` (`experimental: true`) | Blink only | `html.style.css:1118` (`hs-tooltip`) | `transition-property` accepts any identifier, so the item is ignored. On close, the tooltip leaves the top layer at once and fades out below it for one `--motion-duration`. Cosmetic | **Keep, list.** Not recorded anywhere today |
| `transition: display ... allow-discrete` | `css.properties.transition-behavior.transitionable_display` | Blink, WebKit (no Firefox) | `html.style.css:1117` | Firefox hides the tooltip at once, with no fade-out. The fade-in still works, through `@starting-style` (F129) | **Keep, list.** Not recorded today. web-features counts `transition-behavior` as Baseline, but this sub-feature is not |
| `accent-color` | `css.properties.accent-color` (`chrome_android` partial) | Blink desktop, Gecko, WebKit. Chrome Android is partial | `html.style.css:645-650` | Per BCD, Chrome Android "does not maintain minimum contrast for legibility of the control". **Judgment:** in dark mode the accent is `oklch(0.7 0.2 h)` (`:216`), which is light, so a white checkmark may fail contrast on Chrome Android | **Keep, list, and test on Chrome Android.** web-features 3.51.0 marks `accent-color` as **not Baseline** (`baseline: false`). CLAUDE.md and the code treat it as Baseline. If the test fails, give `accent-color` a darker token in dark mode |
| Unprefixed `text-size-adjust` | `css.properties.text-size-adjust` (`experimental: true`) | Blink only, unprefixed | `html.style.css:30` | Ignored | **Keep, list.** See section 4 for the prefixed lines next to it |

### 3B. Not used: candidates

| Feature | BCD key | Engines | Failure without it | Proposal |
|---|---|---|---|---|
| `margin-trim: block` | `css.properties.margin-trim` | Blink (C155), WebKit | Trailing child margin stays | **Skip.** `> :last-child { margin-block-end: 0 }` (`:477`) does the same thing in all three engines today. Extend that rule if cards need it |
| `@function`, `if()` | `css.at-rules.function`, `css.types.if` | Blink, WebKit | A custom property set to `--fn(...)` holds the raw tokens in Firefox. `var()` then makes the using declaration invalid at computed-value time, so the fill becomes transparent. That is a broken page, not today's page. A cascade fallback does not work for custom properties | **Skip.** This needs an `@supports at-rule(@function)` guard that duplicates every derived token, and users see no change. Revisit when Firefox ships it |
| `corner-shape` | `css.properties.corner-shape` | Blink, WebKit | Plain rounded corners | **Skip.** No shape tokens exist, and no design need |
| `appearance: base-select`, `::picker(select)`, `::checkmark` | `css.properties.appearance.base-select` | Blink, WebKit | The native `<select>` | **Later.** Spike #86. It shares an HTML decision with the HTML agent |
| `::scroll-marker`, `::scroll-button()` | `css.selectors.scroll-marker` | Blink only | No markers or buttons are drawn, and the content scrolls as before | **Later.** Spike #85 |
| Container scroll-state queries | `css.at-rules.container.scroll-state_queries` | Blink only | The block is dropped | **Skip.** No sticky or snapped UI in the repo |
| `interpolate-size`, `calc-size()` | `css.properties.interpolate-size` (experimental) | Blink only | `<details>` opens with no animation | **Skip.** No request for animated accordions |
| `hanging-punctuation: first` | `css.properties.hanging-punctuation` | WebKit only | Normal punctuation | **Skip.** **Judgment:** a one-line cosmetic for `blockquote`, but only one engine has it and no one has asked for it |
| `text-autospace`, `text-spacing-trim` | `css.properties.text-autospace`, `text-spacing-trim` | Partial or one engine | Default CJK spacing | **Skip.** No CJK content or locale work |
| `font-variant-emoji` | `css.properties.font-variant-emoji` | Blink, Gecko | Default emoji presentation | **Skip.** No need |
| Gap decorations (`rule-*`, `row-rule`) | `css.properties.rule` | Blink only | No rules between items | **Skip.** No need |
| `reading-flow` | `css.properties.reading-flow` | Blink only | DOM order | **Skip.** Layouts keep DOM order |
| `:heading` | `css.selectors.heading` | Gecko, WebKit | An unknown selector drops the whole rule | **Skip.** It would unstyle headings in Chrome, and inside `:is()` it adds nothing |

## 4. Leftovers to delete

| Where | What | Why it is dead | Proposal |
|---|---|---|---|
| `src/css/html.style.css:29` | `-moz-text-size-adjust: 100%` | BCD `css.properties.text-size-adjust`: Firefox Android accepts `-webkit-text-size-adjust` from version 49. The line at `:28` already covers it | **Delete** |
| `src/css/html.style.css:28` | `-webkit-text-size-adjust: 100%` | Not dead: Safari iOS supports only the prefixed form. ADR-0005 rule 3 excludes prefixed-only features. Here, though, the feature qualifies through Chrome's unprefixed form, and this line is an alias that makes iOS behave | **Keep, but the maintainer decides.** **Judgment:** ADR-0005 says nothing about a prefixed alias of a feature that qualifies. Add one sentence that allows it, or delete the line and accept landscape text inflation on iOS |
| `src/css/html.style.css:36-37` | `-webkit-font-smoothing: antialiased`, `-moz-osx-font-smoothing: grayscale` | Not on the standards track (`css.properties.font-smooth`: `standard_track: false`, no support recorded). They are neither Baseline nor allowed by ADR-0005 rule 3 | **Delete.** **Judgment:** these affect macOS only, where subpixel antialiasing has been off by default since 10.14. The visible change is probably nil. I have not checked this on a device |
| `src/components/hs-toggle.js:83` | `-webkit-tap-highlight-color: transparent` | `css.properties.-webkit-tap-highlight-color`: `standard_track: false`. Fails ADR-0005 rule 3 | **Delete, or the maintainer records an exception.** **Judgment:** without it, the toggle shows the same tap flash as every native control |
| `src/css/html.style.css:803` | `clip: rect(0 0 0 0)` in `.visually-hidden` | `css.properties.clip` has `deprecated: true`. `clip-path: inset(50%)` on the next line is Baseline in all three engines | **Delete** |
| `src/css/html.style.css:148` | `-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial` after `system-ui` | `css.properties.font-family.system-ui` is C56 F92 S11. A generic family always resolves, so nothing after it is ever reached. `-apple-system` and `BlinkMacSystemFont` are old aliases of `system-ui` | **Delete,** leaving `system-ui, sans-serif`. Rendering does not change. Coordinate with the fonts agent |
| `src/components/hs-combobox.js:24-28` | "CSS Anchor Positioning is not available at this project's browser floor anyway — see docs/positioning.md" | Anchor positioning is Baseline at the floor (`docs/positioning.md` Outcome section) | **Reword.** Keep the listbox decision, which stands for its own reasons (same shadow root as the input, no competing dismissal model), and drop the floor reason. A popover plus `position.js` is now possible. **Later:** revisit if `overflow: hidden` clipping is reported |
| `src/components/hs-combobox.js:121`, `src/components/hs-toggle.js:120` | `#fff` as the last `var()` fallback | Not a floor fallback. It applies when the global stylesheet is absent. It breaks "All colors in OKLCH" | **Change** to `oklch(1 0 0)` or `canvas` (`hs-menu.js` already uses `canvas`) |

No `@supports` guards remain in `src/`. The anchor-positioning guard was deleted
with the 2026 floor.

## 5. Doc changes

| Where | Says | Change |
|---|---|---|
| `CLAUDE.md:267-274` ("Browser Fallbacks") | Example with `--color: #6b46c1; /* Fallback */` before an `oklch()` value | Delete the example. OKLCH (`css.types.color.oklch`, C111 F113 S15.4) is far below the floor, and `CONTRIBUTING.md:48-54` says "OKLCH only - no hex fallback". The two files contradict each other. Replace it with a positive `@supports` example under ADR-0005, or with a cascade-fallback example (`margin-block: 0.5em; margin-block: 1cap;`) |
| `CLAUDE.md:69` | Baseline features list | Correct as written. Do not add `accent-color` (not Baseline per web-features) |
| `README.md:797` | "Chrome/Edge: 157+" | 159+ |
| `README.md:801` | "binding constraints are anchor positioning (Chrome 157, ...)" and "no fallback paths; the framework assumes every feature listed here is present" | State the ADR-0004 criterion (the last stable release of each browser in the year). Add that some features safely degrade under ADR-0005 and link to the year's list. The current sentence is false: `text-wrap: pretty`, `ui-monospace`, and the tooltip's discrete transitions already degrade |
| `README.md:502-506` (`hs-combobox`) | "CSS Anchor Positioning is not available at the supported floor" | Same rewording as `hs-combobox.js:24-28` |
| `README.md:932` | Links only the old ADR-0004 | Also link the old ADR-0012 (both are now ADR-0004) |
| `docs/research/browser-landings-2026.md:22-23` | "raised it to Chrome 157" | Chrome 159, per ADR-0004. Add the two features that are newly Baseline at 158/159 (`media-pseudos`, `gpc`) |
| `docs/research/browser-landings-2026.md` (new section) | The mission calls this file "the list for 2026", but it has no enhancements list | Add the ADR-0005 rule 4 list: the six rows of section 3A, plus any 3B or section 2 items adopted (`overscroll-behavior`) |
| `docs/adr/0011-graceful-degradation-enhancements.md:6` (now ADR-0005) | "Floor: Chrome 157, Firefox 162, Safari 27.3" | Chrome 159. No example in the record changes status between 157 and 159 (I checked each one) |
| `docs/adr/0004-yearly-standards-snapshot.md` amendment, "The 2026 floor" paragraph (old numbers; both records below are now ADR-0004) | Chrome 157, chosen by feature | **Judgment:** add a one-line pointer to the old ADR-0012, because the old ADR-0004 is where readers go first. The old ADR-0012 already says it replaces this paragraph |
| `docs/positioning.md:101` | "The 2026 floor is Chrome 157" | **Judgment:** optional. It is a dated outcome note, and anchor positioning is Baseline at either number |
| `website/support.html:8,15,59`, `website/agents.html:70`, `website/platform-2026.html:55-56,128`, `website/cookbook.html:62` | Chrome 157. "Each year names the features that set it." "Raises its browser floor to what became Baseline that year." One-engine features "wait for a later floor" | Out of the stated scope, but each one contradicts ADR-0005 or ADR-0004. Update to 159, the last-release criterion, and the enhancement rule |

## Aside: CSS bugs found while reading (not floor-related)

- **Self-querying containers.** `.card-grid` (`:1542-1553`), `.hero` and
  `.hero--split` (`:1556-1585`), and `.feature-grid` (`:1637-1654`) each set
  `container-type` on themselves and then query it in `@container` with the
  same selector. This is the bug class CLAUDE.md documents. Without an
  ancestor container these rules never match. `src/examples.html:825,882` set
  `container-type` inline on the same element, which does not help. Whether
  they lay out as intended depends on an ancestor container. Worth a separate
  issue.
- Hardcoded `1px` and `2px` borders (`:674`, `:696`, `:743`, `:750`, `:783`,
  `:1010`, `:1305`, `:1511`, `:1591`) break the CLAUDE.md rule "never hardcode
  a border width".
