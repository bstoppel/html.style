# Media in the 2026 baseline

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.
>
> **Later change:** `favicon.svg` no longer switches on
> `prefers-color-scheme`. It is now one design, "hs" cut out of an orange circle,
> for both themes. The statements below that `favicon.svg` carries dark mode
> describe the earlier icon.

Proposal for html.style's 2026 pinned release. Area: images, video, audio,
captions, SVG, favicons, HDR and wide gamut, and how the yearly feature list
tracks them.

Floor: Chrome/Edge 159, Firefox 162, Safari 27.3 (same on Android and iOS).
Previous stated floor: Chrome 157, Firefox 162, Safari 27.3.

Data: MDN browser-compat-data (BCD) 8.1.14 and web-features 3.51.0, read
locally on 12/26/2026. Scripts:
`/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/media/`
(`wf_media.py`, `wf_detail.py`, `bcd_media.py`, `newfloor.py`,
`pw/ratio.mjs`). Repo read only; nothing in it was changed.

## Summary

- The move from Chrome 157 to 159 adds one media feature to Baseline: the
  media element pseudo-classes (`:playing`, `:paused`, and so on). html.style
  has no use for them.
- The most important finding is a bug, not a new feature. The reset at
  `src/css/html.style.css:40-47` sets `max-inline-size: 100%` on images and
  video but not `block-size: auto`. An `<img width="1200" height="600">` in a
  300px column renders 300x600, stretched. Measured in Playwright (Chromium
  161): 300x600 without the fix, 300x150 with it.
- The starter template references icon files that the build does not ship,
  through root-relative paths that fail from `file://`.
- Codec support has no data source in BCD or web-features, and it depends on
  the device as well as the browser version. It cannot set a version floor.
  Media formats should never move the floor. They are content the consumer
  supplies, and the platform negotiates them.
- Most of the media work is documentation: one recipes section for responsive
  images, format negotiation, theme-aware images, reduced-motion animation,
  captions, and embeds.

## 1. Baseline at the 2026 floor

Every media feature below is Baseline at C159 / F162 / S27.3. "Used" is from
`grep` over `src/`.

| Feature | web-features / BCD key | Baseline since | Used | Note |
|---|---|---|---|---|
| Media element pseudo-classes | `media-pseudos` (`css.selectors.playing` etc.) | 11/19/2026 (C158) | No | Only media feature that the 157 to 159 move adds |
| `light-dark()` image values | `light-dark-image` | 09/14/2026 (C150 F150 S27) | No | No `url()` image in the stylesheet today |
| `image-rendering: crisp-edges` | `crisp-edges` | 05/07/2026 (C148) | No | `pixelated` was already Baseline |
| `<img fetchpriority>` | `fetch-priority` | 10/29/2024 | No | |
| `loading="lazy"` on `<img>`, `<iframe>` | `loading-lazy` | 12/19/2023 | No | |
| AVIF, incl. animated | `avif`, `mediatypes.image.avif.animation` | 01/25/2024 | n/a | Works as a plain `<img src>` at the floor |
| WebP, PNG/APNG, SVG, GIF, JPEG | `webp`, `png`, `svg`, `gif`, `jpeg` | 2015-2020 | favicon.svg | |
| `srcset`, `sizes`, `<picture>` | `srcset`, `picture` | 2016-2017 | No | |
| `<source width height>` in `<picture>` | `html.elements.source.width/height` | C90 F108 S15 | No | Art direction without layout shift |
| Aspect ratio from `width`/`height` attributes | `html.elements.img.aspect_ratio_computed_from_attributes` | C79 F71 S15 | Not effective | Needs `block-size: auto`; see bug B1 |
| `aspect-ratio`, `object-fit`, `object-position` | same | 2020-2021 | `.frame` | |
| `image-set()` | `image-set` | 09/18/2023 | No | Accepts `type()` for format negotiation in CSS |
| `<video>`, `<audio>`, `<source>`, `<track>`, WebVTT, `::cue` | `video`, `audio`, `text-tracks`, `webvtt`, `css.selectors.cue` | 2015 | Reset only | `::cue(selector)` is not in Firefox |
| `dynamic-range`, `color-gamut` media queries | same | 2022, 2023 | No | See section 6 |
| `prefers-color-scheme` | same | 2020 | favicon.svg, starter `theme-color` | |
| Media capabilities, `canPlayType()` | `media-capabilities`, `api.HTMLMediaElement.canPlayType` | 2022, 2015 | No | Runtime probes, not data |
| `<link rel="icon">`, `sizes` | `html.elements.link.rel.icon` | old | Yes | iOS Safari does not use it (BCD note); no row for SVG icons |

