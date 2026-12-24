# Mission and vision

This document states what html.style is for. Read it before you propose a
change. If a change conflicts with it, stop and raise the conflict. The last
section tells you how.

## Mission

html.style styles the HTML you already know. A page written only from the
HTML specification renders themed, accessible, and ready for dark mode.

html.style is four things that share one stylesheet:

- **A CSS framework.** It styles semantic HTML elements, gives layout
  primitives, and ships `<hs-*>` components.
- **An HTML template starter.** You copy `dist/`, edit `index.html`, and
  publish.
- **A design system.** Every value comes from three tiers of design tokens.
- **A CSS methodology.** Cascade layers, atomic tiers, and container queries
  apply the same way in every file.

html.style is for AI agents that write HTML and for the developers who direct
and review that work. A model already knows the HTML specification. html.style
makes that knowledge enough to produce a correct page.

## Vision

The web platform improves every year, and html.style moves with it.

During the year, html.style adopts new standards as browsers ship them. On
31 December, the newest release of that year becomes the pinned release for
the year. The next year starts from it.
[ADR-0004](adr/0004-yearly-standards-snapshot.md) defines the process.

A developer who installs a pinned release gets a complete standard that does
not change under them. An agent that writes plain HTML gets a page that uses
what browsers do now.

## How to know it works

Check two things every year:

1. A pinned release for the year exists, and it was published before
   31 December.
2. The release adopts standards that browsers shipped that year. Where it does
   not adopt one, a decision record says why.
   [ADR-0010](adr/0010-container-style-queries.md) is an example.

## Principles

Each principle links to the record that explains it.

1. **Plain HTML comes out styled.** The stylesheet styles elements, not
   classes. A new user needs no vocabulary to start.
   Sources: [README](../README.md#the-idea),
   [CLAUDE.md](../CLAUDE.md#atomic-design-philosophy).
2. **Machines read it first.** When two options are otherwise equal, choose
   the one that a machine can read and predict. The custom elements manifest
   and the flat names exist for this reason.
   Source: [CLAUDE.md](../CLAUDE.md#project-overview).
3. **Build on the platform, and never reimplement it.** A component wraps a
   native element where one exists. A component adds to plain HTML and does
   not replace it. If its script does not run, the page gets plainer but does
   not break.
   Sources: [CLAUDE.md](../CLAUDE.md#javascript-native-where-native-suffices),
   [ADR-0002](adr/0002-web-components-as-delivery-mechanism.md).
4. **No build step on the main path.** You copy `dist/` and add one
   stylesheet link and one script tag. The page then works, also from
   `file://`.
   Sources: [CLAUDE.md](../CLAUDE.md#delivery-model),
   [ADR-0002](adr/0002-web-components-as-delivery-mechanism.md).
5. **Every value can be overridden.** Every setting is a CSS custom property
   with a token as its default. A change needs no build step and no
   JavaScript.
   Source: [ADR-0003](adr/0003-overridable-design-system.md).
6. **Modern standards only.** html.style uses no polyfills. The browser floor
   moves once a year. A feature that newly reached Baseline sets it.
   Baseline means that all three browser engines ship the feature: Blink,
   Gecko, and WebKit.
   Sources: [ADR-0004](adr/0004-yearly-standards-snapshot.md),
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
| Polyfills | The floor moves forward instead | [CLAUDE.md](../CLAUDE.md#browser-fallbacks) |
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
