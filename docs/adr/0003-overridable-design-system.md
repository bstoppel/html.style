# ADR-0003: Every value can be overridden

> Version 0003.2 · Updated 2026-12-28

A design system that is hard to change gets forked or abandoned. This record
makes changing it a promise to the consumer, not a side effect of how the CSS is
written. [design-system.md](../design-system.md) explains how it works.

## Decision

**Every configurable value is a CSS custom property with a token as its
default.** Changing one needs no build step and no JavaScript.

- Components follow the theme with no configuration.
- One mechanism covers the whole framework: light DOM and shadow DOM components
  use the same `--hs-<element>-<setting>` names.
- Custom properties inherit into shadow roots, so the tokens are the public
  theming API. Renaming or removing one is a breaking change.
- Cascade layers make an override win without a specificity contest.

## Alternatives rejected

1. **Build-time variables, such as Sass.** Changing one needs a build step, and
   the main path has none.
2. **A JavaScript theming API.** Atoms and layout primitives need no script, so
   theming them should not either. It also could not apply before the script
   runs.
3. **Utility classes.** The element carries the meaning, not a class name.
4. **`!important` or higher specificity.** It works once, then the next author
   needs more of it. The reset's `[hidden]` rule is the one exception, on
   purpose: `hidden` is a fact about the element, not a theme value, so no
   override should make a hidden element show.
5. **Fixed values in some places.** A fixed value cannot be themed and cannot
   follow a user preference.

## Look at it again when

A consumer needs to change something that a custom property cannot express.

## Change log

- **0003.2** (2026-12-28): Recorded the `[hidden]` rule as the one deliberate
  use of `!important`, so that `hidden` always hides.
- **0003.1** (2026-12-27): First version as a living record. The decision is
  unchanged. Counts of properties were removed.
