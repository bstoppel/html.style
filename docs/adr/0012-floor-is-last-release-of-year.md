# The browser floor is the last release of the year

> Decision record. Issue: none yet.
> Evidence: MDN browser-compat-data 8.1.14 (2026-12-17), `browsers.*.releases`.
> Status: Accepted. Replaces the floor criterion in
> [ADR-0004](0004-yearly-standards-snapshot.md). The rest of ADR-0004 stands.

ADR-0004 sets the floor each year by naming a feature that newly reached
Baseline, and holds the floor in a year when no feature qualifies. For 2026
that gave Chrome 157, Firefox 162, and Safari 27.3, the versions where anchor
positioning, `<dialog closedby>`, and `popover="hint"` reached Baseline.

This ties the floor to the features html.style happens to want. The maintainer
decided that the floor is not html.style's choice: browsers move every year,
and html.style follows them.

## Decision

**The browser floor for a year is the last stable release of each browser in
that calendar year.** html.style does not choose it.

- **Browsers:** Chrome, Edge, Firefox, and Safari, desktop and mobile.
- **Source:** the `release_date` of each stable release in MDN
  browser-compat-data, read when the final PRs of the year are prepared.
  ADR-0004's amendment already moves the stated floor into those PRs.
- **A release after that read:** if a browser ships a stable release after
  the final publish but before December 31, the next year's floor includes
  it. The pinned release does not change after it ships.
- **The floor always moves.** ADR-0004's rule "if no feature qualifies, the
  floor holds" no longer applies.

**Baseline at the floor means every browser at the floor ships the feature
and turns it on.** This replaces ADR-0004's "three independent engines, not
three browsers". Engines still matter for counting how widely a feature is
implemented, but visitors use browsers, and a browser can turn off what its
engine ships. Edge turns off JPEG XL, which Blink ships. Under the engine
count, JPEG XL would be Baseline, and an Edge visitor would see a broken
image. web-features computes Baseline the same way, per browser.

Inside that floor, html.style uses the features that are Baseline at the floor,
plus the features that safely degrade
([ADR-0011](0011-graceful-degradation-enhancements.md)). The feature list for
the year records each choice.

## The 2026 floor

| Browser | Last 2026 release | Date | Before this record |
|---|---|---|---|
| Chrome, Chrome Android | 159 | 12/08/2026 | 157 |
| Edge | 159 | 12/10/2026 | 157 |
| Firefox, Firefox Android | 162 | 12/08/2026 | 162 |
| Safari, Safari iOS | 27.3 | 12/14/2026 | 27.3 |

The next stable releases are dated in 2027: Chrome 160 on 01/05/2027 and
Firefox 163 on 01/12/2027. Safari 27.4 is in beta with no date. If it ships
before the final publish, it becomes the 2026 floor for Safari.

## Consequences

- **The floor is predictable.** Anyone can compute it from public data
  without reading this project's decisions. That fits mission principle 2.
- **The floor is high.** It is the newest stable version of each browser on
  the last day of the year. A pinned release supports nothing older:
  - Safari updates with the operating system. Devices that cannot install the
    newest iOS or macOS stay below the floor.
  - Firefox ESR lags the stable channel by design. Organizations on ESR stay
    below the floor.

  A consumer who needs those browsers stays on an earlier pinned release.
  ADR-0004 already keeps each year's release installable by its year.
- **Features that safely degrade matter more.** Under a high floor, most new
  code is Baseline. A feature still missing from one engine at the end of a
  year must meet ADR-0011, or wait.

## What this changes

- Mission principle 6 states this criterion. The maintainer wrote it.
- CLAUDE.md's "Browser Support" section states the 2026 floor as Chrome and
  Edge 159, Firefox 162, and Safari 27.3, with this record as the reason.
- ADR-0004 keeps its cadence, lock date, versioning, and npm mechanics. Its
  "criterion for what moves the floor", "Baseline here means three
  independent engines", and "If no feature qualifies" paragraphs are replaced
  by this record.

## Revisit when

A browser changes its release model so that "last stable release of the
year" no longer names one version, for example a browser that ships no
numbered releases.
