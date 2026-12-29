# CLAUDE.md - html.style Project Guidelines

> This file provides context for Claude Code when working on the html.style project.

## Project Overview

**Read [docs/mission.md](docs/mission.md) before you propose a change.** It
states what html.style is for, what the project has rejected, and what to do
when a change conflicts with either. It is imported here so every session loads
it:

@docs/mission.md

**html.style** shows what the web platform can do, so that people need
frameworks less every year. The site teaches it. The library proves it: styled
semantic HTML, design tokens, and `<hs-*>` web components.

**Core Philosophy:**
- Modern web standards first (no polyfills)
- AI-friendly architecture for machine-readability
- Platform Native Engineering - semantic HTML maps to browser APIs
- Delete-key friendly - only include essentials
- Honest about the gaps - never claim the platform does what it doesn't

**Primary Users:** developers who care about craft. AI agents write HTML with them, so when two options are otherwise equal, choose the one a machine can read and predict.

## Project Structure

```
html.style/
├── src/           # Source files (the only hand-edited tree)
│   ├── css/       # CSS source files
│   ├── js/        # JavaScript source files
│   ├── components/  # Web components, one <hs-*> element per file
│   ├── partials/  # Build-time HTML partials
│   ├── reference/  # Text and examples for each element's page on the site
│   ├── replace/   # Pages on the site about what you can stop using
│   └── *.html     # HTML templates
├── dist/          # Distribution files (what users download)
├── docs/          # Documentation
├── tests/         # Playwright tests
│   ├── a11y/      # Accessibility tests
│   ├── atoms/     # Semantic HTML styled by the atoms layer
│   ├── components/  # Web component tests
│   ├── performance/  # Core Web Vitals tests
│   ├── types/     # Fixtures for npm run types:check (not Playwright)
│   └── visual/    # Visual regression tests
├── website-pages.js  # The site's sections; build.js writes the header and footer from it
├── website-reference.js  # Writes the page of each element on the site
└── website/       # Project website source
```

## Development Commands

```bash
npm run serve          # Start local dev server at http://localhost:8080
npm test               # Run all Playwright tests
npm run test:headed    # Run tests with browser visible
npm run test:ui        # Run tests with Playwright UI
npm run test:a11y      # Run accessibility tests only
npm run test:visual    # Run visual regression tests only
npm run test:performance  # Run performance tests only
npm run test:atoms     # Run atoms layer tests only
npm run test:components  # Run web component tests only
npm run types:check    # Compile the generated .d.ts against a consumer fixture
npm run release        # Cut a release into website/releases/, which never changes after
npm run icons          # Make the icon files again after src/favicon.svg changes
```

## Key Technical Decisions

### Browser Support (2026 Baseline)
- Chrome/Edge 159+, Firefox 162+, Safari 27.3+
- Baseline features: Container Queries, OKLCH, light-dark(), Cascade Layers, Relative Color Syntax, Anchor Positioning, `<dialog closedby>`, `popover="hint"`, `contrast-color()`, `field-sizing`, typed `attr()`
- The floor is the last stable release of each browser in the year ([ADR-0004](docs/adr/0004-browser-floor-and-yearly-release.md)). html.style does not choose it. [docs/standards/2026.md](docs/standards/2026.md) has the versions, their dates, and the choice made for each feature
- Baseline at the floor means every floor browser (Chrome, Edge, Firefox, Safari) ships the feature turned on, not every engine ([ADR-0004](docs/adr/0004-browser-floor-and-yearly-release.md))
- A feature that is not Baseline at the floor may ship if it safely degrades ([ADR-0005](docs/adr/0005-features-that-safely-degrade.md)). New JavaScript syntax must always be Baseline. No vendor-prefixed properties, not even as aliases
- Every platform area is tracked yearly in [docs/standards/](docs/standards/README.md), not only HTML, CSS, and JavaScript
- Do not state the floor as a version count ("current - 4"): Chrome and Firefox ship majors ~4-weekly, Safari annually, and Safari's numbering jumped 18 to 26 in 2025
- Component APIs (Declarative Shadow DOM, `ElementInternals`, form-associated custom elements) all reached support well below this floor - the component layer needs no floor change
- No polyfills

