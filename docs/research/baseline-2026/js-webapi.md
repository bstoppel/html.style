# 2026 baseline: JavaScript language and Web APIs

> **Note:** this report is evidence from 2026-12-26, before the ADRs were
> merged and renumbered. The ADR numbers were updated; see the note in
> [README.md](README.md) for the old numbers. Comments about what an ADR says
> or should change refer to the earlier text.

Area: the component layer (`src/components/`), `src/js/html.style.js`, and the
build target. Accessibility reflection is left to the HTML agent.

- Floor: Chrome/Edge 159, Firefox 162, Safari 27.3, with the same numbers on
  Android and iOS. The floor on main is Chrome 157.
- Data: MDN BCD 8.1.14 (`api.*`, `javascript.*`) and web-features 3.51.0, both
  local. Scripts: `agents-scripts/js_bcd.py`, `js_wf.py`, `esb_target.js`.
- "Baseline" here means every one of the seven browser keys is at or below the
  floor, with no prefix, no flag, and no partial implementation.
- I did not run a browser. Statements about runtime behaviour come from the
  specs, and the ones that need a test before adoption say so.

## 1. Newly Baseline at C159 vs C157

Only two things become Baseline because Chrome moves from 157 to 159. The scan
covered every BCD `api.*` and `javascript.*` key.

| Feature | BCD key | Versions | Fit | Proposal |
|---|---|---|---|---|
| Global Privacy Control | `api.Navigator.globalPrivacyControl` (web-features `gpc`) | C159 F120 S27.3; Android C159 F122 iOS 27.3 | Already read at `src/js/html.style.js:79` | **Adopt, no code change.** The `if` is a value check (the property is a boolean), not a feature check, so it stays. See section 5 for what the branch does. |
| WebTransport stream and send-group members | `api.WebTransportSendStream`, `api.WebTransportReceiveStream`, `api.WebTransportSendGroup`, `api.WebTransport.draining`, and others | C158–159 F114–161 S26.4 | None | **Skip.** A CSS framework has no use for transport APIs. |

`media-pseudos` (C158) is also new, but it is CSS and belongs to the CSS agent.

## 2. Already Baseline, not used, worth adopting

Each row answers a need in the current code. Items that only sound useful are
in the Skip rows.

