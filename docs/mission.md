# Mission and vision

This document defines the purpose of html.style. Read it before you propose a
change. If a change conflicts with it, stop and raise the conflict. The last
section tells you how.

## Mission

**Show what the web platform can do, so that people need frameworks less every
year.**

Standards bodies and browsers keep shipping features that developers once
needed a framework for. Too few people know. html.style exists to spread the
word, and to prove it by using those features.

It does two jobs:

- **The site teaches.** It shows what the platform can do now, which framework
  feature that replaces, and what is still missing.
- **The library proves it.** Styled semantic HTML, design tokens, and web
  components, built on those features and ready to use in real pages.

## Vision

**A developer starts with the platform, and adds a framework only for what the
platform can't do yet.**

That list gets shorter every year. Styling, dialogs, menus, and theming come
first. Harder problems, such as state management, come later.

## How we know it works

1. Someone new to the site can build a working page in five minutes, without
   visiting the repository.
2. Every feature that reaches all major browsers is on the site, with what it
   replaces, or a reason it isn't.
3. Each year's release needs less of our own code for the same result.

## Principles

Each principle links to the document that explains it.

1. **Clean markup comes out styled.** The stylesheet styles elements, not
   classes. A new user needs no extra vocabulary to start.
   Sources: [README](../README.md#the-idea),
   [CLAUDE.md](../CLAUDE.md#atomic-design-philosophy).
2. **Machines read it first.** AI agents write HTML with developers, and every
   model already knows the HTML specification. When two options are otherwise
   equal, choose the one that a machine can read and predict. The custom
   elements manifest and the flat class names exist for this reason.
   Source: [CLAUDE.md](../CLAUDE.md#project-overview).
3. **Build on the platform, and never reimplement it.** A component wraps a
   native element where one exists. It adds to clean markup and does not
   replace it. A page of semantic HTML and layout primitives works without
   JavaScript. Components need their script.
   Sources: [CLAUDE.md](../CLAUDE.md#javascript-native-where-native-suffices),
   [ADR-0002](adr/0002-component-model.md).
4. **No build step on the main path.** Copy `dist/`, then add one stylesheet
   link and one script tag. The page then works, also from `file://`.
   Sources: [CLAUDE.md](../CLAUDE.md#delivery-model),
   [ADR-0002](adr/0002-component-model.md).
5. **Every value can be overridden.** Every setting is a CSS custom property
   with a token as its default. An override needs no build step and no
   JavaScript.
   Source: [ADR-0003](adr/0003-overridable-design-system.md).
6. **Modern standards only.** html.style uses no polyfills. The browser floor
   is the last release of each browser in a year. It rises every year, and
   html.style does not choose it. The library uses features that every browser
   at the floor ships, plus features that safely degrade: a browser without one
   shows the page as it was before, and no code stands in for it.
   Sources: [ADR-0004](adr/0004-browser-floor-and-yearly-release.md),
   [ADR-0005](adr/0005-features-that-safely-degrade.md).
7. **Delete-key friendly.** Include only what is essential. When you are not
   sure, choose the option that is cheaper to undo.
   Sources: [CLAUDE.md](../CLAUDE.md#project-overview),
   [ADR-0002](adr/0002-component-model.md).
8. **Be honest about the gaps.** Never claim that the platform does something it
   doesn't. Where a framework is still the better answer, say so.
9. **Teach widely, ship carefully.** The site covers a new feature early, and
   says where it works. The library uses it only when principle 6 allows.

## Out of scope

The project considered and rejected each item below. Do not propose one again
unless you have new information.

| Rejected | Reason | Record |
|---|---|---|
| Utility-first CSS, including a `utilities` cascade layer | The element carries the meaning, not a class name | [CLAUDE.md](../CLAUDE.md#do-not), [ADR-0003](adr/0003-overridable-design-system.md) |
| BEM child classes such as `.card__title` | Flat names are easier to read and predict | [CLAUDE.md](../CLAUDE.md#do-not) |
| A component that replaces a working native element | The platform already gives behavior, accessibility, and form support | [CLAUDE.md](../CLAUDE.md#do-not) |
| A new runtime dependency, or more use of Lit | A library underneath weakens the proof. Lit is the only one, and the goal is to remove it | [ADR-0002](adr/0002-component-model.md) |
| Polyfills, including a fallback built to stand in for a feature that safely degrades | The floor moves forward instead. A feature that safely degrades needs no stand-in | [ADR-0004](adr/0004-browser-floor-and-yearly-release.md), [ADR-0005](adr/0005-features-that-safely-degrade.md) |
| Width-based media queries | Components respond to their container, not the viewport | [CLAUDE.md](../CLAUDE.md#container-queries-not-media-queries) |
| Color formats other than OKLCH | OKLCH gives even lightness steps and wide gamut | [CONTRIBUTING.md](../CONTRIBUTING.md#what-we-dont-accept) |
| Build-time complexity without a clear benefit | The main path has no build step | [CONTRIBUTING.md](../CONTRIBUTING.md#what-we-dont-accept) |

## When a change conflicts with this document

1. Stop before you write the change.
2. Name the principle or the rejected item that the change conflicts with.
3. Ask the maintainer. If no one can answer, as in CI, report the conflict as
   a finding and do not make the change.
4. If the maintainer accepts the change, record the decision in an ADR
   ([ADR-0001](adr/0001-living-decision-records.md) says how). Then update this
   document to match.

Only the maintainer changes this document.
