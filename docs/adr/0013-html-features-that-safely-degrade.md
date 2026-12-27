# HTML features that safely degrade

> Decision record. Issue: none yet.
> Evidence: [html-a11y.md](../research/baseline-2026/html-a11y.md), section 3,
> [media.md](../research/baseline-2026/media.md), and
> [hidden-until-found.md](../research/hidden-until-found.md) (tested in
> Chromium 161, Firefox 162, and WebKit 27.2). Specification: WHATWG
> HTML, the "invalid value default" of each enumerated attribute.
> Status: Accepted.

[ADR-0011](0011-graceful-degradation-enhancements.md) lets a CSS feature ship
before it is Baseline when a browser without it renders today's page. CSS has
one failure behavior: the browser drops what it does not parse. HTML has
several, and one of them is not safe. This record gives HTML its own test.

## Decision

An HTML element, attribute, attribute value, or `<head>` feature that is not
Baseline at the floor may ship when ADR-0011 rules 2 to 4 hold and this test
holds:

**A browser without the feature renders the page as it is today, including
the accessibility tree.** The behavior of that browser decides it:

| What the browser does not know | What it does | Qualifies? |
|---|---|---|
| An attribute | Ignores it | Yes |
| A value of a known enumerated attribute | Uses the attribute's **invalid value default** from the specification | Only if that default is the state html.style ships today. Check each value |
| An element name with no hyphen | Creates an `HTMLUnknownElement` that renders inline with its children. Inside `<select>`, an older parser drops the tag and keeps the text | No, unless that rendering is today's page |
| A `<script type>` or a `<link rel>` | Treats the script as a data block; ignores the link | Yes |
| A format in a `<source type>` list (`<picture>`, `<video>`, `<audio>`) | Skips to the next `<source>`, then to the fallback `<img>` or content | Yes, by **negotiation**, if every browser at the floor supports the last entry |

**Check the value, not the attribute.** The second row is where HTML differs
from CSS:

- `hidden="until-found"` falls back to the Hidden state. That is today's page,
  so it qualifies.
- `popover="hint"` falls back to the Manual state, which has no light dismiss
  and no Escape. That is not today's page, so it did not qualify. This is why
  `hs-tooltip` waited for the floor.
- `command` with an unknown keyword takes the Unknown state, and the button
  does nothing. It does not qualify unless doing nothing is today's behavior.

**Do not rely on a default that a new attribute changes.** A `<button>` with
`commandfor` and no `type` does not submit in the current specification, but
a browser without invokers treats it as a submit button inside a `<form>`.
Always write the value you mean, for example `type="button"`.

**Rule 3 for file formats** is ADR-0011's: a format qualifies when an ISO,
W3C, or IETF standard defines it, or when IANA registers its media type.

## What it admits

- `hidden="until-found"` on inactive `hs-tabs` panels, so find-in-page
  reaches them. Supporting browsers render the panel box with
  `content-visibility: hidden`, so the panels' padding and `tabindex` need
  the changes listed in `html-a11y.md`.
- Speculation rules (`<script type="speculationrules">`) for `prefetch` in the
  starter. A browser without them treats the script as data.
- `sizes="auto"` on lazy images, and newer image formats inside `<picture>`
  with a JPEG, PNG, or WebP last.

It still excludes customizable `<select>` content (the older parser strips it)
and any attribute that fails rule 3, such as `interestfor`, reference target,
`focusgroup`, and `<input switch>`.

## What this changes

- The feature list for each year can mark HTML rows `Enhancement`.
- The components keep using only Baseline HTML until a change cites this
  record.

## Revisit when

The HTML parser changes for an element html.style uses, so that an older
browser builds a different tree from the same markup. The customizable
`<select>` parser is the first known case.
