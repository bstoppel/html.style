# ADR-0001: Living decision records

> Version 0001.1 · Updated 2026-12-27

A record is useful only while it is true. When a project replaces old records
with new ones, a reader has to follow a chain of them to learn what holds now.

## Decision

**An ADR states what is true today.** When a decision changes, edit its record
in place. Never write a second record that replaces the first.

### What belongs in an ADR

A decision that keeps the project aligned with its [mission](../mission.md) and
outlasts any single release: how components are built, what may ship, what a
consumer can rely on.

### What does not

- **One platform feature.** The rules in [ADR-0004](0004-browser-floor-and-yearly-release.md)
  and [ADR-0005](0005-features-that-safely-degrade.md) decide whether to use it.
  The [feature list for the year](../standards/README.md) records the outcome
  and the reason.
- **How something works.** That goes in the documentation for the thing itself.
- **Anything tied to a date.** No years, browser versions, support tables, or
  counts that change with the code. They go in the feature list for the year.

### Shape

- **Header:** the title with the ADR number, then the version and update date.
- **Body:** the context, the decision, the alternatives rejected and why, and
  what would make the project look at it again.
- **Change log:** one line per version, newest first, saying what changed and
  why. This is the only other place a date appears.

### Versions

The first version of ADR-0001 is 0001.1, the next is 0001.2. Raise the version
when the meaning changes. A typo or a broken link needs no new version.

Refer to a record by its number alone, as ADR-0001. The version is for the
reader of the record, not for links to it.

### History

- When a decision reverses, move the old choice to "Alternatives rejected" and
  say in the change log what evidence changed it.
- The pull request that changes a record explains the change in full.
- Numbers are permanent. Never renumber a record or use its number again.

`npm run docs:check` verifies the header, the change log, the index, and that no
year or browser version appears in the body.

## Alternatives rejected

1. **Records that never change and are superseded by later ones.** This is the
   common practice. It keeps every old argument, but the reader has to work out
   which parts still hold. Git already keeps the old text.
2. **A record for each platform feature.** Features arrive all year. Their
   records bury the few decisions that shape the project.
3. **A wiki, or issue threads.** Neither is reviewed with the code it
   describes.

## Look at it again when

Readers often need an old version of a record, and Git history does not serve
them.

## Change log

- **0001.1** (2026-12-27): First version as a living record. The earlier records
  were merged, corrected, and renumbered. That renumbering is the one exception
  to the rule that numbers are permanent.