| Feature | BCD key, versions | Need, file:line | Proposal |
|---|---|---|---|
| Implicit anchor from the popover invoker: `showPopover({ source })` and `popovertarget` | `api.HTMLElement.showPopover.options_source_parameter.implicit_anchor_reference` C133 F147 S26; `api.HTMLButtonElement.popoverTargetElement.implicit_anchor_reference` C133 F147 S26; `css.properties.position-anchor.auto` C127 F147 S26, `.normal` C151 F151 S27 | `tether()` makes an anchor name and writes it as an inline style on the consumer's trigger (`src/components/position.js:136-151`, rule at `:98`). The cleanup then deletes any inline `anchor-name` the consumer had set. With an invoker, the platform supplies the anchor: `position-area` alone resolves against it. | **Adopt.** `hs-tooltip.js:154` calls `this.showPopover({ source: this.#trigger })`. `hs-menu.js:302` and `:364` pass `{ source: this.#trigger }`; `:452` already has `popovertarget`. `tether()` then only sets `--hs-anchor-area` and `data-hs-anchored`, and `position-anchor` goes from `anchorStyles`. Coordinate with the CSS agent. **Verify first:** the keyboard path at `hs-menu.js:364` and the property path at `:302` have no invoker today, so without `source` they would lose their anchor. Also check that `source` adds no duplicate `aria-details` to the tooltip. |
| `CloseWatcher` | `api.CloseWatcher` C126 F149 S27.3 (Baseline 12/14/2026) | `hs-combobox` closes its listbox from a keydown handler for Escape (`hs-combobox.js:330-334`). The Android back gesture is not Escape, so with the list open it closes a surrounding dialog or navigates away. | **Later: spike first.** A watcher made without history-action user activation joins the previous group. One close request then closes the listbox and the surrounding `<dialog>` together, which is what the current handler prevents. The spike needs a test inside `<hs-dialog>` with the list opened by script. |
| `CloseWatcher`, for menus | same | `hs-menu` is an auto popover, so the platform already gives it a close watcher. That covers Escape and the back gesture. | **Skip.** `website/platform-2026.html:115` gives the menu as the use case, which is wrong (section 6). |
| `CloseWatcher`, for `hs-tooltip` | same | `hs-tooltip.js:165-173` keeps its own Escape handler. | **Skip.** The handler is correct and needed. A hint popover shown on focus has no user activation, so its watcher shares a group with an open dialog's watcher. Without the handler, one Escape would close both. |
| `ariaNotify()` | `api.Element.ariaNotify` C141 F150 S27 (Baseline 09/14/2026) | `hs-copy` builds a hidden `role="status"` span only to announce "Copied" (`hs-copy.js:55-62`), then clears it on a timer (`:98-107`). A second copy inside 2 s writes the same text, and many screen readers do not announce unchanged text. | **Adopt.** Use `this.ariaNotify(copied)` in `#confirm()` and delete the span and its clearing code. Keep the `data-copied` timer, because CSS styles it. |
| `ariaNotify()`, for `hs-toast` | same | Toasts written into the region in the initial HTML are not announced: a live region does not read its initial content. A message rendered by the server after a POST is the common case. | **Later.** If `HsToast.connectedCallback` calls `ariaNotify(text, { priority })`, the region's live role must go too (`hs-toast.js:203-209`), or every toast added with `show()` is announced twice. Needs screen-reader testing. `docs/research/browser-landings-2026.md:52` and `website/platform-2026.html:114` describe this as a drop-in, which it is not. |
| CSS `scroll-behavior: smooth`, in place of JS | CSS, Baseline long ago | `SmoothScroll` (`src/js/html.style.js:167-192`) calls `preventDefault()` on every `#` link. As a result the URL hash does not change, `:target` does not match, Back does not return, and `target.focus()` does nothing on an element that cannot take focus. `document.querySelector('#1')` throws `SyntaxError` for an id that starts with a digit. | **Adopt.** Delete `SmoothScroll` and add `html { scroll-behavior: smooth; }` to the reset. The existing reduced-motion block (`html.style.css:852-863`) already sets `scroll-behavior: auto !important` on `*`. This is not a floor item: the native path was always there. |
| Skip: `Navigation API` (`api.Navigation` C102 F147 S26.2), `document.startViewTransition` (C111 F144 S18), `ToggleEvent.source` (C140 F145 S26.5), `dialog.requestClose()` (C134 F139 S18.4), `ElementInternals.states` (C90 F126 S17.4), `AbortSignal` listener teardown, `Temporal`, `using` | — | None in the current code. The primary path is static pages with no router. the former view transitions record already declined same-document transitions. Every listener pair already removes cleanly. | **Skip.** |
| Scoped custom element registries | `api.CustomElementRegistry.CustomElementRegistry` C146 F159 S26; `api.ShadowRoot.customElementRegistry` same | Two copies of html.style on one page. Today, 14 of 19 `define` calls are unguarded (for example `hs-tooltip.js:191` and `hs-dialog.js:132`). Loading both bundles throws `NotSupportedError` at the top level of the module and stops the rest of the bundle. | **Later.** First, guard every `define` the way `hs-toast.js:189` does (cheap, and it fixes the double-load throw). Scoped registries need an entry point that does not auto-define, and no consumer has asked for one. |

## 3. Build target

- `build.js:159` sets `target: 'es2022'` for both bundles. The source is plain
  JS with JSDoc, and no TypeScript is compiled. `tsc` (TypeScript 7.0.2) only
  checks the generated `.d.ts` against `tests/types/tsconfig.json` (target and
  lib `ES2022`).
- I bundled `src/components/index.js` with esbuild 0.28.2 at `es2022`,
  `esnext`, and `['chrome159','edge159','firefox162','safari27.3','ios27.3']`.
  The output is byte-identical in all three: 55,032 B ESM and 54,754 B IIFE,
  with no warnings. Nothing in the source or in Lit 3.3.3 is newer than
  ES2022, and esbuild accepts `safari27.3`.
- **Proposal: Adopt the browser-list target**,
  `['chrome159','edge159','firefox162','safari27.3','ios27.3']`, taken from one
  constant that the yearly lock PR edits.
  **Judgment:** `es2022` is a spec year, not a browser floor. With the browser
  list, esbuild lowers exactly what the floor lacks and leaves the rest alone.
  For example, `using` (`javascript.statements.using`, C134 F141 S27.3) stays
  native at this floor, but `es2022` would add a down-level helper. Today's
  output does not change.
- **Skip** a change to `tests/types/tsconfig.json`. It models a consumer's
  compiler, not ours.
- **Doc conflict:** `CLAUDE.md:170` says "TypeScript for any JS that IS
  required", but the components are `.js` with JSDoc. One of the two needs to
  change. That is the maintainer's call, outside the floor work.

## 4. Not Baseline: failure-mode evidence for the JS ADR