Not Baseline at the floor, for reference:

| Feature | Support at floor | Why not Baseline |
|---|---|---|
| JPEG XL | C155 F158 S17 | Edge does not ship it; Safari has no animation; BCD `standard_track: false` |
| HEIF/HEIC | S17 only | One engine |
| `sizes="auto"` | C126 F150, S27 partial | Safari distorts SVG images with `sizes=auto` plus `object-fit` (WebKit bug 324661) |
| `loading="lazy"` on `<video>`/`<audio>` | C150; F160 behind a flag | One engine, experimental |
| `object-view-box` | C104 S27.3 | No Firefox |
| `dynamic-range-limit` | C136; S26 for `standard`/`no-limit` | No Firefox |
| `video-dynamic-range` | F100; Chrome behind a flag | One engine |
| `prefers-reduced-data` | Chrome behind a flag | No engine ships it unflagged |
| Picture-in-picture, Media Session, MSE, WebCodecs | various | Missing on Firefox Android or iOS; script APIs, out of scope |

## 2. Bugs found while reading

These are Baseline features that html.style uses wrongly or not at all.

| ID | Where | Problem | Proposal | Verdict |
|---|---|---|---|---|
| B1 | `src/css/html.style.css:40-47` | `max-inline-size: 100%` without `block-size: auto`. An image with `width`/`height` attributes keeps its attribute height when it shrinks, so it stretches. Measured: 300x600 instead of 300x150. A `<video>` gets the same tall box. | Add `block-size: auto` for `img` and `video` in the reset. Authors can then write `width`/`height` attributes and get both the reserved space (CLS) and the correct ratio. | **Adopt.** Real bug, one line, and it makes the CLS advice in CLAUDE.md work. |
| B2 | `src/index.html:32-35`, `src/site.webmanifest` | The starter links `/favicon.ico`, `/apple-touch-icon.png`, and the manifest lists `/android-chrome-192x192.png` and `-512x512.png`. `build.js:68` ships only `favicon.svg`, so every one of these is a 404. The leading `/` resolves to the file-system root under `file://`, which breaks principle 4. `example-vanilla.html:9` already uses a relative path. | Use relative paths. Either ship the PNGs or remove the references. Drop the `.ico` line: every engine at the floor reads PNG and SVG icons, and BCD notes that Safari always prefers an ICO if one is listed. Keep `apple-touch-icon` only if the PNG ships, because iOS ignores `rel="icon"`. | **Adopt.** The starter should not link files it does not contain. |
| B3 | `src/template-blog.html:44` | The article image has no `width`/`height` (layout shift) and an inline `border-radius` that repeats the atom at `html.style.css:713-717`. It is the likely LCP element. | Add `width="1200" height="600"` and `fetchpriority="high"`, and delete the inline style. | **Adopt.** The template should show the pattern that it teaches. |
| B4 | `src/css/html.style.css:954-955` | `.frame > img, .frame > video` fills the frame, but an `<iframe>` (the usual video embed) stays 300x150 in the middle. | Add `.frame > iframe` to the selector. `object-fit` does not apply to it and does no harm. | **Adopt.** Embeds are the main reason people reach for a 16:9 box. |
| B5 | Reset, `html.style.css:40-47` | `<audio controls>` has a fixed UA width (about 300px) and overflows narrow containers. | Add `audio { max-inline-size: 100%; }`. | **Adopt.** Same reason the reset already covers `video`. |

## 3. Baseline and unused: worth adopting

| Feature | Where it would go | Verdict |
|---|---|---|
| `width`/`height` attribute aspect ratio | Works once B1 lands. Document it as the CLS rule for every `<img>` and `<video>`. | **Adopt** (docs) |
| `fetchpriority="high"` | LCP image in `src/template-blog.html:44`. Nowhere in the CSS. | **Adopt** (template) |
| `loading="lazy"` | Below-the-fold images and iframes in recipes. Not on the LCP image. | **Adopt** (docs) |
| `light-dark()` image values | No background images exist. Document it as the way to swap images with the theme. It follows the computed `color-scheme`, which `hs-theme-toggle` sets on `<html>` (`src/components/hs-theme-toggle.js`, `set scheme`). `<picture><source media="(prefers-color-scheme: dark)">` follows the OS setting only, so it ignores the toggle. | **Adopt** (docs); **Skip** (CSS) |
| `<source width height>` | Art-direction recipe. | **Adopt** (docs) |
| `image-set()` with `type()` | Only if the framework gains a background image. | **Later.** No use today. |
| `image-rendering: pixelated` / `crisp-edges` | Consumer one-liner for QR codes and pixel art. | **Skip.** Not a framework default. |
| `::cue` | A default caption style. | **Skip.** Every OS has caption preferences for users, and author `::cue` rules compete with them. Document `<track>` instead. |
| Media pseudo-classes | No custom player exists. | **Skip.** List it as Baseline with no use. |
| `decoding="async"` | Starter images. | **Skip.** No measured benefit to cite; adds an attribute to every example. |
| `dynamic-range`, `color-gamut` queries | See section 6. | **Skip** for 2026 |

