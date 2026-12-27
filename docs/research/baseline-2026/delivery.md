# 2026 baseline proposal: document and delivery platform

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

Area: what the starter template and the `dist/` delivery touch beyond element,
CSS and JS APIs. That is `<meta>`, `<link>` and `<script type>` features,
module loading and `file://`, navigation plumbing, the web app manifest,
security a static page can set, HTTP features a static host decides, and
Global Privacy Control.

Floor: Chrome and Edge 159, Firefox 162, Safari 27.3, desktop and mobile
(ADR-0004). The previous stated floor was Chrome 157.

Data: MDN browser-compat-data 8.1.14 and web-features 3.51.0, local copies.
A version below means the first release with plain support: no prefix, no
flag, no partial implementation. Scripts:
`/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/delivery_bcd.py`
(compat keys by prefix) and
`/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/delivery_wf.py`
(web-features by group).

## 1. What Chrome 157 to 159 unlocks

Across the whole web-features dataset only two features cross the floor
because of the move from Chrome 157 to 159. One of them is in this area.

| Feature | Versions | Baseline | Where html.style touches it | Proposal |
|---|---|---|---|---|
| Global Privacy Control (`navigator.globalPrivacyControl`, `Sec-GPC`) | C159 F120 S27.3 | 12/14/2026 | `src/js/html.style.js:78` reads it | **Adopt** as Baseline: the read stays. The toast it triggers goes (section 4). |
| `:playing`, `:paused` and the other media pseudo-classes | C158 F150 S15.4 | 11/19/2026 | None. Not in this area | For the media agent |

## 2. Baseline at the floor, in this area

All rows are Baseline at C159 F162 S27.3 on desktop and mobile.

