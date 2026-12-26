# JavaScript features that safely degrade

> Decision record. Issue: none yet.
> Evidence: [js-webapi.md](../research/baseline-2026/js-webapi.md), section 4.
> Status: Accepted.

[ADR-0011](0011-graceful-degradation-enhancements.md) lets a CSS feature ship
before it is Baseline when a browser without it renders today's page.
JavaScript fails in three ways, not one:

- **Silent.** Setting a property the browser lacks creates an unused
  property. An unknown option in a dictionary, or an unknown lifecycle
  callback, is ignored.
- **Falsy.** Reading a missing property returns `undefined`.
- **Throws.** Calling a missing method, or naming a missing global, throws.
  New syntax that the browser cannot parse throws a `SyntaxError`, and the
  whole script does not run.

Where a throw lands also matters. At the top level of a module, a throw stops
every component after it in the bundle
([#136](https://github.com/bstoppel/html.style/issues/136)).

## Decision

### 1. New syntax must be Baseline at the floor

No exceptions. A `SyntaxError` stops the whole file, so no guard can protect
it. The build enforces this: the esbuild `target` lists the floor browsers in
one constant, and the yearly lock changes that constant.

### 2. A new API may ship behind a guard

A Web API or built-in that is not Baseline at the floor may ship when ADR-0011
rules 3 and 4 hold and these hold:

1. **A browser without it renders today's page, including the accessibility
   tree.**
2. **The guard has no `else` branch**, or the `else` branch is the code that
   ships today:
   - Silent and falsy cases need no guard: `dialog.closedBy = 'any'`.
   - An optional call is the guard: `el.ariaNotify?.(message)`,
     `await globalThis.scheduler?.yield?.()`.
   - An additive check: `if ('moveBefore' in Element.prototype) { … }`.
3. **When the API replaces code that ships today, that code stays as the
   `else` branch**, and a test runs with the API deleted first, for example
   `page.addInitScript(() => delete Element.prototype.moveBefore)`. The
   `else` branch is not a stand-in built for the feature (ADR-0011 rule 2),
   but it is a second path, so a test must cover it.
4. **A guarded call never throws past its own enhancement.** One failing
   enhancement must not stop the next one, or any component.

### 3. A security feature never qualifies

The fallback of a security feature is the defect it exists to prevent. For
example, `setHTML()` with an `innerHTML` fallback is the unsafe path in every
browser without `setHTML()`. Use a Baseline method instead: build nodes, and
set text with `textContent`.

## What it admits

- `ariaNotify()` as an optional call, where it adds an announcement and
  replaces nothing.
- `connectedMoveCallback`, which a browser without it never calls.

It still excludes `setHTML()` and the Sanitizer API as a fallback for
`innerHTML`, and any API that fails rule 3, such as reference target and
`interestForElement`.

## What this changes

- `build.js` sets the esbuild `target` to the floor browsers in one constant.
- The feature list for each year can mark JavaScript rows `Enhancement`.

## Revisit when

The JavaScript language adds a way to feature-detect syntax at run time
without a second file.