## 4. Candidates that safely degrade

ADR-0005 (`docs/adr/0005-features-that-safely-degrade.md`)
covers CSS only. HTML enhancements wait for their own record. Most media
enhancements are HTML, so the table marks which record each depends on.

| Feature | Mechanism | Failure mode in a browser without it | Record | Verdict |
|---|---|---|---|---|
| `sizes="auto, <fallback list>"` with `loading="lazy"` | HTML: the parser skips the unknown `auto` entry and uses the rest of the list | The `sizes` list chooses the source, as today | HTML ADR | **Later.** Wait for the HTML ADR. Note the Safari 27 bug with SVG plus `object-fit`, which `.frame` uses. Judgment: this is the media version of a container query, because it picks the source from layout size instead of viewport width. |
| `<source type="image/jxl">` before an AVIF `<img>` | HTML: `<picture>` skips a `<source>` with an unknown type | AVIF loads | HTML ADR | **Later** (docs only). Fails ADR-0005 rule 3 as a machine check, because BCD has `standard_track: false` for JPEG XL (no spec URL; the standard is ISO/IEC 18181). See section 5. |
| `loading="lazy"` on `<video>`/`<audio>` | HTML: unknown attribute ignored | Media loads as `preload` says | HTML ADR | **Later.** One engine, marked experimental. |
| `<img controls>` for animated images | HTML: unknown attribute ignored | Animation plays without controls | HTML ADR | **Skip.** Safari only, partial, experimental. |
| `dynamic-range-limit` on `img, video` | CSS: ignored | HDR media shows at full brightness, as today | ADR-0005 | **Later.** Qualifies. Judgment: a framework default would clamp HDR for everyone, and a hook that does nothing by default is code with no problem. Document it as a one-liner for consumers who mix HDR photos with UI. |
| `object-view-box` | CSS: ignored | Full image shows | ADR-0005 | **Skip.** `.frame` already crops with `object-fit` and `object-position`. |
| `image-rendering: smooth` | CSS: ignored | `auto`, which is already smooth | ADR-0005 | **Skip.** No visible difference to want. |
| `prefers-reduced-data` in `<source media>` | HTML or CSS | n/a | n/a | **Skip.** Behind a flag in every engine; fails rule 3. |

## 5. Tracking media in the yearly feature list

### Position

Judgment: media capabilities are tracked every year, but they never set the
floor. The floor is the set of features html.style itself uses: the reset and
atoms for media elements, `.frame`, and the starter-template markup. Image
formats and codecs are content the consumer supplies, and the platform already
negotiates them. A browser without a format skips to the next `<source>`, picks
another `image-set()` entry, or gets a different file through the `Accept`
header. The yearly list tells consumers what they can rely on. It does not
change html.style's code.

### What to check each year

| Check | Source | Data quality |
|---|---|---|
| Image formats: AVIF, WebP, JPEG XL, HEIF, PNG/APNG, GIF, SVG, plus `.animation`, `.alpha`, `.lossless` subfeatures | BCD `mediatypes.image.*` | Good. Use BCD directly, not the web-features group: `image-formats` holds only avif, jpegxl, png, svg, webp. JPEG and GIF have no group, and HEIF has no web-features entry. |
| `<img>`, `<picture>`, `<source>`, `<video>`, `<audio>`, `<track>` attributes | BCD `html.elements.{img,picture,source,video,audio,track}.*`; web-features `media-elements`, `images`, `srcset`, `loading-lazy`, `loading-lazy-media`, `sizes-auto`, `fetch-priority` | Good |
| CSS for media | BCD `css.properties.{object-fit,object-position,object-view-box,aspect-ratio,image-rendering,image-orientation,dynamic-range-limit}`, `css.types.image.*`, `css.types.color.light-dark.image_value`, `css.selectors.{cue,playing,paused,...}`; web-features `image-scaling` | Good |
| Media queries for media | BCD `css.at-rules.media.{dynamic-range,video-dynamic-range,color-gamut,prefers-color-scheme,prefers-reduced-motion,prefers-reduced-data}` | Good |
| SVG | web-features `svg` group; BCD `svg.*` | Good |
| Icons | BCD `html.elements.link.rel.icon`, `html.elements.link.sizes`, `manifests.webapp.icons` | Weak. The icon row carries notes copied from caniuse. No row says which formats a browser accepts as an icon (SVG, ICO). |
| Video and audio codecs: AV1, VP9, HEVC, H.264, Opus, AAC, FLAC; containers MP4, WebM | **None.** BCD `mediatypes` covers images only. web-features has no codec entries. The only codec keys in BCD are WebCodecs and WebRTC encoder options. | **Gap.** Support also depends on OS and hardware, not only on the browser version. For example, Safari decodes AV1 only on devices with a hardware decoder. A version floor cannot express this. |
| HDR image encodings (gain maps), image colour management (ICC profiles, untagged-is-sRGB) | **None** | **Gap** |
| Caption rendering against user caption settings | **None** | **Gap** |