None of these is proposed for 2026. The table shows how each one fails, so the
JS ADR can decide whether "a feature check that skips the enhancement" yields
"today's page, no stand-in code".

| Feature | BCD key, engines | Without support | Minimal guard | Proposal |
|---|---|---|---|---|
| `Element.moveBefore()` | `api.Element.moveBefore`: Blink 133, Gecko 144, no WebKit | Calling it throws `TypeError` (not a function). In a `connectedCallback`, the engine reports the exception, and the element stays half-built. Where it is supported, it still throws `HierarchyRequestError` when the new parent is not connected. `hs-dialog.js:53-57` moves children into a `<dialog>` before the dialog is connected, so both lines would have to be reordered. | `'moveBefore' in Element.prototype ? p.moveBefore(n, null) : p.append(n)`. The `else` branch is today's code, so it must stay tested. | **Later.** It would keep iframe and focus state when `hs-dialog` moves content, but the move happens once, at upgrade. |
| `connectedMoveCallback` | `api.CustomElementRegistry.define.connectedMoveCallback_lifecycle_callback`: Blink 133, Gecko 144 | Silent. The engine never calls it, and disconnect then connect run, as they do today. | None. Defining the method is the whole change. | **Later.** This is the cleanest JS degrade on the list, but nothing moves `hs-*` elements with `moveBefore` yet. |
| `attachShadow({ referenceTarget })` | `api.Element.attachShadow.options_referenceTarget_parameter`: Blink 152 only, `standard_track: false` | Silent. WebIDL ignores an unknown dictionary member. There is no throw and no effect, so a `<label for>` still does not cross the boundary, as today. | None needed. | **Later.** It fails the ADR-0005 rule 3 analogue (not standards track). The HTML agent owns this one. |
| `Element.startViewTransition()` (element-scoped) | `api.Element.startViewTransition`: Blink 147 only | Calling it throws `TypeError`. Reading it returns `undefined`. | `el.startViewTransition ? el.startViewTransition(update) : update()`. The `else` runs the existing update. | **Skip.** the former view transitions record declined same-document transitions in components. |
| `Element.setHTML()`, `Sanitizer` | `api.Element.setHTML`, `api.Sanitizer`: Blink 146, Gecko 148, no WebKit | Calling it throws `TypeError`. The only fallback is `innerHTML`, which is the unsafe behaviour the feature exists to prevent. | `el.setHTML ? el.setHTML(s) : el.innerHTML = s` | **Skip.** This is the counter-example: a security feature cannot degrade safely, because "today's page" is the hole. For `SiteHeader` (`src/js/html.style.js:285-318`, slot `textContent` put into `innerHTML`), build nodes with `textContent` instead. |
| `scheduler.yield()` | `api.Scheduler.yield`: Blink 129, Gecko 142, no WebKit | A bare `scheduler` throws `ReferenceError`. `globalThis.scheduler?.yield?.()` returns `undefined`, and `await undefined` continues with no yield, which is today's behaviour. | `await globalThis.scheduler?.yield?.()`. The optional call is the guard, with no `else` branch. | **Skip.** No long task has been measured. `hs-sortable` sorts synchronously and fast enough. |
| `requestIdleCallback` | `api.Window.requestIdleCallback`: Blink, Gecko, no WebKit | `ReferenceError` or `undefined`. | `window.requestIdleCallback?.(fn) ?? fn()` | **Skip.** No need. |
| `interestfor` / `interestForElement` | `api.HTMLButtonElement.interestForElement`: Blink 142 only, `standard_track: false` | The attribute is ignored and the property is `undefined`. `hs-tooltip` could drop its hover and focus listeners only behind a negative check. | `if (!('interestForElement' in HTMLButtonElement.prototype)) attach()` | **Later.** Not on the standards track. The HTML agent owns this one. |
| `Error.isError` | `javascript.builtins.Error.isError`: Blink 134, Gecko 138, Safari 18.4 partial | `TypeError`. | — | **Skip.** No need. |

### What this shows for the JS ADR

1. **JavaScript fails in three ways, not one.**
   - **Silent:** a property assignment such as `dialog.closedBy = 'any'` makes
     an expando and does nothing. An unknown dictionary member or lifecycle
     callback is ignored.
   - **Falsy:** reading an absent property returns `undefined`.
   - **Throws:** calling an absent method, or naming an absent global.

   Only the third needs a guard. The first two degrade the way CSS does.
