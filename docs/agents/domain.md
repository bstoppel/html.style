# Domain Docs

How the engineering skills should consume this repo's domain documentation when exploring the codebase.

## Before exploring, read these

- **`GLOSSARY.md`** at the repo root.
- **`docs/adr/`**: read the ADRs that touch the area you're about to work in. The index is `docs/adr/README.md`.

If any of these files don't exist, **proceed silently**. Don't flag their absence; don't suggest creating them upfront. The `/domain-modeling` skill (reached via `/grill-with-docs` and `/improve-codebase-architecture`) creates them lazily when terms or decisions actually get resolved.

## Layout

Single-context: one `GLOSSARY.md` at the repo root and one `docs/adr/` directory. There are no per-context glossaries or ADR directories.

## Changing or adding an ADR

ADRs are living documents. [ADR-0001](../adr/0001-living-decision-records.md) has the rules:

- **To change a decision,** edit its record in place, raise its version and date, and add a change log line. Do not write a record that supersedes it.
- **Add a record** only for a decision that outlasts any release and does not fit an existing one. Number it after the highest number ever used, and add a row to `docs/adr/README.md`.
- **Do not** write a record for one platform feature, or put a year or browser version in one. Those go in `docs/standards/<year>.md`.

`npm run docs:check` verifies the format. Register `GLOSSARY.md` in the `DOCS` array in `check-docs.js` when it is first created.

## Use the glossary's vocabulary

When your output names a domain concept (in an issue title, a refactor proposal, a hypothesis, a test name), use the term as defined in `GLOSSARY.md`. Don't drift to synonyms the glossary explicitly avoids.

If the concept you need isn't in the glossary yet, that's a signal: either you're inventing language the project doesn't use (reconsider) or there's a real gap (note it for `/domain-modeling`).

## Flag ADR conflicts

If your output contradicts an existing ADR, surface it explicitly rather than silently overriding:

> _Contradicts ADR-0003 (every value can be overridden), but worth reopening because…_
