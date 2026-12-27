# ADR-0005: Features that safely degrade

> Version 0005.1 · Updated 2026-12-27

Some features are worth using before every browser has them, because a browser
without them loses nothing. Others break the page. This record tells them apart,
so that no feature has to be argued from the beginning.

## Decision

A feature that is not Baseline at the floor
([ADR-0004](0004-browser-floor-and-yearly-release.md)) may ship as an
**enhancement** when all four rules hold. The mission calls this *safely
degrades*.

1. **A browser without the feature shows the page as it was before.** "The page"
   includes the accessibility tree. If the missing feature loses a role, a
   state, or an accessible name, it fails, even when the page looks the same.
2. **Nothing is built to stand in for it.** No polyfill, no script fallback, and
   no `@supports not (...)` block that recreates the effect. The fallback is
   what the page already does.
3. **It is on the standards track and ships in at least one browser,** with no
   prefix and no flag. MDN browser-compat-data answers this. A file format
   qualifies when ISO, the W3C, or the IETF defines it, or when IANA registers
   its media type.
4. **The [feature list for the year](../standards/README.md) marks it as an
   enhancement,** with the reason. A consumer can then see what looks the same
   everywhere and what does not.

When the floor catches up, delete the guard and keep what it wrapped.

**Allowed does not mean wanted.** A feature must still solve a problem or show
something worth showing.

**No vendor prefixes,** not even beside the standard property.

The rules are the same inside a shadow root.

### How rule 1 works in CSS

A browser drops what it cannot parse. These qualify:

- **Ignored:** the browser skips the declaration or at-rule.
- **Guarded:** a positive `@supports (...)` wraps the enhancement.
- **Cascade:** an earlier declaration applies when the browser rejects the later
  one while parsing.
- **Negotiated:** the page lists several resources and the browser uses the
  first it supports, as in `src` in `@font-face`, `font-family`, or
  `image-set()`. The last entry must work in every browser at the floor.

**A custom property accepts any value.** A browser does not reject an unknown
function there. It fails later, after the earlier declaration has already lost,
and the property becomes invalid. A new function inside a token therefore does
not qualify.

### How rule 1 works in HTML

| What the browser does not know | What it does | Qualifies? |
|---|---|---|
| An attribute | Ignores it | Yes |
| A value of a known attribute | Uses the *invalid value default* from the specification | Only if that default is how the page behaves today |
| An element name | Renders its children inline. Some parsers drop the tag | Only if that is how the page looks today |
| A `<script type>` or a `<link rel>` | Treats the script as data, or ignores the link | Yes |
| A format in `<source type>` | Tries the next one | Yes, if the last one works in every browser at the floor |

**Check the value, not only the attribute.** An unknown `hidden` value still
hides the element, so `hidden="until-found"` qualifies. An unknown `popover`
value falls back to `manual`, which does not close on Escape or an outside
click, so a new value of `popover` does not.

**Write the value you mean** when a new attribute changes a default. For
example, give a `<button>` its `type`.

### How rule 1 works in JavaScript

- **New syntax must be Baseline.** There are no exceptions. A syntax error stops
  the whole file, so no guard can help. The build targets the floor.
- **A new API needs a guard with no `else`.** Setting an unknown property is
  harmless. Calling a missing method throws, so use an optional call:
  `el.method?.()`.
- **An `else` is allowed only when it is the code that ships today.** A test must
  run that path with the API deleted.
- **One failed enhancement must not stop another,** or any component.
- **A security feature never qualifies.** Its fallback is the hole it closes.

## Alternatives rejected

1. **Wait until every browser has a feature.** Simple, but it holds back changes
   that cost nobody anything, and showing new features is the mission.
2. **Decide each feature on its own.** The same argument would be repeated for
   each one.
3. **Allow fallbacks written for the feature.** They stay long after they are
   needed.

## Look at it again when

An enhancement that met rule 1 breaks a page in a browser that lacks it.

## Change log

- **0005.1** (2026-12-27): First version as a living record. Joins the records
  for CSS, HTML, and JavaScript. The rules are unchanged. Lists of the features
  that qualified moved to the feature list for the year.
