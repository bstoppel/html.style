# Mission and vision

This document defines the purpose of html.style. Read it before you propose a
change. If a change conflicts with it, stop and raise the conflict. The last
section tells you how.

## Mission

**Serve the modern web with clean, intentional markup.**

Semantic HTML, well-structured CSS, and minimal JavaScript are the three
pillars of html.style. The browser already provides dialogs, disclosure
widgets, form validation, and keyboard focus. html.style builds on those native
features and never replaces them. When you start with clean markup, the page is
themed, accessible, and ready for dark mode by default. It also works with
JavaScript turned off.

html.style delivers the three pillars as four disciplines in one project:

- **A CSS framework** that styles semantic HTML elements directly, provides
  layout primitives, and ships `<hs-*>` web components.
- **An HTML starter** that needs no build step: copy `dist/`, edit
  `index.html`, and publish.
- **A design system** with three tiers of design tokens, so every visual
  choice is deliberate.
- **A CSS methodology** that uses cascade layers, atomic tiers, and container
  queries the same way in every file.

html.style is for developers who care about craft, and for the AI agents that
write HTML with them. Every AI model already knows the HTML specification.
Clean markup is therefore a format that developers and agents both read and
write. The result is a correct page that lasts.

## Vision

**Adopt new standards as the platform ships them, and pin a release every
year.**

The web platform gains new features every year, and html.style moves with it.
The modern web platform includes:

- HTML, with accessibility
- CSS
- JavaScript and Web APIs
- typography and internationalization
- fonts, images, audio and video, and SVG
- user preferences and media features
- input and devices
- navigation and transitions
- printing
- delivery, security and privacy, and installability

html.style adopts each standard as soon as it can safely do so: when every
browser ships it, or earlier if it safely degrades. It works with the browser
and never against it.

On December 31, the work of that year becomes its pinned release, and the next
year starts from it. [ADR-0004](adr/0004-yearly-standards-snapshot.md) defines
the process.

This cycle serves both kinds of user. A developer gets a complete standard that
changes only by bug fixes. An AI agent gets a framework that uses what browsers
can do today.

## How to know it works

Check two things every year:

1. A pinned release for the year exists, and it was published by December 31.
2. The release adopts the standards that every browser engine shipped that
   year, plus the features that safely degrade. The feature list for the year
   records each feature that the release adopts or skips, and the reason.
   [docs/standards/2026.md](standards/2026.md) is the list for 2026.

## Principles

Each principle links to the record that explains it.

1. **Clean markup comes out styled.** The stylesheet styles elements, not
   classes. A new user needs no extra vocabulary to start.
   Sources: [README](../README.md#the-idea),
   [CLAUDE.md](../CLAUDE.md#atomic-design-philosophy).
2. **Machines read it first.** When two options are otherwise equal, choose
   the one that a machine can read and predict. The custom elements manifest
   and the flat class names exist for this reason.
   Source: [CLAUDE.md](../CLAUDE.md#project-overview).
3. **Build on the platform, and never reimplement it.** A component wraps a
   native element where one exists. It adds to clean markup and does not
   replace it. A page of semantic HTML and layout primitives works without
   JavaScript. Components need their script.
   Sources: [CLAUDE.md](../CLAUDE.md#javascript-native-where-native-suffices),
   [ADR-0002](adr/0002-web-components-as-delivery-mechanism.md).
4. **No build step on the main path.** Copy `dist/`, then add one stylesheet
   link and one script tag. The page then works, also from `file://`.
   Sources: [CLAUDE.md](../CLAUDE.md#delivery-model),
   [ADR-0002](adr/0002-web-components-as-delivery-mechanism.md).
5. **Every value can be overridden.** Every setting is a CSS custom property
   with a token as its default. An override needs no build step and no
   JavaScript.
   Source: [ADR-0003](adr/0003-overridable-design-system.md).
6. **Modern standards only.** html.style uses no polyfills. The browser floor
   is the last release of each browser in a year. It rises every year, and
   html.style does not choose it. html.style then uses the features that are
   Baseline at the browser floor, plus the features that safely degrade.
   Baseline means that every browser at the floor ships the feature and
   turns it on: Chrome, Edge, Firefox, and Safari. A feature safely degrades when a browser without it
   shows the page as it was before, and no code stands in for it.
   Sources: [ADR-0004](adr/0004-yearly-standards-snapshot.md),
   [ADR-0011](adr/0011-graceful-degradation-enhancements.md),
   [ADR-0012](adr/0012-floor-is-last-release-of-year.md),
   [CLAUDE.md](../CLAUDE.md#browser-support-2026-baseline).
7. **Delete-key friendly.** Include only what is essential. When you are not
   sure, choose the option that is cheaper to undo.
   Sources: [CLAUDE.md](../CLAUDE.md#project-overview),
   [ADR-0007](adr/0007-convenience-component-test.md).

## Out of scope

The project considered and rejected each item below. Do not propose one again
unless you have new information.

| Rejected | Reason | Record |
|---|---|---|
| Utility-first CSS, including a `utilities` cascade layer | The element carries the meaning, not a class name | [CLAUDE.md](../CLAUDE.md#do-not), [ADR-0003](adr/0003-overridable-design-system.md) |
| BEM child classes such as `.card__title` | Flat names are easier to read and predict | [CLAUDE.md](../CLAUDE.md#do-not) |
| A component that replaces a working native element | The platform already gives behavior, accessibility, and form support | [CLAUDE.md](../CLAUDE.md#do-not) |
| Runtime dependencies other than Lit | Each dependency is a cost for every user | [CONTRIBUTING.md](../CONTRIBUTING.md#what-we-dont-accept) |
| Polyfills, including a fallback built to stand in for a feature that safely degrades | The floor moves forward instead. A feature that safely degrades needs no stand-in | [CLAUDE.md](../CLAUDE.md#browser-fallbacks), [ADR-0011](adr/0011-graceful-degradation-enhancements.md) |
| Width-based media queries | Components respond to their container, not the viewport | [CLAUDE.md](../CLAUDE.md#container-queries-not-media-queries) |
| Color formats other than OKLCH | OKLCH gives even lightness steps and wide gamut | [CONTRIBUTING.md](../CONTRIBUTING.md#what-we-dont-accept) |
| Build-time complexity without a clear benefit | The main path has no build step | [CONTRIBUTING.md](../CONTRIBUTING.md#what-we-dont-accept) |

## When a change conflicts with this document

1. Stop before you write the change.
2. Name the principle or the rejected item that the change conflicts with.
3. Ask the maintainer. If no one can answer, as in CI, report the conflict as
   a finding and do not make the change.
4. If the maintainer accepts the change, record the decision in an ADR. Then
   update this document to match.

Only the maintainer changes this document.
