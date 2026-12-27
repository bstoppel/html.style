# ADR-0006: Strict CSP and Trusted Types

> Version 0006.1 · Updated 2026-12-27

A site can block inline scripts with a Content Security Policy (CSP), and block
HTML strings with Trusted Types. A framework that breaks under them makes every
site that uses it choose between the framework and its own security.

## Decision

**The CSS, the scripts, the components, and the starter pages work under this
policy:**

```
Content-Security-Policy: script-src 'self'; object-src 'none'; base-uri 'self';
  require-trusted-types-for 'script'
```

- **No inline scripts or event handlers.** The theme script is a file that loads
  in `<head>` and blocks rendering, so the theme applies before the first paint.
- **No HTML strings.** Build nodes with DOM methods and set text with
  `textContent`. Do not use `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `document.write`, or `unsafeHTML`.
- **No `eval`, `new Function`, or timers that take a string.**
- **Data blocks are allowed,** such as `<script type="application/ld+json">`.
  They do not run.

A test serves the starter and every component with this policy and fails on any
violation. The example pages have inline demo scripts. Those are page content,
not framework code, so the test removes them.

**Inline styles are outside this decision.** The starter and the examples use
`style` attributes as content. They run no script.

## Alternatives rejected

1. **Document the exceptions a site must allow.** Each exception weakens the
   policy for the whole site.
2. **Ship a Trusted Types policy.** The framework does not need to create HTML
   from strings, so it has nothing to allow.

## Look at it again when

- A component must render HTML that a consumer supplies as a string.
- The starter no longer needs `style` attributes, so the policy can also cover
  styles.

## Change log

- **0006.1** (2026-12-27): First version as a living record. The decision is
  unchanged. The list of code to fix was removed, because that work is done.
