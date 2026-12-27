# 2026 baseline proposals: HTML elements, attributes, and accessibility

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

Area: HTML elements and attributes, ARIA, ElementInternals ARIA reflection,
form-associated custom elements, `hidden=until-found`, invokers, `closedby`,
popover values, customizable `<select>`, heading offset, reference target.

Floor: Chrome/Edge 159, Firefox 162, Safari 27.3 (ADR-0004). Previous: Chrome 157.

Data: MDN BCD 8.1.14 (2026-12-17) and web-features 3.51.0. "First clean
version" means no flag, no prefix, no alternative name, not removed. A `*`
marks `partial_implementation`. Fallback behavior cites the WHATWG HTML spec.
Script: `/private/tmp/claude-501/s/698379469220/scratchpad/agents-scripts/html_a11y_bcd.py`.

## 1. Newly Baseline at C159 vs C157

I scanned every `html.*` and `api.*` key, and the `css.selectors.*` keys, for
features that are Baseline at C159/F162/S27.3 but not at C157/F162/S27.3.
**No key in this area moves.** The whole list of keys that move:

| Feature | BCD key | Versions | Fit | Proposal |
|---|---|---|---|---|
| Media state pseudo-classes (`:playing`, `:paused`, `:muted`, `:buffering`, `:seeking`, `:stalled`, `:volume-locked`) | `css.selectors.playing` and siblings | C158 F150 S15.4 | Media styling. Not this area | Pass to the media agent |
| Global Privacy Control | `api.Navigator.globalPrivacyControl` | C159 F120 S27.3 | Already used in `src/js/html.style.js` | No change. JavaScript agent |
| WebTransport members | `api.WebTransport*` | C158/159 | None | Skip |

**Judgment:** For HTML and accessibility, the move from C157 to C159 changes
nothing. Everything below was already Baseline at C157, or is still not
Baseline at C159.

## 2. Already Baseline but not used, worth adopting