2. **Where a throw lands matters.**
   - In a custom-element reaction, the exception is reported and other
     elements carry on.
   - At the top level of a module, a throw stops every component after it in
     the bundle. Evidence: an unguarded duplicate `define`, section 2.
   - In `src/js/html.style.js:269-275`, `init()` runs the enhancements one
     after another. A throw in the first one, such as `localStorage` raising
     `SecurityError` at `:22`, skips `FormEnhancements`, `SmoothScroll`, and
     `DialogEnhancements`.

   **Judgment:** the ADR should require a guarded call never to throw past its
   own enhancement.
3. **A guard with no `else` meets ADR-0005 rule 2 as written.** Examples are
   `obj.method?.()`, `if ('x' in proto) { … }`, and an additive
   `ariaNotify`. **Judgment:** when the new API replaces existing code, the
   `else` branch is today's code. It is not a stand-in, but it is a second path
   that a test must still cover. CSS does not have this cost. The ADR could
   require one test that deletes the API first, for example
   `page.addInitScript(() => delete Element.prototype.moveBefore)`.
4. **A security feature never qualifies.** Its fallback is the defect.

## 5. Leftovers to delete

The 12/24 lock already removed every feature check from `src/components/`.
A grep for `CSS.supports`, `in …prototype`, and `typeof` finds none. These
remain:

| file:line | What | Floor-related? | Proposal |
|---|---|---|---|
| `src/components/hs-combobox.js:24-27` | Comment: "CSS Anchor Positioning is not available at this project's browser floor anyway". Anchor positioning has been at the floor since C157 / F162. | Yes | **Adopt:** rewrite the comment. Moving the listbox into a popover is a separate design question: **Later.** |
| `src/components/hs-menu.js:251` | Comment: "Scroll and resize listeners outlive the element otherwise." `tether()` adds no listeners since the script fallback went. | Yes | **Adopt:** reword it to "inline anchor styles stay on the trigger otherwise." |
| the former view transitions record | The consumer recipe guards with `if (document.startViewTransition)`. Same-document transitions are Baseline (C111 F144 S18), so the guard is dead. | Yes | **Adopt:** add a dated note. Do not rewrite the record. |
| `src/js/html.style.js:144-161` | `FormEnhancements`. A form that validates never fires `submit` while it is invalid, because the browser validates and focuses the first bad field first. The handler therefore runs only on `novalidate` forms, where it overrides the author's `novalidate`. | No (platform behaviour) | **Adopt:** delete it. |
| `src/js/html.style.js:167-192` | `SmoothScroll`, see section 2. | No | **Adopt:** delete it, with one CSS line. |
| `src/js/html.style.js:78-121` | GPC banner. It claims "We've detected your opt-out signal (GPC) and have disabled all tracking", but html.style has no tracking. It also uses an inline `onclick` that breaks under CSP, and hard-coded `400px` and `zIndex 1000` against the token rules. | Becomes Baseline at C159 | **Judgment, Later:** delete the banner and keep only the boolean, or delete the whole check. This needs a maintainer decision, because `README.md:148`, `README.md:901-904`, and `CONTRIBUTING.md:89` promise GPC support. |
| `src/js/html.style.js:282-322` | Runtime `SiteHeader`. The build-time partial replaces `<site-header>` in `dist/` (0 instances in `dist/*.html`). The runtime class also puts unescaped slot text into `innerHTML`. | No | **Later:** delete it, or build with `textContent`. Check first whether any consumer docs mention it. |
| `src/components/hs-tooltip.js:108` | `getElementById?.(id)`. The root of a connected node is always a `Document` or a `ShadowRoot`, and both have the method. | No | **Skip.** Harmless. |

## 6. Doc changes

| Where | Change |
|---|---|
| `CLAUDE.md:72` ("Component APIs … well below this floor") | Add that `CloseWatcher`, `ariaNotify()`, `showPopover({ source })`, and implicit popover anchors are at the floor. Name the JS ADR as the rule for anything that is not. |
| `CLAUDE.md`, "Web Components" | One line: guard every `customElements.define` with `customElements.get`, so a second copy of the bundle does not throw. |
| `CLAUDE.md:170` | Settle TypeScript or JSDoc (section 3). |
| `website/platform-2026.html:114-115` | Correct the `ariaNotify()` line (hs-copy now; hs-toast later, after a spike). Correct the `CloseWatcher` line: menus already get it from the popover; the gap is `hs-combobox`. |
| `docs/research/browser-landings-2026.md:52-53,57` | Same two corrections. GPC moves from "Baseline in 2026" to Baseline at the floor. |
| `README.md:901-904`, `CONTRIBUTING.md:89` | Follow the GPC decision in section 5. |
| `build.js:159` comment | State that the target is the floor and changes at each lock (ADR-0004 process step). |
| ADR-0004, yearly process | Add the esbuild target to the list of things the lock PR updates. |