### How to fill the gaps

1. Mark the gap in the list rather than invent a number. Write "no data
   source; device-dependent" in the support column.
2. When the list must say something, cite the source next to the claim:
   caniuse's hand-kept codec tables, MDN's codec guides (prose), or vendor
   release notes. Do not merge them into the BCD columns.
3. Teach consumers the runtime check instead of a table:
   `HTMLMediaElement.canPlayType()` and `navigator.mediaCapabilities.decodingInfo()`
   are both Baseline. Or, better, teach ordered `<source>` elements that make
   the check unnecessary.
4. Do not use CI as a codec oracle. A Playwright probe reports the CI
   machine's decoders, not a visitor's. In this session the bundled Chromium
   161 answered "probably" for H.264, AV1, VP9, and AAC. That says nothing
   about an older phone.

### Process changes

- ADR-0004's future scanner reads the BCD keys above as well as web-features.
  web-features does not cover image formats well enough.
- The yearly list gains a **Media** section with four columns: feature,
  support at the floor, fallback mechanism (`<source type>`, `image-set(type())`,
  `Accept`, ignored attribute), and data source.
- **Engine versus browser.** JPEG XL ships in Blink (Chrome 155), Gecko
  (Firefox 158), and WebKit (Safari 17), but Edge turns it off. ADR-0004 says
  Chrome and Edge are "one data point". For decoders that is false: a decoder
  is a product decision, not an engine one. Judgment: count a feature as
  Baseline only when every browser on the floor ships it, which is what
  web-features already does. ADR-0004 should say so.
- **Rule 3 for media types.** ADR-0005 rule 3 checks BCD `standard_track`. BCD
  sets it to `false` for JPEG XL and ICO because they have no spec URL there,
  but both are published standards (ISO/IEC). The HTML record should define
  rule 3 for a media type as "published format standard (ISO/IEC, IETF, AOM,
  or W3C), shipped without a flag in at least one engine".
- **Note for the HTML record.** `<source type>` in `<picture>`, `<video>`, and
  `<audio>`, and the `sizes` list fallback, meet ADR-0005 rules 1 and 2
  exactly. The browser skips what it cannot use, and the next entry is
  ordinary content, not code built to stand in for the feature. Name them as
  qualifying mechanisms.

## 6. Do `dynamic-range` and `color-gamut` fit the preference-query exception?

CLAUDE.md (lines 221-223) allows only "preference queries:
`prefers-reduced-motion`, `prefers-contrast`, `forced-colors`, `print`". The
mission rejects "width-based media queries" because "components respond to
their container, not the viewport".

The list is already wider than preferences. `print` is a media type and
`forced-colors` is a mode. What the four share is that a container query
cannot answer them. `dynamic-range` and `color-gamut` describe the output
device, which a container also cannot know. So they fit the reason behind the
rule, but not its current wording.

Judgment: reword the rule by its reason. "`@media` is used only for what a
container cannot know: user preferences (`prefers-*`), modes
(`forced-colors`), media type (`print`), and output capability
(`dynamic-range`, `color-gamut`). Never for viewport dimensions."

html.style does not need either query in 2026. Browsers already tone-map HDR
images. They also map OKLCH tokens to the screen's gamut, but by clipping:
web-features `gamut-mapping` (CSS Color 4 gamut mapping) ships in no engine.
`color-gamut` becomes useful only if the tokens ever exceed sRGB chroma. The
colour agent should check whether any token does.

HTML is different. `<picture><source media>` and `sizes` select a resource
before layout, so they can only see the viewport. The rule should state that
it governs the framework's CSS, and that viewport conditions in `<picture>` and
`sizes` are allowed in recipes because no container exists yet when the
browser chooses. `sizes="auto"` removes this exception once it is Baseline.

## 7. What to ship, and what to document

