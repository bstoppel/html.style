# Enhancements that degrade to today's page

> Decision record. Issue: none yet.
> Evidence: [typography research note](../research/typography-platform-features.md),
> section 4 (MDN browser-compat-data at `7944de4`, 2026-12-25), and the
> non-Baseline table in [browser-landings-2026.md](../research/browser-landings-2026.md).
> Floor: Chrome and Edge 159, Firefox 162, Safari 27.3 (ADR-0012).
> Status: Accepted. The maintainer updated mission principle 6 to match.
> Amended 12/26/2026: rule 1 covers the accessibility tree and names
> negotiation; rule 3 covers file formats; prefixed properties are not
> allowed. HTML and JavaScript have their own records:
> [ADR-0013](0013-html-features-that-safely-degrade.md) and
> [ADR-0014](0014-javascript-features-that-safely-degrade.md).

Mission principle 6 says the floor rises once a year, to features that newly
reached Baseline in all three engines ([ADR-0004](0004-yearly-standards-snapshot.md)).
Read strictly, a feature that one engine lacks cannot ship at all.

The project has not worked that way. Four times it shipped, or approved, a
feature that an engine at the floor of the time lacked, because that engine
ignores it:

| Where | Feature | Missing when decided | What the engine without it does |
|---|---|---|---|
| [ADR-0008](0008-view-transitions.md) | `@view-transition` | Firefox | Ignores the at-rule and navigates as before |
| [ADR-0010](0010-container-style-queries.md) | `@container style()` | Firefox | Drops the block because the prelude does not parse |
| `src/css/html.style.css:403` | `text-wrap: pretty` | Firefox (still missing at 162) | Uses normal line breaks |
| `src/css/html.style.css:150` | `ui-monospace` | Chrome, Firefox (still missing) | Uses the next family in the stack |

ADR-0008 states the rule in passing: one engine behind "is enough to
disqualify a hard dependency, but not enough to disqualify a feature-detected
enhancement." This record writes that rule down once, so each feature is not
argued from scratch and the mission does not contradict what ships.

## Decision

A feature that is not Baseline at the floor may ship as an **enhancement** when
all four of these hold. The mission calls such a feature one that *safely
degrades*.

1. **A browser without the feature renders the page as it is today.** "The
   page" includes the accessibility tree. A feature whose absence loses a
   role, a state, or an accessible name does not qualify, even when the page
   looks the same. Four mechanisms qualify:
   - The browser ignores the declaration or at-rule.
   - A positive `@supports (...)` guard wraps the enhancement.
   - An earlier declaration falls back through the cascade:
     `margin-block: 0.5em; margin-block: 1cap;`. This works only for a
     declaration that the browser rejects at parse time.
   - **Negotiation.** The page lists more than one resource, and the browser
     uses the first one it supports: an `@font-face` `src` list with
     `tech()` or `format()`, a `font-family` stack, or `image-set()` with
     `type()`. The last entry must be one that every browser at the floor
     supports.
2. **Nothing is built to stand in for the feature.** No polyfill, no
   JavaScript fallback, and no `@supports not (...)` block that re-creates the
   effect another way. The fallback is the existing styles, never new code.
3. **The feature is on the standards track and ships in at least one
   browser.** In MDN browser-compat-data that means `standard_track: true`,
   `deprecated: false`, and support with no prefix and no flag. A machine can
   check this without reading a spec. For a file format (image, font, audio,
   or video), BCD's flag does not apply: it marks JPEG XL and ICO
   `standard_track: false`. A format qualifies when an ISO, W3C, or IETF
   standard defines it, or when IANA registers its media type.
4. **The feature list for the year marks each enhancement separately** from
   the Baseline features, with the reason it was adopted or skipped. A
   consumer can see what renders the same everywhere and what does not. These
   choices go in the list, not in decision records: each one expires when the
   floor catches up.

Rule 1 is the test. Rule 2 keeps it cheap: when the floor catches up, delete
the guard and keep what it wrapped. If an engine renames or drops the feature,
it stops applying and the page returns to today's rendering. Nothing breaks
either way (principle 7).

**Prefixed properties are not allowed.** html.style writes no vendor-prefixed
property or value, not even as an alias next to the standard one. A feature
that a browser at the floor supports only with a prefix is not Baseline, and
it fails rule 3. This keeps one rule that an agent can check with a search.

**`@supports` is allowed.** It is CSS, runs no script, and replaces nothing.
A positive guard also marks enhancement code so that a search finds it, which
fits principle 2. The limit is on what the unsupported engine gets (rule 2),
not on the syntax.

**Allowed does not mean wanted.** A feature must still solve a problem the
project has. ADR-0010 found no use for style queries and shipped nothing.
This rule removes one reason to refuse a feature. It adds no reason to adopt
one.

## What it admits

Examples still short of an engine at the 2026 floor:

- **Ignored, with no visible difference or a cosmetic one:** `text-wrap: pretty`,
  the `ui-*` font families in a stack, `hanging-punctuation`,
  `font-variant-emoji`, `corner-shape`, gap decorations, and color fonts served
  per engine with `src: url() tech(color-COLRv1)`.
- **Qualifies because the engine drops the block:** container scroll-state
  queries.

It still excludes:

- `initial-letter` with a sized fallback for older engines. The fallback is
  new code built for the feature (rule 2).
- Prefixed-only features (rule 3).
- `@function` and `if()` in a custom property. A custom property accepts any
  value when the browser parses it, so an unsupported function only fails at
  computed-value time. The earlier declaration has already lost the cascade,
  and the property becomes invalid: in Firefox, fills built from the token
  turn transparent. A cascade fallback only works for a declaration that the
  engine rejects at parse time (rule 1).
- Any feature whose absence leaves a component broken rather than unchanged
  (rule 1). Anchor positioning was this case before the 2026 floor: without
  it, a popover had no position, which is why ADR-0005 carried a script
  fallback. That fallback is the kind of code rule 2 forbids.

The layout-changing typography features the research note flagged (`text-box`,
the root font units, the `@font-face` metric overrides) are Baseline at the
2026 floor and need no rule.

## Shadow-DOM components

The rule holds inside a shadow root as written. A consumer cannot see or
override guarded code there, but an engine without the feature still gets
today's component, and rule 1 asks for nothing more. Every enhancement inside
a component is listed in rule 4's release list in the same way.

## HTML and JavaScript

This record covers CSS. CSS has one failure behavior: a browser drops what it
does not parse. HTML and JavaScript fail in other ways, so each has its own
record: [ADR-0013](0013-html-features-that-safely-degrade.md) for HTML and
[ADR-0014](0014-javascript-features-that-safely-degrade.md) for JavaScript.
Both use rules 2 to 4 of this record and replace rule 1 with their own test.

## What this changes

- Mission principle 6, the vision, and the "How to know it works" check
  include features that safely degrade. Done with this record.
- CLAUDE.md's "Browser Fallbacks" section ("Do NOT add extensive @supports
  blocks") is reworded to permit positive guards under this record.
- ADR-0004's yearly process gains a step: list the year's enhancements, and
  move each one that reached Baseline into the Baseline list.
- `text-wrap: pretty` and `ui-monospace` become the first listed enhancements.

## Revisit when

An enhancement that met rule 1 is found to break the page in an engine that
lacks it. That would show the test is too weak to rely on.
