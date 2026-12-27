# Architecture Decision Records

The decisions that shape html.style, as they stand today. Each record is edited
in place when its decision changes, and carries a version, an update date, and a
change log. [ADR-0001](0001-living-decision-records.md) has the rules.

| ADR | Decides |
|---|---|
| [0001](0001-living-decision-records.md) | How decisions are recorded, and what does not belong in a record |
| [0002](0002-component-model.md) | How components are built, and when one earns its own element |
| [0003](0003-overridable-design-system.md) | That every value can be overridden without a build step or script |
| [0004](0004-browser-floor-and-yearly-release.md) | Which browsers a release supports, and how a year is released |
| [0005](0005-features-that-safely-degrade.md) | When a feature may ship before every browser has it |
| [0006](0006-strict-csp-and-trusted-types.md) | That everything shipped works under a strict security policy |

Decisions about one platform feature are in the
[feature list for the year](../standards/README.md).