| Feature | Versions | Baseline | Used today | Proposal |
|---|---|---|---|---|
| Cross-document view transitions: `@view-transition`, `navigation`, `types` | C126 F162 S18.2 | 12/08/2026 | Yes, `src/css/html.style.css:837` | Keep. Update the former view transitions record's table: Firefox shipped it in 162 |
| `pageswap` / `pagereveal` events | C124 F162 S26.4 | 12/2026 | No | **Skip**: no named transitions or types to set from script |
| `blocking="render"` on `<link>`, `<script>`, `<style>` | C105 F162 S18.2 | 12/08/2026 | No | **Skip** on scripts: `hs-*:not(:defined)` already covers the upgrade gap, and blocking costs LCP |
| `<link rel="expect">` | C124 F162 S18.2 | 12/08/2026 | No | **Later**: spike #116 owns it. The only transition today is the root, with no named elements to wait for |
| Multiple import maps | C133 F162 S18.4 | 12/08/2026 | No | **Skip**: see import maps below |
| Import maps, `integrity` in an import map | C89 F108 S16.4; C127 F138 S18 | 2023; 2025 | No | **Skip**: a fourth delivery mode that needs Lit hosted on its own, and it fails from `file://` like any module |
| `<link rel="modulepreload">` | C66 F115 S17 | 2023 | No | **Skip**: the module bundle is one file with no imports |
| `<link rel="preload">`, `fetchpriority` | C50 F85 S11.1; C101 F132 S17.2 | 2021; 2024 | No | **Skip**: the templates have no LCP image and no web font. Font preload belongs to the fonts agent |
| `<meta name="color-scheme">` | C81 F96 S12.1 | 2022 | Yes, every `src/*.html` | Keep |
| Trusted Types, CSP `require-trusted-types-for` | C83 F148 S26 | 02/24/2026 | No | **Adopt** as a test, not as page markup: see section 3 |
| CSP in `<meta http-equiv>` | C59 F45 S10.1 | old | No | **Skip** in the starter: `src/index.html` has 31 inline `style` attributes and an inline theme script, so a useful policy would need `'unsafe-inline'` |
| Subresource Integrity | C45 F43 S11.1 | 2018 | No | **Later**: document it with a CDN URL once the npm package is public (#60). Exact versions are immutable, so a hash stays valid |
| `<meta name="referrer">`, default `strict-origin-when-cross-origin` | C85 F87 S15 (default) | 2021 | No | **Skip**: the browser default is already the safe policy |
| Navigation API, precommit handlers | C102 F147 S26.2 | 01/2026; 12/2026 | No | For the JS agent. It serves single-page routing, not the multi-page path |
| zstd content encoding | C123 F126 S26.3 | 02/11/2026 | Host decides | **Skip**: Cloudflare Pages negotiates it. Nothing in the repo can set it |
| `103 Early Hints` with `preconnect` | C103 F120 S17 | old | Host decides | **Skip**: html.style loads nothing cross-origin |
| `Integrity-Policy`, `Origin-Agent-Cluster`, `Reporting-Endpoints` headers | C138 F149 S26; C90 F138 S27.3; C96 F130 S16.4 | 2025 to 12/2026 | No | **Skip**: header-only. A static page cannot set them, and the starter has no `_headers` file |

## 3. Already Baseline and unused, worth adopting

| Proposal | Where | Decision | Reason |
|---|---|---|---|
| Ship a classic build of `html.style.js` and load it from the starter | `src/index.html:300`, `src/template-blog.html:104`, `src/template-landing.html:129` load `js/html.style.js` as `type="module"` | **Adopt** | The file ends in `export {...}` (`src/js/html.style.js:327`), so from `file://` the theme toggle, `<site-header>` and dialog light dismiss do not run. Principle 4 says the page works from `file://`. Build it the way `build.js:166` builds the component classic bundle |
| Extend the `file://` test to the starter | `tests/components/framework-interop.spec.js:149` opens only `dist/example-vanilla.html` | **Adopt** | It is the only check that the starter keeps principle 4. BCD has no data on `file://` |
| Test components under a strict CSP with Trusted Types | New fixture with `<meta http-equiv="Content-Security-Policy" content="require-trusted-types-for 'script'; script-src 'self'">` | **Adopt** | Trusted Types became Baseline in 2026. `src/components/` has no HTML-string sinks (checked with `grep` for `innerHTML`, `insertAdjacentHTML`, `onclick=`), so this costs one fixture. It turns "works under a strict CSP" into a tested claim |
| Remove the HTML-string sinks in `html.style.js` | `src/js/html.style.js:107` (`innerHTML`), `:113` (inline `onclick`), `:297` (`<site-header>` `innerHTML`) | **Adopt** | They are the only code that a Trusted Types policy would block. Line 107 and line 113 go with the GPC toast. Line 297 needs `<template>` cloning or DOM calls |
| `interactive-widget` in `<meta name="viewport">` | `src/*.html:5` | **Later** | It is Baseline on mobile (Chrome Android 108, Firefox Android 133, Safari iOS 27.3; desktop has no viewport meta). Adopt only if a component shows a keyboard overlap bug, for example `hs-toast` fixed to the bottom |

## 4. Leftovers to delete or fix

| Item | Where | Decision | Reason |
|---|---|---|---|
| GPC toast, `window.disableAnalytics`, `console.log` | `src/js/html.style.js:79-120` | **Delete** | The toast tells the reader "have disabled all tracking". html.style cannot know that, and no code reads `window.disableAnalytics`. It runs on the live site: twelve `website/*.html` pages load `js/html.style.js`. Chrome 159 makes GPC available in every engine, so more readers can see it. It also uses `role="alert"` and the `.alert` class, not `hs-toast` |
| Icon and manifest references to files that do not ship | `src/index.html:32` (`/favicon.ico`), `:34` (`/apple-touch-icon.png`); `src/site.webmanifest` icons `/android-chrome-192x192.png` and `-512x512.png` | **Fix** | None of these files is in `src/` or `dist/`, so each load returns 404. `build.js:72` copies the same manifest to `website/`, so the live site has the same 404s |
| Root-absolute paths in the starter head | `src/index.html:32-35` (`/favicon.svg`, `/site.webmanifest`); manifest `"start_url": "/"` | **Fix** | They fail from `file://` and under a subpath. The other templates already use relative `favicon.svg`. Use `"start_url": "."` |
| `"purpose": "any maskable"` on one icon | `src/site.webmanifest` | **Fix** | A full-bleed icon cropped as maskable loses its edges. List `any` and `maskable` as separate entries, or drop `maskable`. BCD has no data on this |
| Theme color disagrees between page and manifest | `website/index.html:7` (`#b45309`) and `website/site.webmanifest` (`#6b46c1`) | **Fix** | Two colors for one installed site. The website needs its own manifest, or `build.js:72` must stop copying the starter's |
| `SmoothScroll` | `src/js/html.style.js:167-192` | For the JS and CSS agents | It rebuilds `scroll-behavior: smooth` in script. Outside this area, noted so it is not missed |

## 5. Features that safely degrade

These are HTML-shaped, so ADR-0005 does not cover them. Each needs the HTML
decision record. The failure mode column is what that record must state.

| Feature | Versions | BCD rule 3 | Engine without it | Proposal |
|---|---|---|---|---|
| Speculation rules, `prefetch` with `eagerness` and `where` | C121 S27.3; no Firefox | standard track, not deprecated, two engines | A `<script>` with an unknown `type` is a data block: not executed, no error, no request. Navigation works as today | **Adopt** in the starter and the website after the HTML record: `{"prefetch":[{"where":{"href_matches":"/*"},"eagerness":"moderate"}]}`. Multi-page static sites are the main path, and prefetch makes the the former view transitions record transition start without a network wait |
| Speculation rules, `prerender` | Chrome only, `experimental: true` | standard track | As above | **Skip**: one engine, and it runs page script early, which the starter's theme script and `localStorage` reads do not expect |
| `<meta name="theme-color">` with `media` | Chrome Android 92, Safari 15; no Chrome desktop, no Firefox | standard track | Ignores the meta. Browser chrome keeps its default color | Keep, already used (`src/index.html:8-9`). **List** it as an enhancement |
| Web app manifest | Chrome 39, Safari 17; no Firefox desktop | standard track | Ignores `<link rel="manifest">`. The page is not installable | Keep after the section 4 fixes. **List** it as an enhancement |
| `<link rel="icon">` | All desktop; no Safari iOS in BCD | standard track | iOS uses its own icon source. The page still loads | Keep. **List** it, and record that BCD has no data on SVG icon support per browser |
| `<meta name="application-title">`, `text-scale` | Chrome only, `experimental: true` | `application-title` is not standard track | Ignored | **Skip**: fails rule 3, or has no use here |
| Compression dictionaries (`dcb`, `dcz`) | C130 F161; no Safari | standard track | Host and browser fall back to `br` or `zstd` | **Skip**: host-only |
| `Permissions-Policy` header | Chrome only, `experimental: true` | standard track | Header ignored | **Skip**: header-only, one engine |

**Judgment:** speculation rules is the one candidate in this area with clear
value. It costs a five-line data block, an engine without it loses nothing, and
it makes the cross-document transition html.style already ships feel instant.
Everything else here is either already used or belongs to the host.

## 6. Tracking proposal: what the yearly feature list should check

Each category gets one section in the feature list. "Source" says which data
answers "Baseline at the floor?" and "No source" says what needs a test or a
person.

| Category | What to check | Source | No source |
|---|---|---|---|
| Document head | `<link rel>` values, `<meta name>` values, `<script type>` values, `blocking`, `fetchpriority`, `integrity`, `referrerpolicy` | BCD `html.elements.{link,meta,script,style,base}.*`; web-features groups `resource-hints`, `html` | Non-standard icons (`apple-touch-icon`, `mask-icon`), SVG favicon support |
| Module loading | Module scripts, import maps, JSON, CSS and text modules, `HTMLScriptElement.supports()` | BCD `html.elements.script.type.{module,importmap}`; web-features `js-modules`, `import-maps*`, `json-modules`, `css-modules`, `text-modules` | `file://` behavior. The Playwright `file://` test is the source |
| Navigation | Cross-document view transitions, speculation rules, Navigation API, bfcache | web-features `view-transitions`, `navigation`, `speculation-rules`; BCD `html.elements.script.type.speculationrules.*` | bfcache eligibility of the starter (a test can read `notRestoredReasons` in Chrome only) |
| Installability | Manifest members, icons | BCD `manifests.webapp.*`; web-features `manifest`, `app-*` | Each browser's install criteria (browser policy, not a spec); icon `purpose` |
| Security a page can set | CSP in meta, Trusted Types, SRI, referrer policy | BCD `html.elements.meta.http-equiv.content-security-policy`, `http.headers.Content-Security-Policy.*`; web-features `csp`, `trusted-types`, `subresource-integrity` | Whether Lit and the components pass a given policy (a test) |
| Host-only HTTP | Compression, Early Hints, HTTP/3, cache headers, header-only policies | BCD `http.headers.*`, `http.status.*`; web-features groups `http`, `security`, `integrity`, `permissions-policy` | What the host actually serves (Cloudflare Pages settings) |
| Privacy signals | GPC | web-features `gpc`; BCD `api.Navigator.globalPrivacyControl`, `http.headers.Sec-GPC` | None |

Two rules the scanner needs in this area:

1. **Check only the platforms a feature applies to.** BCD records
   `<meta name="viewport">`, `interactive-widget` and `theme-color` as missing
   on desktop, because desktop browsers have no use for them. An all-six-browsers
   check calls them "not Baseline" forever. Mark such keys mobile-only and check
   Chrome Android, Firefox Android and Safari iOS.
2. **Host-only features get a status, not a decision.** html.style cannot
   adopt a response header from `dist/`. List them once a year with "host
   decides", so the list stays complete, and keep them out of Adopt and Skip.

**Judgment:** the BCD prefixes above cover this area well. The real gaps are
`file://` and installability. `file://` already has a test pattern, so extend
it. Leave installability as a human check while the starter has only one icon.

## 7. Doc changes

| File | Change |
|---|---|
| `README.md:797-801` | Floor still says Chrome 157 and names the features that set it. Change to 159 and to the ADR-0004 reason |
| `website/support.html:8`, `:15`, `:59`; `website/platform-2026.html:56` | Chrome 157 to 159 |
| the former view transitions record | Support table says Firefox has not shipped. Firefox 162 did, and the whole plumbing (`pageswap`, `pagereveal`, `types`) is Baseline. Its "Revisit when Firefox ships" item is now due |
| `docs/research/browser-landings-2026.md` | Add the 157 to 159 delta (GPC and the media pseudo-classes). Move speculation rules to the enhancement list |
| `CLAUDE.md` Delivery Model | After the classic build lands, say that `html.style.js` also ships a classic build. Until then, say it is module-only and fails from `file://` |
| `CONTRIBUTING.md:89` | "Respect Global Privacy Control" has no stated meaning. Replace with: html.style ships no tracking; a consumer who adds analytics reads `navigator.globalPrivacyControl` before loading it |
| HTML decision record (to be written) | List speculation rules, `theme-color`, the manifest and `<link rel="icon">` as the first HTML enhancements, each with the failure mode from section 5 |
| Yearly feature list | Add a "Document and delivery" section with the section 6 categories |