### Delivery Model

- **No build step for vanilla HTML/CSS/JS.** Copy `dist/`, add a stylesheet link and a script tag, done. This is the primary path and it constrains every other decision.
- **A build step is acceptable inside another framework** (React, Vue, Solid, Svelte), where the consumer already has one.
- **No build step is not the same as no server.** ES modules are blocked from `file://` by CORS, so a page opened off disk cannot load a `type="module"` script at all. Components therefore ship a classic-script build alongside the module bundle; that is the one that works from `file://`.
- This is why components ship three ways: an ES module bundle with Lit inlined, a classic-script bundle for `file://`, and unbundled modules for consumers who bundle. Never point a browser at `dist/components/*.js` directly — those import `lit` by bare specifier.
- **Every script the starter loads has a classic build.** The starter pages load classic scripts only, so they work from `file://`. A module build may ship beside it for consumers who import from it.

### Color System: OKLCH
All colors use OKLCH format for:
- Perceptual uniformity across hues
- Wide gamut (Display P3) support
- Programmatic accessibility calculations
- AI-friendly color relationships

```css
/* Example */
--p-brand-600: oklch(0.6 0.18 260);
--color-action-hover: oklch(from var(--color-action-primary) calc(l + 0.1) c h);
```

### Cascade Layers
```css
@layer reset, tokens, atoms, molecules, organisms, templates;
```

### Three-Tier Design Tokens
1. **Primitives** (`--p-*`) - Raw values, infrastructure
2. **Semantic** (`--color-*`, `--space-*`) - Functional names by role
3. **State** - Derived via Relative Color Syntax

Beyond colour the primitive tier also covers motion (`--p-duration-*`,
`--p-ease-*`), border widths, and layering, with semantic counterparts
(`--motion-duration`, `--border-width`, `--focus-ring-*`, `--p-layer-*`). Never
hardcode a duration, focus ring, or border width — route it through a token, or
the value cannot be themed and cannot respond to user preferences.

### Component Settings Are Custom Properties

Every configurable thing a component exposes is `--hs-<element>-<setting>`, with
a default falling back to a semantic token:

```css
background: var(--hs-toggle-track-color, var(--color-border-emphasis));
```

The component follows the theme with no configuration and can be overridden
without any. **This is the only route into a shadow component** - `::part()`
restyles the elements a component exposes but loses to sizes declared inside the
shadow root. Derive dependent values rather than hardcoding them, so resizing one
thing moves what depends on it.

See [docs/design-system.md](docs/design-system.md).

### Atomic Design Philosophy

Three kinds of thing. Deciding which one you are building is the first decision:

- **Atoms** = Semantic HTML elements - style `<button>`, not `.btn`. Zero JavaScript. Form participation, label association, and default accessibility come free from the platform.
- **Layout primitives** = CSS classes (`.stack`, `.cluster`, `.grid`, `.center`, `.switcher`, `.sidebar`, `.frame`). Pure arrangement, zero JavaScript.
- **CSS-only elements** = `<hs-*>` with no JavaScript and no shadow root (`<hs-card>`, `<hs-badge>`). The global stylesheet styles the tag directly, so they render with scripts disabled and without importing anything. Register a no-op class ONLY so the element reaches `custom-elements.json` for editor completion - rendering must never depend on it.
- **Molecules / Organisms** = Web components (`<hs-*>`) with behavior or composed internal structure.

Prefer an element over a class where both would work. The tag name carries the meaning, which is what a machine reads first, and it keeps one authoring vocabulary instead of "sometimes an element, sometimes a class, and you have to know which." Existing class forms stay supported; style `.card, hs-card` together.

Components choose light or shadow DOM by one criterion - does it own structure, or arrange content?