| # | Feature | BCD key, versions | Real need in this repo | Proposal |
|---|---|---|---|---|
| 2.1 | Invoker commands (`command`, `commandfor`) | `html.elements.button.command`, `html.elements.button.commandfor`, `api.CommandEvent`: C135 F144 S26.2. web-features `invoker-commands` Baseline 12/12/2025 | `src/examples.html:715` opens the native dialog with `onclick="…showModal()"`. Lines 722 and 723 close it with `onclick="…close()"`. The showcase teaches inline script for something HTML now does | **Adopt.** Use `<button type="button" commandfor="demo-dialog" command="show-modal">` and `command="close"`. Add `closedby="any"` so the demo needs no script. `DialogEnhancements` then skips it (`src/js/html.style.js:206`) |
| 2.2 | Invokers and `<hs-dialog>` | Same keys | `hs-dialog.js:11-13` says a modal needs `showModal()` "so there is no declarative way to open one". That is no longer true for a bare `<dialog>`. But a built-in command cannot target `<hs-dialog>`: the spec returns before it fires `command` when the target is neither a popover nor an element with command steps. Only a custom `--name` command reaches the host | **Adopt** the comment fix (section 4). **Later:** let `hs-dialog` handle `command` events for `--open` and `--close`. That is new public API (ADR-0002), so decide it in spike [#87](https://github.com/bstoppel/html.style/issues/87) |
| 2.3 | ARIA element reflection, used to name a dialog | `api.Element.ariaLabelledByElements`: C135 F136 S16.4 | `hs-dialog` creates a `<dialog>` with no accessible name (`hs-dialog.js:52-56`), so screen readers announce "dialog" with no title. The bare dialog at `src/examples.html:718` has the same gap | **Adopt.** In `connectedCallback`, if the consumer set no `aria-label` or `aria-labelledby`, set `dialog.ariaLabelledByElements = [first h1–h6]`. This needs no generated ids. For `examples.html:718`, add `aria-labelledby` by hand |
| 2.4 | ARIA element reflection, used to forward an outside `<label>` into a shadow control | `api.Element.ariaLabelledByElements` C135 F136 S16.4; `api.ElementInternals.labels` C77 F98 S16.4 | `hs-combobox` names its inner `<input>` only through its own `label` attribute (`hs-combobox.js:396`). `<label for="city">City</label><hs-combobox id="city">` labels the host, but the focusable inner input (`:398`) stays unnamed. The reference points outward, from the shadow tree to the document, and that direction is valid | **Adopt.** When `label` is absent, set `input.ariaLabelledByElements = [...this.#internals.labels]`. Cover it with an accessibility-tree test ([#120](https://github.com/bstoppel/html.style/issues/120)) |
| 2.5 | `autocorrect` | `html.global_attributes.autocorrect`: C153 F136 S14.1. web-features `autocorrect` Baseline 09/11/2026 | The filter input in `hs-combobox` (`:398`) has `autocomplete="off"`. A mobile keyboard can still "correct" a typed city name, and then nothing matches | **Adopt.** Add `autocorrect="off"` and `spellcheck="false"`. Two attributes |
| 2.6 | `ariaNotify()` | `api.Element.ariaNotify`: C141 F150 S27. web-features `arianotify` Baseline 09/14/2026 | `hs-copy` builds a visually hidden `role="status"` span only to announce "Copied" (`hs-copy.js:55-61`, `:98-108`). That is the case `ariaNotify()` exists for. BCD notes: on macOS, VoiceOver can drop the announcement if another accessibility event fires at the same time, and ChromeOS never speaks it | **Later.** Add `hs-copy` to spike [#111](https://github.com/bstoppel/html.style/issues/111) (`hs-toast`). It is the same question, and the toast has the harder live-region case. **Judgment:** `hs-copy` is the better first target, because its text is never visible |
| 2.7 | ElementInternals default roles on light-DOM hosts | `api.ElementInternals.role` C103 F119 S16.4; `api.ElementInternals.ariaLive` C81 F119 S16.4 | CLAUDE.md:239 says "Expose roles and state through `ElementInternals` ARIA reflection, not by copying attributes onto the host". The code does the opposite: `hs-alert.js:47`, `hs-toast.js:93` and `:204-208`, `hs-tooltip.js:75`. Each one guards against overwriting an author's role, which internals do by default | **Later.** **Judgment:** the risk is live regions. Whether every engine and screen reader announces a `role="alert"` or `status` that comes from internals is not proven. Run a manual VoiceOver/NVDA check first. Until then, narrow the CLAUDE.md rule (section 5) so that the code and the docs agree |
| 2.8 | `CustomStateSet`, `:state()` | `api.CustomStateSet` C125 F126 S17.4 | Already tracked | Leave to spike [#119](https://github.com/bstoppel/html.style/issues/119) |
| 2.9 | `CloseWatcher` | `api.CloseWatcher` C126 F149 S27.3 | Already tracked | Leave to spike [#112](https://github.com/bstoppel/html.style/issues/112) (JavaScript agent) |
| 2.10 | `<search>`, `inert`, `requestClose()`, `ToggleEvent.source` | `html.elements.search` C118 F118 S17 and others | No current need | Skip. Allowed is not wanted |

Related accessibility bug, not caused by the floor (**Judgment**, pass to the
JavaScript/CSS agents): `SmoothScroll` (`src/js/html.style.js:167-193`) calls
`preventDefault()` on every in-page link, then `target.focus()`. On targets
with no `tabindex`, such as `#colors` in `examples.html`, `focus()` does
nothing. The hash does not update and `:target` never matches. The sequential
focus starting point also does not move, so the next Tab goes to the next nav
link instead of into the section. `scroll-behavior: smooth` under
`prefers-reduced-motion: no-preference` gives the same result without
JavaScript, and the reset already sets `scroll-behavior` (`html.style.css:863`).

### Known engine bug at the floor (no proposal to work around it)

`html.elements.dialog.closedby`, Firefox note: "Touch events on the backdrop
with `closedby="any"` propagate to elements behind the dialog instead of being
cancelled" ([bug 2022750](https://bugzil.la/2022750)). The note gives no
fixed version, so Firefox 162 is affected. Chrome fixed it in 154. The script
fallback that the floor deleted ran only where `closedby` was missing, and
Firefox has had it since 141. So the bug is not new, but `hs-dialog` sets
`closedBy = 'any'` by default (`hs-dialog.js:83`). On a Firefox touch device,
a tap to dismiss can also activate a link behind the dialog. **Judgment:** list
it in the year's feature list as a known engine bug and test it on a Firefox
Android device. Do not add a workaround: that would be a script fallback.

## 3. Not Baseline: failure-mode evidence for the HTML ADR

"Shows today's page" means ADR-0005 rule 1: an engine without the feature
renders exactly what html.style renders today. "Std track" is the BCD
`standard_track` flag, which is ADR-0005 rule 3.

| Feature | BCD key | Engines shipping | Std track | Behavior in an engine without it | Shows today's page? | Proposal |
|---|---|---|---|---|---|---|
| `hidden="until-found"` and `beforematch` | `html.global_attributes.hidden.until-found`: C102 F148 S26.2\*. `api.Element.beforematch_event`: C102 F139 S26.2. web-features `hidden-until-found`: not Baseline, Safari excluded | Blink and Gecko full. WebKit partial: "does not correctly scroll to the matching text" ([webkit 304174](https://webkit.org/b/304174)) | Yes | `until-found` is an unknown keyword, so the attribute takes its **invalid value default, the Hidden state** (WHATWG §6.1 "The hidden attribute": missing value default *not hidden*, invalid value default *hidden*). The element gets `display: none`, the same as `hidden=""`. `beforematch` never fires | **Yes in the unsupporting engine.** In supporting engines, two things need care. The UA style is `content-visibility: hidden` (Rendering §15.3.1), not `display: none`, so the element's own box renders. In `hs-tabs`, inactive panels would then show their `padding-block-start` (`hs-tabs.js:120-122`), and their `tabindex="0"` (`:243`) would make them empty tab stops | **Later**, until the HTML ADR is accepted (ADR-0005: "Until one is accepted, components use only Baseline HTML"). Then adopt for `hs-tabs`: render `hidden="until-found"` (`:242`), set `tabindex` only on the selected panel, zero the padding on `[hidden]` panels, and select the tab on `beforematch`. Find in page then reaches text in inactive tabs. `hs-accordion` gets the same from `<details>` with no code (`html.elements.details.search_match_opens`, same support) |
| Customizable `<select>` (`appearance: base-select`, `<selectedcontent>`, `::picker(select)`) | `css.properties.appearance.base-select` C135 S27. `html.elements.selectedcontent` C135 S27. web-features `customizable-select`: not Baseline | Blink, WebKit | Yes | CSS: the `appearance` value is invalid, so the declaration is dropped and the native `<select>` keeps the atoms-layer styles (covered by ADR-0005). HTML: `<selectedcontent>` has no hyphen, so it parses as `HTMLUnknownElement`. Under the old "in select" insertion mode, start tags other than `option`, `optgroup`, `hr` and a few more are parse errors and are **ignored, but their text is kept**. A `<button>` or `<img>` inside `<select>` is therefore stripped to text. BCD 8.1.14 has no key for the relaxed select parser. **Unverified:** whether Firefox 162 still uses the old parser | Yes, if every `<option>` has text content. No, if an option carries meaning only in an image or icon | **Skip** for 2026. The atoms layer already styles `<select>`, and `hs-combobox` covers filtering, which this feature does not. Spike [#86](https://github.com/bstoppel/html.style/issues/86) waits on Firefox |
| Heading offset (`headingoffset`, `headingreset`) | `html.global_attributes.headingoffset`: F162 S27.3. web-features `heading-offset`: not Baseline | Gecko, WebKit | Yes | Unknown attribute, ignored. Headings keep their authored level | Yes | **Skip.** No html.style component renders a heading. Consumer headings in `hs-card` and `hs-dialog` are authored at their real level |
| `:heading` / `:heading()` | `css.selectors.heading`: F162 S27 | Gecko, WebKit | Yes | CSS. In Chrome, an unknown selector invalidates the whole rule unless it sits inside `:is()`/`:where()`. Then it matches nothing, so the existing `h1, …, h6` list must stay | Only with the old list kept | **Skip.** It saves nothing while the old list must stay. CSS agent |
| Interest invokers (`interestfor`) | `html.elements.button.interestfor` C142 (web-features `interest-invokers` C149) | Blink | **No** (`experimental: true`) | Unknown attribute, ignored. No hover or focus trigger | Yes, but `hs-tooltip`'s script would have to keep running beside it. That makes two trigger paths in Chrome | **Skip.** It fails rule 3 |
| Reference target (`shadowrootreferencetarget`, `ShadowRoot.referenceTarget`) | `html.elements.template.shadowrootreferencetarget`, `api.ShadowRoot.referenceTarget`: C152 | Blink | **No** | The attribute on `<template>` is ignored. The `attachShadow({ referenceTarget })` option is an unknown dictionary member, which WebIDL ignores without throwing. IDREFs and `<label for>` resolve to the host, which is today's behavior | Yes | **Skip.** It fails rule 3. Item 2.4 fixes the one real case (an outside label on `hs-combobox`) with Baseline element reflection |
| `focusgroup` | `html.global_attributes.focusgroup`: C150 | Blink | **No** | Unknown attribute, ignored. No arrow-key navigation | Only if the script roving tabindex in `hs-tabs` and `hs-menu` stays | **Skip.** It fails rule 3, and adopting it deletes nothing until all three engines ship it. [#123](https://github.com/bstoppel/html.style/issues/123) already plans for that |
| `<input type="checkbox" switch>` | `html.elements.input.switch`: S17.4 | WebKit | **No** (`experimental: true`, no spec URL) | Unknown boolean attribute, ignored. A plain checkbox with checkbox semantics | Visually only if the atoms layer draws the switch in every engine. Semantically it degrades from switch to checkbox | **Skip.** It fails rule 3. `hs-toggle.js:8` ("Safari only") is still true |

### Failure classes for the HTML ADR

The cases above reduce to five behaviors. Write the ADR around these:

1. **Unknown attribute: ignored.** Examples: `headingoffset`, `interestfor`,
   `focusgroup`, `switch`. Before support: `closedby`, `commandfor`,
   `autocorrect`. This is the CSS-like case and safe by construction.
2. **Unknown value of a known enumerated attribute: the invalid value default
   applies, which is a defined but different state.** This is where HTML
   differs from CSS, and the ADR needs a rule for it:
   - `hidden="until-found"` falls back to Hidden. This is safe: it is today's
     page.
   - `popover="hint"` falls back to **Manual** (WHATWG §6.12 "The popover
     attribute": invalid value default *manual*, missing value default *no
     popover*). That is **not** safe: a manual popover has no light dismiss and
     no Escape. That is why `hs-tooltip` waited for the floor instead of
     shipping `hint` as an enhancement. Use it as the counter-example.
   - `command` with an unknown keyword takes the **Unknown** state (missing and
     invalid value default both *unknown*), so the button does nothing.
   - `closedby`: missing and invalid value default are both **Auto**, which
     means close request for a modal and none for a non-modal dialog.
3. **Unknown element without a hyphen becomes `HTMLUnknownElement`.** It
   renders inline with its children. Inside `<select>`, the old parser drops the
   tag and keeps the text.
4. **A new attribute can change the meaning of an old default.** A `<button>`
   with `commandfor` and no `type` does not submit in the current spec. An
   engine without invokers treats the same button inside a `<form>` as a
   submit button. Rule: always write `type="button"`.
5. **Unknown JavaScript dictionary members are ignored**, for example
   `attachShadow({ referenceTarget })`. Unknown methods throw. This belongs in
   the JavaScript ADR.

**Judgment:** the test for HTML is ADR-0005 rule 1, applied to the
**invalid value default** of the attribute, not to the attribute. An
unsupported keyword is safe only if its fallback state is the state html.style
ships today. Class 2 shows that this has to be checked per keyword.

## 4. Leftovers to delete or correct

| File:line | Leftover | Why it is dead | Action |
|---|---|---|---|
| `src/components/hs-dialog.js:11-13` | "Getting a modal requires calling showModal() from JavaScript, so there is no declarative way to open one" | `command="show-modal"` opens a bare `<dialog>` declaratively (invokers, C135 F144 S26.2) | Reword: the `open` attribute gives `hs-dialog` modal state as an attribute. A bare `<dialog>` can open with `commandfor`, but a built-in command cannot target the wrapper |
| `src/components/hs-combobox.js:24-28` | "CSS Anchor Positioning is not available at this project's browser floor anyway — see docs/positioning.md" | Anchor positioning is inside the floor. `position.js:6-7` says so | Delete the clause. **Judgment:** the remaining trade-off ("an `overflow: hidden` ancestor clips the list") could now be fixed with a popover plus `position.js`. Pass to the positioning agent |
| `tests/README.md:155-157` | "Anchor positioning on both paths — the declarative one and the script fallback the browser floor needs" | The script fallback was deleted at the 2026 floor (docs/positioning.md, "Outcome, 12/24/2026") | Reword to the declarative path only |
| `docs/research/browser-landings-2026.md:60-62` | Invoker commands "are above the current floor" | Inside both C157 and C159 | Move them to the Baseline tables |
| `docs/research/browser-landings-2026.md:94` | `hidden="until-found"` row: "C102 F148" | Leaves out Safari 26.2, which ships it as partial (scroll bug) | Add "S26.2 (partial)" |
| Issue [#87](https://github.com/bstoppel/html.style/issues/87) body | "all above this project's floor"; migrate "behind an `@supports` check" | Invokers are inside the floor, and `@supports` cannot test an HTML attribute anyway | Update the spike: no guard needed. Targets are the `examples.html:715-723` demo and a possible `--open`/`--close` on `hs-dialog` |

I found no feature checks (`'x' in HTMLElement.prototype`, `CSS.supports`)
left in `src/` for HTML features. The `closedby` and `hint` fallbacks are
already gone. `tests/components/native-wrappers.spec.js:161` states this.

## 5. Doc changes

| File | Change |
|---|---|
| `CLAUDE.md:238` (Accessibility) | Add: "ARIA element reflection (`ariaLabelledByElements` and the rest, C135 F136 S16.4) lets an element inside a shadow root reference elements outside it, never the reverse. Use it to forward an outside `<label>` (`internals.labels`) to an inner control." |
| `CLAUDE.md:239` | Make the rule match the code, or the code match the rule (2.7). Interim wording: "Shadow components expose role and state through `ElementInternals`. Light-DOM components may set a default `role` attribute but never overwrite one the author set." |
| `CLAUDE.md:68` (Baseline features) | If 2.1 is adopted, add "invoker commands (`command`/`commandfor`)". |
| `CLAUDE.md` (new bullet, Browser Support) | After the HTML ADR is accepted: "A non-Baseline HTML keyword is an enhancement only if its invalid value default is today's state." |
| `README.md:650-656` (hs-dialog) | Add: a bare `<dialog>` opens with `<button type="button" commandfor="id" command="show-modal">` and light-dismisses with `closedby="any"`, no script. `hs-dialog` adds the `open` attribute as modal state, the `hs-open`/`hs-close` events, and a dialog named from its first heading (2.3). |
| `README.md:679-693` (hs-accordion) | Add: find in page opens a closed panel natively. In Safari 26.2 and later it opens the panel but may not scroll to the match. |
| `README.md:490`, `:548` | Still accurate: an IDREF attribute cannot cross a shadow boundary. Optionally add that element reflection reaches outward only, so the tabs and combobox design does not change. |
| `README.md:797-801` | States Chrome 157. The new floor is 159. This is shared with the floor-text agent. |
| Year feature list (ADR-0005 rule 4) | Add the Firefox `closedby` touch bug as a known engine issue. When the HTML ADR is accepted, list `hidden="until-found"` (if adopted) as an enhancement. |
