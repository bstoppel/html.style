# ADR-0002: Component model

> Version 0002.1 · Updated 2026-12-27

Most of a page needs only HTML and CSS. Some needs do not fit there: tabs, a
combobox, a menu. This record decides how html.style builds those, and when one
earns its own element.

## Decision

### Web components are the base for complex needs

- **Atoms** are semantic HTML elements that the stylesheet styles.
- **Layout primitives** are CSS classes.
- **Everything with behavior or composed structure** is an `<hs-*>` custom
  element. So is a CSS-only element, which has a tag but no behavior.

A component wraps a native element where one exists, and never replaces it. An
`<hs-*>` element that duplicates a styled atom, such as `<hs-button>`, is not
accepted.

### Use the lightest form that works

- **Light DOM** by default, for a component that arranges content the consumer
  provides.
- **Shadow DOM** only for a component that owns internal structure the consumer
  should not restructure.

### One implementation for every consumer

The same component works from a plain script tag, from `file://`, in a bundler,
and inside a framework. The builds differ. The component does not.
[frameworks.md](../frameworks.md) says what each framework needs.

### The goal is no runtime dependency

The mission is to show what the platform can do. A library underneath the
components weakens that proof.

- Lit is the only runtime dependency, and only shadow-DOM components use it. The
  goal is to remove it.
- Do not add Lit to a component that does not use it, and do not add another
  dependency.
- Remove Lit one component at a time, as a trial. Rewrite one shadow-DOM
  component on `HTMLElement` alone first, for example `<hs-toggle>`. Rewrite
  the others, such as `<hs-tabs>`, `<hs-menu>`, and `<hs-combobox>`, only if
  that first rewrite passes all four tests:
  - **Behavior:** it responds to the same keys and clicks, fires the same
    events, and submits the same form value.
  - **Accessibility:** it exposes the same roles and states, and moves focus
    the same way.
  - **Public API:** the tag, attributes, properties, events, and slots stay
    the same, so no page that uses it has to change.
  - **Maintenance:** the code stays easy to read and change. If removing Lit
    means writing a small copy of Lit by hand, such as its attribute syncing
    and re-rendering, the trial has failed.

### A new element must earn its name

When a proposed component wraps the same native element and has the same
interaction as an existing one, and CSS plus an attribute can express the
difference, it is a **variant**, not a new element.

The reason is the cost of being wrong. An alias for a variant can be added
later for almost nothing. An element that people depend on can only be removed
with a migration. Add the element when there is evidence that people or agents
do not find the variant.

For example, a sheet is a dialog placed at the edge of the screen. It would be
an attribute on `<hs-dialog>`, not an `<hs-sheet>` element.

## Alternatives rejected

1. **A package for each framework.** Every component would have several
   implementations to keep equal.
2. **CSS only, with no components.** Tabs and comboboxes need script to be
   accessible.
3. **A component compiler.** It adds a toolchain that authors must learn, and
   the project's own build should stay small.
4. **One framework as the base.** Its runtime would be needed to render
   anything, which is what html.style argues against.
5. **Keeping Lit for good.** It saves the code for reactive attributes and
   template updates. The platform keeps closing that gap, and closing it is the
   point of the project.
6. **New elements whenever they are easier to find.** The name is the part that
   cannot be taken back.

## Look at it again when

- The rewrite of the first component fails one of the four trial tests above,
  which would show that leaving Lit costs more than it proves.
- A framework cannot use the components without a wrapper.

## Change log

- **0002.1** (2026-12-27): First version as a living record. Joins the records
  on web components and on convenience components. Lit changes from the accepted
  dependency to one that the project aims to remove, and sets the four tests
  that the first Lit-removal trial must pass. Corrects the sheet example,
  which described an `<hs-dialog>` attribute that never shipped.