- **Light DOM** when the component *arranges content the consumer provides* (`<hs-card>`, `<hs-alert>`, `<hs-hero>`). The global stylesheet keeps applying, slotted content flows naturally, labels and forms behave, and SSR is free.
- **Shadow DOM** when the component *owns internal structure* the consumer should not restructure (`<hs-tabs>`, `<hs-dialog>`, `<hs-combobox>`). Encapsulated, with ARIA wired between elements the consumer never sees.

When in doubt, light DOM. It is the cheaper default and the easier one to change later.

### Naming Conventions
- **Tokens:** `--p-{category}-{variant}` for primitives, `--{category}-{role}` for semantic
- **Component elements:** `<hs-*>` (`<hs-card>`, `<hs-tabs>`) - a custom element name requires a hyphen
- **Component classes:** `.card`, `.card--featured` (flat, no BEM child selectors)
- **Layout utilities:** `.stack`, `.cluster`, `.grid`, `.center`

### JavaScript: Native Where Native Suffices

**Build on the platform; never reimplement it.** This is the load-bearing rule.

Wrapping a native element is fine - encouraged, when the wrapper adds clarity, a
better API, or consistent behavior. `<hs-dialog>` containing a real `<dialog>` is
good. What is forbidden is *replacing* platform behavior: a `<div>` acting as a
button, a hand-rolled focus ring instead of `:focus-visible`, a hidden input
instead of `ElementInternals`. That is where accessibility, form participation,
and the zero-JS baseline get lost.

The test is not "does the platform already do this?" It is "does this build on
what the platform does, and does it deliver value in understanding or design?"

- Atoms and layout primitives use **no JavaScript**. Neither do CSS-only elements.
- Components use JavaScript because behavior and composition need it. That is the boundary - not an exception carved out of a no-JS rule.
- Prefer native APIs inside components: `<dialog>`, `<details>`, Popover API, Anchor Positioning, `ElementInternals`.
- TypeScript for any JS that IS required.

**Progressive enhancement is scoped, not universal.** A page built from atoms and layout primitives works with JavaScript disabled. Components do not. Light-DOM components at least look correct before their script runs, because the global stylesheet styles them directly; shadow-DOM components render nothing until they upgrade, which is what the `:defined` fallback is for. Do not describe the component layer as working without JavaScript.

### Web Components

- Custom elements are prefixed `hs-`, one element per file under `src/components/`.
- **Lit** is the base class for the shadow-DOM components that use it today. The goal is to remove it ([ADR-0002](docs/adr/0002-component-model.md)): do not add it to another component. Light-DOM components may extend `HTMLElement` directly where Lit buys nothing.
- **Declarative Shadow DOM is a consumer capability, not one this framework can provide.** DSD needs a server render to emit `<template shadowrootmode>`; the primary path is static HTML with no build step, where nothing exists to emit it. Components must be DSD-*compatible* so a consumer's SSR (Next, Nuxt, Astro) can use it — do not claim the framework delivers it.
- **Cover the pre-upgrade gap with `:defined` instead.** A shadow component renders nothing until its module upgrades it, so the global stylesheet reserves its box via `hs-*:not(:defined)`. The selector stops matching the moment the element upgrades, handing off with no layout shift. Light-DOM components need none of this.
- **Every shadow component restates the reset it needs.** `box-sizing` and anything else declared as a plain rule stops at the shadow boundary. Omitting `box-sizing: border-box` silently resizes the component and surfaces as a layout shift on upgrade.
- **Reduced motion is the exception, and the reason is worth knowing.** Custom properties DO inherit through a shadow boundary, so the framework collapses `--motion-duration` on `:root` under `prefers-reduced-motion` and that reaches inside components. Build transitions from the token and no per-component media query is needed. The same trick works for anything else expressible as a token.
- **Theming crosses the shadow boundary through CSS custom properties**, which inherit into shadow roots. The three-tier tokens are therefore the public theming API; expose anything further with `::part()`. Both are public API - changing either is a breaking change.
- A `custom-elements.json` manifest is generated by `build.js` from the shipped modules and declared through the `customElements` field in `package.json`. This is what makes the AI-friendly claim concrete rather than aspirational. Document a component's public surface with JSDoc tags on the CLASS (`@element`, `@summary`, `@attr`, `@slot`, `@fires`, `@csspart`, `@cssprop`) — tags in a module header comment are not picked up, and slots, parts and custom properties cannot be inferred from code.
- Consumers: custom elements work in every framework, with known friction. Vue needs `compilerOptions.isCustomElement`, Angular needs `CUSTOM_ELEMENTS_SCHEMA`, React needs 19+. Document this; do not claim frictionless interop.

