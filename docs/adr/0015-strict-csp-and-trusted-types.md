# html.style works under a strict CSP and Trusted Types

> Decision record. Issue: none yet.
> Evidence: [delivery.md](../research/baseline-2026/delivery.md),
> [taxonomy.md](../research/baseline-2026/taxonomy.md), section 1.
> Status: Accepted.

A site that sets a strict Content Security Policy (CSP) blocks inline
scripts, inline event handlers, and `eval`. A site that requires Trusted
Types blocks HTML strings assigned to `innerHTML` and similar sinks. Both are
Baseline at the floor: `require-trusted-types-for` ships in Chrome and Edge 83,
Firefox 148, and Safari 26 (BCD
`http.headers.Content-Security-Policy.require-trusted-types-for`). A framework that breaks under them forces each site to
weaken its own security to use it.

Today html.style breaks under both:

- The starter has an inline theme script (`src/index.html:38-50`).
- `src/js/html.style.js` assigns HTML strings to `innerHTML` (`:107`, `:297`)
  and writes an inline `onclick` (`:113`).
- A documentation example uses `onclick` (`src/components/hs-theme-toggle.js:12`).

The components have no HTML string sinks. Lit renders through templates, not
strings.

## Decision

Everything html.style ships works on a page with this policy:

```
Content-Security-Policy: script-src 'self'; object-src 'none'; base-uri 'self';
  require-trusted-types-for 'script'
```

This covers `dist/` CSS, JavaScript, and components, and the starter pages.

- **No inline scripts and no inline event handlers.** The theme script moves
  to a file that the starter loads in `<head>` as a classic, blocking script,
  so the page still gets the right theme before first paint and still works
  from `file://`.
- **No HTML string sinks.** Code builds nodes with DOM methods and sets text
  with `textContent`. No `innerHTML`, `outerHTML`, `insertAdjacentHTML`,
  `document.write`, or `unsafeHTML`.
- **No `eval`, `new Function`, or string timers.**
- **Data blocks are allowed.** `<script type="application/ld+json">` does not
  run, so CSP does not block it.
- **A test enforces it.** A fixture page serves this policy as a header and
  loads the starter and every component. The test fails on any CSP violation
  report or Trusted Types error.

**Inline styles are out of scope for now.** The starter and examples use many
`style` attributes (31 in `src/index.html`). `style-src 'self'` would block
them. They are content, not framework code, and they carry no script risk.
The 2026 feature list records `style-src 'self'` as `Later`.

## What this changes

- The theme script moves to a file, and `src/index.html` loads it.
- `src/js/html.style.js` drops its HTML strings. Deleting the GPC toast
  ([#131](https://github.com/bstoppel/html.style/issues/131)) removes two of
  the three. `SiteHeader` builds its nodes with DOM methods.
- The `hs-theme-toggle` example uses `addEventListener`, not `onclick`.
- CLAUDE.md "Do NOT" gains: inline scripts, inline handlers, and HTML string
  sinks.
- A CSP fixture joins the test suite.

## Revisit when

A component needs to render HTML that a consumer supplies as a string. That
needs a Trusted Types policy, which is a new decision.
