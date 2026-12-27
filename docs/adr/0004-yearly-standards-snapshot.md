# Yearly standards snapshot

> Decision record for [#61](https://github.com/bstoppel/html.style/issues/61).
> Status: Accepted. The floor criterion is replaced by
> [ADR-0012](0012-floor-is-last-release-of-year.md).

CLAUDE.md states the browser floor — currently "2026 Baseline" — as a fixed
fact. Nothing says what happens in 2027, or any year after: whether the floor
ever moves again, who decides, when, or how a consumer finds out. That gap
was part of what blocked #60: publishing to npm commits the project to a
versioning and deprecation policy it didn't have.

## Decision

The floor is reviewed once a year and re-set every December 31.

**During the year**, development stays trunk-based, as everywhere else in
this project. Code that raises the floor merges to `main` through ordinary
small PRs; nothing structural blocks it. What doesn't move mid-year is the
*stated* floor — the CLAUDE.md heading, the no-polyfill boundary, and the
published baseline. Releases during the year are versioned
`{year}.{timestamp}.0` (year as major, the Unix epoch second of publish as
minor, patch fixed at `0`) and published under an npm dist-tag named for the
year, so `2026` always resolves to the newest 2026 publish. Epoch seconds
avoid the leading-zero restriction plain semver numeric identifiers carry.

**The lock** is nothing more than December 31 arriving. Whatever was most
recently published under that year's tag is the snapshot — the stated floor
catches up to it, and CLAUDE.md's baseline section is updated to match. No
separate action moves the tag; it simply stops advancing once nothing new is
published under it.

**Bug fixes found after lock** patch the frozen timestamp:
`{year}.{final-timestamp}.1`, `.2`, and so on. The year and the timestamp
stay fixed; only the patch slot is live.

**The criterion for what moves the floor** is not a version-count offset.
CLAUDE.md already rules that out for *describing* the floor ("current - 4"
means something different in Chrome, which ships every four weeks, than in
Safari, which ships once a year) and the same reasoning applies to *setting*
it. Each year names a specific feature that has newly reached Baseline and
sets the floor there — the method that picked full Relative Color Syntax
support for 2026. Favor Newly Available over waiting for the two-year Widely
Available mark: the point is to move with the platform, not trail it.

**Baseline here means three independent engines, not three browsers.**
Chrome and Edge both run Blink and V8; they are one data point, not two.
The actual count is Blink/V8, WebKit/JavaScriptCore, and Gecko/SpiderMonkey
— rendering and script engine together, since a JS-syntax feature depends
on the latter as much as a CSS feature depends on the former. A feature
shipped in every Chromium browser plus Safari is still only two engines;
it does not qualify until Firefox ships it too.

**If no feature qualifies in a given year**, the floor holds. The year still
cuts a tag on schedule, for timeline consistency, but its stated baseline
carries over unchanged from the year before.

**`npm install html.style` with no tag** resolves to the most recently
*locked* year, not the current year's rolling line. A first-time installer
gets a frozen, complete baseline rather than a still-in-progress one — the
current year's releases are explicitly the experimentation-and-bug-fix line
until it locks. Anyone who wants the current year's motion asks for it by
tag (`html.style@2026`). This wasn't explicit in the conversation that
produced the rest of this record; flagged here as the default and open to
being overridden.

**Finding next year's candidate features** is manual today. A future scanner
against the `web-features` dataset — the same data MDN's and caniuse's
Baseline badges draw from — should surface qualifying features automatically
instead of requiring research from scratch each December. Tracked as
follow-up work, not a blocker on this decision.

## Amendment, 12/24/2026: the npm mechanics

Preparing the first lock showed that two parts of the decision above cannot
work on npm as written. The cadence, the lock date, and the criterion are
unchanged. Only the npm mechanics change, so this note amends the record in
place.

**A dist-tag cannot be named for the year.** npm refuses a dist-tag that is a
valid semver range, and `2026` is one. `npm publish --tag 2026` fails. The
range does the job by itself: `@bstoppel/html.style@2026` resolves to
`>=2026.0.0 <2027.0.0-0`, which is the newest 2026 publish. No tag is needed.

**The package name is `@bstoppel/html.style`.** npm compares new names with
punctuation removed, so `html.style` collides with the existing `html-style`
package. Read `html.style` in the text above as the scoped name.

**The default install needs one command at each lock.** By default each publish
moves the `latest` tag. For the 2026 line this is correct: no earlier year is
locked, so the newest 2026 publish is the right default. From 2027:

1. Publish each release of the current year with `--tag next`, so that
   `latest` stays on the locked year.
2. Publish a patch to the locked year, such as `2026.<final>.1`, with no tag.
   It moves `latest`, which is correct.
3. At the lock, move `latest` to the last publish of the year:
   `npm dist-tag add @bstoppel/html.style@<version> latest`.

**The stated floor ships in the last publish of the year.** The package carries
its own documentation, so the pinned release must state its own floor. The
floor text therefore changes in the final PRs before the lock, not on
December 31.

**The 2026 floor** was first set at Chrome 157, Firefox 162, and Safari 27.3.
These features set it, and each became Baseline in December 2026: anchor
positioning (Chrome 157, Firefox 162), `<dialog closedby>` (Safari 27.3), and
`popover="hint"` (Safari 27.3). The floor deleted the script fallback for each
one. [ADR-0012](0012-floor-is-last-release-of-year.md) then replaced this
criterion and moved the floor to Chrome and Edge 159, Firefox 162, and Safari
27.3, the last stable release of each browser in 2026.
[docs/standards/2026.md](../standards/2026.md) (first published as docs/research/browser-landings-2026.md)
has the data.

**To publish a release**, the maintainer runs:

1. `npm version "$(date +%Y).$(date +%s).0" --no-git-tag-version`
2. `npm run build && npm test`
3. `npm publish`, with `--tag next` from 2027 as step 1 of the previous list says.

## What this changes

CLAUDE.md's "Browser Support" section gains a stated process (this record,
linked) instead of reading as a one-time fact. `package.json`'s version
moves off semver onto the scheme above. #60's npm-publish blocker is
resolved on the versioning question; the `website/` question is untouched.

## Revisit when

Never, in the sense that matters: this record *is* the yearly revisit
mechanism, not an instance of it. A future change to the cadence, the lock
date, or the criterion is itself a new decision record, not an edit to this
one.