**Build-time partials are a separate mechanism.** `src/partials/<element-name>.html` is inlined by `build.js` for this project's own static pages (`site-header.html` renders `<site-header>`, honouring `<span slot="name">` overrides). `website-header.html` and `website-footer.html` are written into the pages in `website/` in place, so edit the partial or `website-pages.js`, never the copy in a page. It is a build convenience, not part of the shipped component library.

## CSS Patterns to Follow

### Container Queries (Not Media Queries)

**An element is never its own query container.** `container-type` makes an
element a container for its DESCENDANTS. A rule that targets the container
itself inside `@container` resolves against that element's nearest ANCESTOR
container instead — so it reads as "when the card is wide" and behaves as "when
the page is wide". This shipped as a real bug: cards 200px wide laid out
horizontally because the ancestor was 1200px.

Query from a descendant:

```css
.card {
  container-type: inline-size; /* for descendants to query */
}

@container (inline-size > 400px) {
  .card > * { ... } /* the CHILDREN query the card */
}
```

Or skip the query entirely — an intrinsic switch needs no container at all, and
responds to the element's own width by construction:

```css
.card > * {
  flex-grow: 1;
  flex-basis: calc((400px - 100%) * 999);
}
```

Width-based `@media` is not used anywhere in the framework. The only `@media`
rules are preference queries: `prefers-reduced-motion`, `prefers-contrast`,
`forced-colors`, `print`.

### Theme Support with light-dark()
```css
:root {
  color-scheme: light dark;
  --color-bg: light-dark(var(--p-neutral-50), var(--p-neutral-900));
}
```

### Accessibility Requirements
- `:focus-visible` for keyboard focus indicators
- WCAG AA contrast (4.5:1) via OKLCH lightness
- `prefers-reduced-motion` support
- Semantic HTML landmarks
- Shadow DOM: `<label for>` does not cross the boundary. Use form-associated custom elements and `ElementInternals` rather than re-implementing label association
- Expose roles and state through `ElementInternals` ARIA reflection, not by copying attributes onto the host

### Core Web Vitals Targets
- LCP < 2.5s
- CLS < 0.1
- INP < 200ms

## Testing Requirements

Tests are run with Playwright and include:
- **Accessibility:** axe-playwright for WCAG compliance
- **Visual:** Screenshot comparisons
- **Performance:** Web Vitals API measurements
- **Cross-browser:** Chromium (Firefox and WebKit can be added)

## Code Style

### CSS Organization
- **Global stylesheet:** `src/css/html.style.css` holds reset, tokens, atoms, layout primitives, and light-DOM component styles. Keep it a single file; `dist/` is generated from it
- **Shadow-DOM component styles** live with their component - outside CSS cannot reach into a shadow root
- Order: @layer declaration, then layers in order (reset, tokens, atoms, molecules, organisms, templates)

### CSS
- Use logical properties (`padding-inline`, `margin-block`)
- Prefer container queries over media queries
- Use `clamp()` for fluid typography
- All colors in OKLCH format

### Browser Fallbacks
No fallbacks for Baseline features: OKLCH predates the floor by many versions, so a hex fallback is dead weight (see CONTRIBUTING.md). A feature that safely degrades may use a cascade fallback, a positive `@supports` guard, or negotiation, per ADR-0005.

Do NOT add polyfills, or a fallback built to stand in for a missing feature. A positive `@supports (...)` guard around a feature that safely degrades is allowed ([ADR-0005](docs/adr/0005-features-that-safely-degrade.md)).

