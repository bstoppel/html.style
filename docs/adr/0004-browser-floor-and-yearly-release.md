# ADR-0004: Browser floor and yearly release

> Version 0004.2 · Updated 2026-12-28

Consumers need to know which browsers a release supports, and that the answer
will not change under them. The project needs to keep moving with the platform.
This record serves both: a floor that rises every year, and a release that stays
where it is.

## Decision

### The floor

**The browser floor for a year is the last stable release of each browser in
that calendar year.** html.style does not choose it.

- **Browsers:** Chrome, Edge, Firefox, and Safari, desktop and mobile.
- **Source:** the release dates in MDN browser-compat-data. Anyone can compute
  the floor from public data.
- **Where it is stated:** the [feature list for the year](../standards/README.md)
  holds the versions and their dates.

### Baseline

**A feature is Baseline at the floor when every browser at the floor ships it
and turns it on.** Count browsers, not engines: a browser can turn off a feature
that its engine ships, and its users then see a broken page.

html.style may use any feature that is Baseline at the floor. A feature that is
not may still ship under [ADR-0005](0005-features-that-safely-degrade.md). There
are no polyfills.

### The yearly release

- **During the year,** work merges to `main` in small pull requests. The stated
  floor does not move.
- **The lock** is December 31. The last release of the year becomes that year's
  pinned release. The next year starts from it.
- **After the lock,** a pinned release gets only bug fixes.
- **A late release keeps its year.** If the work is not ready on December 31,
  the release ships when it is. Its version and its floor are still those of the
  year it closes. A sound release matters more than the date.
- **The floor text ships in the last release of the year,** because the package
  carries its own documentation. If a browser ships after that release and before
  the year ends, the next year's floor includes it.

### Versions

A version is `{year}.{timestamp}.{patch}`. The year is the release's year. The
timestamp is the Unix time of the publish, in seconds. The patch is `0` until
the lock and counts up for fixes after it.

Every release has a permanent address, `https://html.style/releases/{version}/`,
with the files that a page links to and a ZIP of `dist/`. **The files of a
release never change.** Browsers keep them for a year, so a fix is always a new
release.

The package is `@bstoppel/html.style`:

- **`@bstoppel/html.style@{year}`** installs the newest release of that year. A
  year is a valid version range, so it needs no tag. For the same reason, npm
  refuses a tag named for a year.
- **`@bstoppel/html.style`** installs the `latest` tag: the newest locked year.
  Before the first lock, it is the newest release.

To publish, the maintainer:

1. Runs `npm run release` and `npm test`. Add the year, as in
   `npm run release -- {year}`, for the first release of a year. The script does
   not make a fix for a locked year yet.
2. Merges the pull request. The site then serves the new address.
3. Runs `npm publish`. Once a year has been locked, add `--tag next` for a
   release of the current year, so that `latest` stays on the locked one.

At each later lock, move `latest` to the pinned release:
`npm dist-tag add @bstoppel/html.style@<version> latest`.

## What it costs

The floor is high. A release does not support:

- Devices that cannot install the newest iOS or macOS, because Safari updates
  with the operating system.
- Firefox ESR, which is behind the stable release by design.

A consumer who needs those browsers can stay on an earlier pinned release.

## Alternatives rejected

1. **A floor chosen by the features the project wants.** It ties support to the
   project's taste, and nobody else can predict it.
2. **A number of versions back from the current one.** Browsers release at
   different rates, so the same number means weeks for one and years for
   another.
3. **Counting engines instead of browsers.** People use browsers.
4. **A floor that moves all year.** Consumers could not rely on any release.

## Look at it again when

A browser changes how it releases, so that "last stable release of the year" no
longer names one version.

## Change log

- **0004.2** (2026-12-28): Each release has a permanent address on the site.
  `npm run release` replaces the version and build commands.
- **0004.1** (2026-12-27): First version as a living record. Joins the records
  on the yearly release and on the browser floor. The floor versions moved to
  the feature list for the year. Adds the rule for a late release.