### Ship (CSS and templates)

| Change | Verdict |
|---|---|
| `block-size: auto` on `img, video` in the reset (B1) | **Adopt** |
| `audio { max-inline-size: 100%; }` (B5) | **Adopt** |
| `.frame > iframe` (B4) | **Adopt** |
| Fix starter icons: relative paths, no missing files (B2) | **Adopt** |
| Blog template image: dimensions, `fetchpriority`, no inline style (B3) | **Adopt** |
| `--hs-*`-style media tokens (radius, object-position, HDR limit) | **Skip.** The media radius uses `--p-radius-md` like every other rule in the file. A media-specific token solves no reported problem. |
| `::cue` defaults | **Skip** (section 3) |
| A media component such as a video player | **Skip.** `<video controls>` is the platform control, and principle 3 says to build on it. |

### Document (one "Media" recipes section; no build step, no dependencies)

Judgment: put this in the website cookbook and a README section. Each recipe
is plain HTML that works when copied.

1. **Every image:** `width`, `height`, and `alt`; `loading="lazy"` below the
   fold; `fetchpriority="high"` on the LCP image only.
2. **Formats:** AVIF is Baseline at the floor, so `<img src="photo.avif">` is
   enough. `<picture>` with `<source type>` is for formats that are not
   Baseline (JPEG XL) or for pages that support browsers older than the floor.
3. **Responsive sources:** `srcset` with `w` descriptors and `sizes`.
   `<source media width height>` for art direction without layout shift.
4. **Theme-aware images:** use `light-dark(url(a.svg), url(b.svg))` in CSS
   when the image must follow `hs-theme-toggle`. `<source media="(prefers-color-scheme: dark)">`
   follows the OS only. Inline SVG with `currentColor` follows the theme with
   no work.
5. **Animation and reduced motion:** use animated AVIF in `<picture>` with
   `<source media="(prefers-reduced-motion: reduce)" srcset="still.avif">`.
   Prefer this to an autoplaying `<video>` as a GIF replacement, because no
   HTML-only way exists to stop autoplay for users who ask for reduced motion.
6. **Video:** `<video controls preload="metadata" poster width height>`, with
   `<source>` elements ordered best codec first and a universal last entry
   (H.264 MP4), plus `<track kind="captions" srclang label default>`. State
   that codec support depends on the device and has no compatibility table.
7. **Embeds:** an `<iframe loading="lazy">` inside `.frame`, with
   `--frame-ratio` set.
8. **Icons:** one SVG favicon (relative path), with dark mode inside the SVG
   through `prefers-color-scheme`, and a 180px `apple-touch-icon` PNG for iOS.
   The manifest needs 192 and 512 PNGs. Split `"any maskable"` into separate
   entries, because a maskable icon needs safe-zone padding that
   `favicon.svg` does not have.
9. **Pixel art and QR codes:** `image-rendering: pixelated`.
10. **HDR next to UI (later):** `dynamic-range-limit: standard` on
    thumbnails; ignored where unsupported.

## 8. Documentation changes

| File | Change | Verdict |
|---|---|---|
| `CLAUDE.md` "Container Queries (Not Media Queries)", lines 221-223 | Reword the `@media` exception by its reason (section 6). Say that it governs the framework's CSS, not `<picture>`/`sizes`. | **Adopt** |
| `CLAUDE.md` "Browser Support (2026 Baseline)" | Add one line: media formats and codecs do not set the floor; the platform negotiates them. | **Adopt** |
| `docs/mission.md` | Media fits the mission's "native features" list. Judgment: name media in the vision or principle 6 only if the maintainer wants it there; section 5 works without a mission change. The out-of-scope row "Width-based media queries" stays as it is. | **Later**, maintainer's call |
| `docs/adr/0004-browser-floor-and-yearly-release.md` | Yearly process: scan BCD `mediatypes` and the media keys in section 5, add a Media section to the list, and state that Baseline means every browser on the floor (the JPEG XL case). | **Adopt** |
| The HTML record that ADR-0005 calls for | Name `<source type>` and the `sizes` fallback as qualifying mechanisms, and define rule 3 for media types. | **Adopt** when that record is written |
| `src/FAVICON_GENERATION.md` (now `src/icons.html`) | Align with whatever B2 decides: which PNGs ship, and relative paths. | **Adopt** |
| `docs/research/browser-landings-2026.md` | Add media pseudo-classes to the 2026 Baseline list (C158, so the 157 floor missed them) and `crisp-edges` to the smaller-fit list. | **Adopt** |

Side note, outside media: Playwright runs Chromium 161, above the 159 floor.
The test suite cannot catch a regression that only shows at the floor.