### HTML
- Semantic elements first (articles, sections, headers)
- Minimal class usage - leverage element selectors
- Accessible by default (proper headings, landmarks, alt text)

### Do NOT
- Use BEM-style child classes (`.card__title`)
- Use utility-first/atomic CSS patterns
- Add JavaScript for things CSS or semantic HTML can handle
- Reimplement a platform element instead of wrapping one - a `<div>` with `role="button"`, a custom focus ring, a hidden input standing in for `ElementInternals`
- Name by appearance (`--blue-500`) - name by role (`--color-action-primary`)
- Write inline scripts, inline event handlers (`onclick=`), or HTML string sinks (`innerHTML`, `insertAdjacentHTML`, `unsafeHTML`). Everything shipped works under a strict CSP and Trusted Types ([ADR-0006](docs/adr/0006-strict-csp-and-trusted-types.md))

## Files to Understand

- [docs/adr/](docs/adr/README.md) - Architecture Decision Records: why the project is built the way it is. They are living documents. Edit a record in place, raise its version, and add a change log line; never add a record for one platform feature or put a year or browser version in one ([ADR-0001](docs/adr/0001-living-decision-records.md)). Start here before assuming a stated rule has no rationale behind it.
- [README.md](README.md) - What html.style is and how to get it. Usage lives on the site, not here
- [src/replace/](src/replace/) - One file for each page under Replace on the site. Each says what people use today, what the browser does now, what html.style adds, and what you still give up. Every claim about a product has a source, a version, and a date
- [src/reference/](src/reference/) - The text and examples of each element's page on the site. The build adds the attributes, events, and settings from the JSDoc tags, and defaults from the CSS. Never edit `website/hs-*.html`
- [src/css/](src/css/) - CSS source files
- [src/examples.html](src/examples.html) - Component showcase covering every pattern
- [dist/](dist/) - Built distribution files
- [tests/README.md](tests/README.md) - Test suite structure and coverage

---

## Git Workflow

### Commit Messages
Use **Conventional Commits** format:
```
type(scope): description

feat(css): add button hover states
fix(tokens): correct brand color lightness
docs(readme): update installation instructions
refactor(atoms): simplify heading styles
test(a11y): add contrast ratio tests
```

Common types: `feat`, `fix`, `docs`, `style`, `refactor`, `test`, `chore`

### Branch Naming
Use description-only format with hyphens:
```
add-button-styles
fix-hover-state
update-color-tokens
```

### Pull Requests
Before creating a PR:
1. All tests must pass (`npm test`)
2. Manually verify changes in browser at http://localhost:8080
3. Ensure no accessibility regressions

Fill in every section of
[.github/pull_request_template.md](.github/pull_request_template.md), also when
you create the PR with `gh pr create --body`, which skips the template. The
required "PR description" check verifies the first two:

- **Platform areas:** tick each area that the PR changes.
- **Picture:** show the change. Use a Mermaid diagram for structure or flow, a
  before and after image for a visual change, and a short GIF or video for
  motion or interaction. Commit image files to the orphan branch `pr-assets`
  (create it if it is missing), never to the PR's own branch, and link the raw
  URL. For a change with nothing to show, write `No picture: <reason>`.

**Comment the why.** When a reader could ask "why is this here?", answer in a
comment next to the code. Don't describe what the code does.

**Reviews are answered automatically.** When the maintainer, a collaborator, or
the adversarial reviewer submits a review, `.github/workflows/respond-to-review.yml` replies to
each comment and pushes a change where one is appropriate. Pull before you
continue work on a branch with an open PR.

## Before Committing

Checklist:
- [ ] Run `npm test` - all tests must pass
- [ ] Verify changes visually in browser (`npm run serve`)
- [ ] Check accessibility with browser devtools
- [ ] Commit message follows Conventional Commits format
- [ ] No console errors in browser

## Agent skills

### Issue tracker

GitHub Issues on `bstoppel/html.style`, through the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

The five default labels (`needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`), unchanged. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: a root `GLOSSARY.md` (not created yet) and `docs/adr/`. See `docs/agents/domain.md`.

