# Data access between components

> **Note:** written against an earlier floor, and against a rule that counted
> three engines. [ADR-0004](../adr/0004-browser-floor-and-yearly-release.md) now
> counts browsers.

> Research note, not a decision record. Written 2026-11-21 against commit
> `342ce01` (branch `add-pr-pipeline`, `dist/` in sync per `node build.js --check`).
> Question from the maintainer: "Best practices for handling data access between
> components. I am hoping there is a good generic solution that html.style can
> offer for nearly any use case."
>
> Every external source was read on 2026-11-21. Inline citations give the URL and
> that date. Browser support comes from MDN browser-compat-data (BCD) at commit
> [`1edef63`](https://github.com/mdn/browser-compat-data/commit/1edef63031c8bbc2844b3f48e092433eecc4842e)
> (committed 2026-11-20), read as raw JSON, not caniuse. Repo claims cite
> `file:line`. Sentences marked **Judgment:** are my reading, not a sourced fact.

## Short answer

No. There is no single mechanism that covers nearly every case, and the evidence
says html.style should not invent one.

The platform already gives each relationship its own channel: attributes and
properties for data going down, events for notifications going up, tree position
and slots for structure, and ID references for elements that are not related by
position. These channels compose, they all work at the browser floor, every
framework the project supports already speaks them, and the
`custom-elements.json` manifest can describe most of them. The one widely used
candidate for a *generic* mechanism on top of them, the community Context
protocol, explicitly covers only one relationship (an ancestor supplying data to
distant descendants) and says it is not state management
([context.md, Non-Goals](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/context.md#non-goals), 2026-11-21).
No html.style component needs that relationship today.

What the inventory below does show is that the 15 shipped components use the
existing channels *inconsistently*, and four of those inconsistencies are real
defects, three of them reproduced in a browser. So the useful "generic solution"
is a written convention over the DOM's existing channels, applied the same way
in every component, plus a few internal helpers that enforce it. That is a small,
reversible change. A public store, a Signals layer, or a context API would be a
public commitment with no current customer.

## 1. Constraints that decide the answer

These come from the repo and are binding.

1. **On the no-build path, the DOM is the only shared namespace.** The classic
   bundle is built with `format: 'iife'` and no `globalName`
   (`build.js:156-166`), so it exposes no JavaScript exports. A consumer's
   classic `<script>` on a `file://` page cannot `import` a symbol, store, or
   context key from html.style. What it shares with html.style is tag names,
   attributes, events, element properties and methods, and the
   `customElements` registry. Any "generic" mechanism has to be expressible in
   those terms. In practice this means string names, not imported objects.
2. **Lit is the only sanctioned runtime dependency, and only for shadow
   components** (`CONTRIBUTING.md:191-202`). `@lit/context` and
   `@lit-labs/signals` are separate npm packages.
3. **Light vs shadow DOM.** Eleven components extend `HTMLElement` directly and
   four extend `LitElement` (ADR-0002, `docs/adr/0002-component-model.md`).
   Anything that needs a Lit reactive-controller host does not reach the eleven.
4. **The manifest is the machine-readable contract.** The schema's custom
   element declaration has `attributes`, `events`, `slots`, `cssParts`,
   `cssProperties`, `cssStates`, and `members`, and nothing else
   ([schema.d.ts](https://github.com/webcomponents/custom-elements-manifest/blob/main/schema.d.ts), 2026-11-21).
   There is no field for "consumes context X", "subscribes to store Y", or
   "references an element by ID".
5. **The floor is Chrome/Edge 131, Firefox 133, Safari 18. No polyfills.** A
   feature missing in one engine at the floor does not qualify, because Baseline
   here meant three engines under the rule of the time. The current
   [ADR-0004](../adr/0004-browser-floor-and-yearly-release.md) counts browsers
   instead. The former container style queries record applied this to container style queries.
6. **Reversibility is the tiebreaker.** ADR-0002 ships the reversible option and
   promotes only on concrete evidence (`docs/adr/0002-component-model.md`).

## 2. What the existing components do

### Inventory

"Events" lists what each component dispatches. Every one dispatches on the host
(`this.dispatchEvent`), never from inside its shadow root. `grep composed
src/components/*.js` finds no matches, so **no event is composed**.

| Component | DOM | Data in | How it finds related elements | Events out (all `bubbles: true`) |
|---|---|---|---|---|
| `hs-accordion` | light | `exclusive` attr (`hs-accordion.js:40`) | Children `:scope > details` (`:71`), kept in sync by a `MutationObserver` on `childList` (`:49-50`) | `hs-accordion-toggle` `{index, open}` (`:99-104`) |
| `hs-alert` | light | `dismissible`, `dismiss-label` attrs (`hs-alert.js:41`) | None | `hs-dismiss`, cancelable (`:86-87`) |
| `hs-combobox` | shadow, form-associated | Attributes/properties (`hs-combobox.js:93`). `<hs-option>` children read **once, on connect** (`:223-227`, `:240-245`). Manual `refresh()` (`:388-389`) | Children by `querySelectorAll('hs-option')`. Internal IDREFs in its own shadow root (`:405`) | `change` (`:374`), `hs-open` (`:275`), `hs-close` (`:282`) |
| `hs-copy` | light | `for`, `value`, `copied-label` attrs | `for` resolved with **`document.getElementById`** (`hs-copy.js:75`) | `hs-copy` `{text}` (`:95`), `hs-copy-error` `{error}` (`:88-89`) |
| `hs-dialog` | light | `open`, `persistent` attrs. `open` property as a prototype accessor (`hs-dialog.js:103-109`). `show()`, `close()` methods | Wraps a `<dialog>` it creates (`:57-61`) | `hs-open` (`:118`), `hs-close` `{returnValue}` (`:131-136`) |
| `hs-field` | light | `label`, `hint`, `novalidate` attrs (`hs-field.js:62`) | Wrapped control via `querySelector('input, select, textarea')` (`:71`). Writes `aria-describedby` on it (`:157-170`) | `hs-invalid` `{message}` (`:198-203`) |
| `hs-menu` | shadow | Attributes/properties (`hs-menu.js:116`). `<hs-menu-item>` children read **once, on connect** (`:242-244`, `:267-271`). Manual `refresh()` (`:280-281`) | Children. `popovertarget` inside its own shadow root (`:450`) | `hs-menu-select` `{value, label, index}` (`:435-440`), `hs-open` (`:319`), `hs-close` (`:339`) |
| `hs-sortable` | light | `data-sort` / `data-sort-value` on the table it wraps | Wrapped `<table>` (`hs-sortable.js:96`). Headers read on connect (`:87-88`). Manual `refresh()` (`:112-113`) | `hs-sort` `{column, direction, header}` (`:186-190`) |
| `hs-tabs` | shadow | `selected`, `activation` (`hs-tabs.js:67-71`). `<hs-tab-panel label>` children | Children, re-read on `slotchange` (`:145-162`, `:251`) | `hs-tab-change` `{index, label}` (`:168-173`) |
| `hs-theme-toggle` | light | `label` attr. `scheme` accessor (`hs-theme-toggle.js:66-85`) | Reads and writes `document.documentElement.style.colorScheme` and `localStorage['theme']` | `hs-theme-change` `{scheme}` (`:82-84`) |
| `hs-toast` / `hs-toast-region` | light | `variant`, `duration` attrs. `region.show(message, options)` (`hs-toast.js:233`) | Callers find the region with `document.querySelector('hs-toast-region')` (`:10`) | `hs-dismiss`, cancelable (`:181-182`) |
| `hs-toggle` | shadow, form-associated | Attributes/properties (`hs-toggle.js:52`), form value through `ElementInternals` (`:155`, `:178`) | None | `change` (`:197`) |
| `hs-tooltip` | light | `for`, `placement` attrs. Observes `for` (`hs-tooltip.js:66`) | `for` resolved with **`this.getRootNode().getElementById`** (`:110`). Adds its id to the trigger's `aria-describedby` without removing `hs-field`'s (`:133-139`) | `hs-open` (`:183`), `hs-close` (`:189`) |
| `position.js` | module | `tether(floating, anchor, options)` | Adopts its stylesheet into `getRootNode()` (`position.js:193-197`) | Writes `data-hs-*` attributes and `--hs-anchor-*` custom properties on the floating element (contract at `:49-60`) |

`hs-card` and `hs-badge` are CSS-only and exchange no data. Side note:
`CLAUDE.md:129` gives `<hs-dialog>` as a shadow-DOM example, but
`hs-dialog.js:2` is light DOM.

The one full application in the repo, `src/example-todo.html`, shows how the
pieces are meant to combine. A page script owns the state (`let todos`, `:92`)
and persists it. Components are views: the script calls methods on them
(`confirmDialog.show()`, `:159`; `toastRegion.show(...)`, `:176`) and listens to
their events (`hs-close` with `detail.returnValue`, `:163-165`). It needed two
workarounds. It passes context to the shared dialog through
`confirmDialog.dataset.pendingId` (`:157`), and it calls
`document.querySelector('hs-sortable').refresh?.()` after every render (`:116`).

### Findings

I ran the probes for F3 to F6 in headless Chromium 145.0.7632.6 (Playwright 1.58.0)
against `dist/js/html.style.components.classic.js`. I did not run Firefox or
WebKit, because neither is installed in this environment.

- **F1. Data goes down through attributes, properties, and methods, and comes up
  through bubbling, non-composed events.** Every component follows this. Nothing
  else is used.
- **F2. Children as data are synced three different ways.** `hs-accordion` uses a
  `MutationObserver`. `hs-tabs` uses `slotchange`. `hs-combobox`, `hs-menu`, and
  `hs-sortable` read their children once on connect and expose `refresh()`. Probe:
  appending an `<hs-option>` after upgrade left one rendered option until
  `refresh()` was called, then two. No test or doc outside JSDoc mentions
  `refresh()`. A framework that re-renders an `<hs-option>` list from reactive
  data would hit this on every update. **Judgment:** that is the most likely
  framework-interop complaint in the current set.
- **F3. ID references are resolved in two different scopes.** `hs-tooltip`
  looks in its own tree. `hs-copy` looks in the document. Probe: inside a
  consumer's shadow root, `<hs-copy for="snip">` returned `""` while
  `<hs-tooltip for="b">` found its trigger. The platform rule for IDREFs is "same
  tree" (see 3.4), so `hs-copy` is the one that is wrong.
- **F4. Page-wide state has two writers and no change notification.**
  `hs-theme-toggle` and `ThemeManager` in `src/js/html.style.js:35-73` both write
  `color-scheme` on `<html>` and `localStorage['theme']`. Each toggle updates
  `aria-pressed` only on its own connect, attribute change, or setter
  (`hs-theme-toggle.js:48-60`, `:81`). Probe: with two toggles on a page, calling
  `toggle()` on the first left `aria-pressed` at `"true"` on it and `"false"` on
  the second. The same staleness follows from reading the code for system-theme
  changes made by `ThemeManager.listenForSystemChanges` (`src/js/html.style.js:66-73`).
  I did not probe that path.
- **F5. A property set before upgrade is lost on light-DOM accessors.**
  Probe: create `<hs-dialog>`, set `.open = true`, append it, then load the
  bundle. Afterwards `open` is an own property that shadows the class accessor,
  the attribute is absent, and the inner `<dialog>` is not open. `hs-toggle`
  (Lit) passed the same probe. `docs/frameworks.md:231-235` says "Those
  assignments survive the upgrade", but `tests/components/framework-interop.spec.js:112-147`
  tests only `hs-toggle`. This is the same failure that test's own comment
  describes ("the assignment becomes an own property that shadows the
  accessor").
- **F6. Nothing consumes data from an ancestor provider, and nothing fetches.**
  No component would use a Context protocol or a `src` attribute today. The
  nearest candidates are the hard-coded English strings: "No matches"
  (`hs-combobox.js:418`), `Tab ${n}` (`hs-tabs.js:158`), "Copied" and "Copy"
  (`hs-copy.js:19`, `:48`), "Dismiss" (`hs-alert.js:16`), and "Toggle colour
  scheme" (`hs-theme-toggle.js:21`). Some can be overridden per instance by
  attribute, some cannot. A page-wide locale or strings source is the textbook
  context use case. **Judgment:** this is the most plausible first customer for
  context, but nobody has asked for it.
- **F7. Components already cooperate through the DOM without a mechanism.**
  `hs-tooltip` and `hs-field` share one `aria-describedby` token list on the same
  control, and each adds or removes only its own token (`hs-tooltip.js:133-147`,
  `hs-field.js:157-170`). `position.js` hands results to CSS through attributes
  and custom properties. This is the house style already.

## 3. Candidate patterns

Each entry covers what the pattern solves, the primary sources, support at the
floor, and its cost under the constraints in section 1.

### 3.1 Attributes and properties down, plus methods

**Solves:** parent to child, page to component, framework to component.

**Sources.**
- HTML's reflection rules: a reflected DOMString getter "returns the current
  value of the content attribute" and the setter "changes the value of the
  content attribute". A boolean is present or absent
  ([HTML §2.6.1](https://html.spec.whatwg.org/multipage/common-dom-interfaces.html#reflecting-content-attributes-in-idl-attributes), 2026-11-21).
- The HTML spec's own custom element example pairs `observedAttributes` with a
  `country` getter and a setter that calls `setAttribute`
  ([HTML §4.13.1](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-elements-autonomous-example), 2026-11-21).
- Constructors must not inspect attributes or children, "as in the non-upgrade
  case none will be present". Work "should be deferred to connectedCallback",
  which "can be called more than once"
  ([HTML §4.13.2](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-conformance), 2026-11-21).
- Lit: "attributes are always strings". "properties are great for receiving
  JavaScript data as input". "Attributes should generally be considered input to
  the element from its owner". "Reflecting properties of type object or array is
  not recommended". Lit's default converter `JSON.parse`s an attribute declared
  as `Object` or `Array`. Lit makes properties set before upgrade "trigger the
  correct reactive side effects"
  ([Lit: Reactive properties](https://lit.dev/docs/components/properties/), 2026-11-21).

**Framework interop.**
- React 19, client side: "props that match a property on the Custom Element
  instance will be assigned as properties, otherwise they will be assigned as
  attributes". Server side, non-primitive props "will be omitted"
  ([React 19 blog](https://react.dev/blog/2024/12/05/react-19#support-for-custom-elements), 2026-11-21).
  Until an element is upgraded, "Non-string JavaScript values ... will be
  serialized" into an attribute
  ([react-dom components](https://react.dev/reference/react-dom/components#custom-html-elements), 2026-11-21).
- Vue checks "DOM-property presence using the `in` operator", with `.prop` to
  force a property
  ([Vue: Web Components](https://vuejs.org/guide/extras/web-components.html#passing-dom-properties), 2026-11-21).
- Angular's `CUSTOM_ELEMENTS_SCHEMA` admits "Non-Angular elements named with
  dash case"
  ([Angular API](https://angular.dev/api/core/CUSTOM_ELEMENTS_SCHEMA), 2026-11-21).
  Custom Elements Everywhere reports Angular's default binding sets properties.
- Custom Elements Everywhere scores React ^19, Vue ^3.2.38, Angular 16.2.10,
  Svelte 4.2.19, Solid 1.6.8, Preact and Lit at 100%
  ([results](https://custom-elements-everywhere.com/), 2026-11-21;
  [test source](https://github.com/webcomponents/custom-elements-everywhere/tree/main/libraries),
  for example `libraries/react/src/basic-tests.js`, run against `react ^19` per
  its `package.json`).

**Support at floor:** universal. No new feature is involved.

**Cost here:** none for the no-build path. The manifest describes it fully
(`@attr`, members). The cost is the pre-upgrade hazard. Lit handles it, but
plain `HTMLElement` accessors do not (F5). Rich data (arrays, objects, functions)
works only as a property, and in a framework only once the element is defined.
**Judgment:** that is why `import 'html.style/components'` before the first
render, as `docs/frameworks.md` already shows, matters.

**Verdict:** the primary channel. Keep it.

### 3.2 Events up

**Solves:** child to parent, component to page, component to framework.

**Sources.**
- `composed`: "True if event invokes listeners past a ShadowRoot node that is
  the root of its target". It defaults to `false`
  ([DOM §2.2](https://dom.spec.whatwg.org/#dom-event-composed), 2026-11-21).
- A shadow root's "get the parent" "returns null if event's composed flag is
  unset and shadow root is the root of event's path's first event path item's
  invocation target; otherwise shadow root's host"
  ([DOM §4.8](https://dom.spec.whatwg.org/#interface-shadowroot), 2026-11-21).
- Retargeting replaces a target with its shadow host until it is in the
  listener's tree ([DOM: retarget](https://dom.spec.whatwg.org/#retarget), 2026-11-21).
  A composed event leaving a consumer's shadow root is therefore seen outside as
  coming from the consumer's host, not from the `hs-*` element.
- `CustomEvent` "can be used to carry custom data"
  ([DOM §2.4](https://dom.spec.whatwg.org/#interface-customevent), 2026-11-21).
- "An event signifies an occurrence, not an action ... can be used to influence
  the future course of that algorithm (e.g., through invoking
  preventDefault()). Events must not be used as actions or initiators"
  ([DOM §2.11](https://dom.spec.whatwg.org/#action-versus-occurrence), 2026-11-21).
- Platform precedent: `input` fires with "the bubbles and composed attributes
  initialized to true". `change` fires with only "the bubbles attribute
  initialized to true"
  ([HTML §4.10.5.5](https://html.spec.whatwg.org/multipage/input.html#common-input-element-events), 2026-11-21).
- W3C TAG design principles (Editor's Draft, 2 November 2026), all read 2026-11-21:
  - "Put state on the target and use events to signal updates to that state,
    rather than having state on Event objects"
    ([§7.9](https://w3ctag.github.io/design-principles/#state-and-subclassing)).
  - "Events shouldn't be used to trigger changes, only to deliver a notification
    that a change has already finished happening"
    ([§7.7](https://w3ctag.github.io/design-principles/#events-are-for-notification)).
  - Verbs "should be in the present tense"
    ([§7.6](https://w3ctag.github.io/design-principles/#name-events-consistently)).
  - "use EventTarget and notification Events, rather than an Observer pattern,
    unless an EventTarget can't work well"
    ([§7.10](https://w3ctag.github.io/design-principles/#events-vs-observers)).
- Lit: "To make an event pass through shadow DOM boundaries, you must set the
  composed property to true". Lit warns that `composedPath()` "breaks
  encapsulation"
  ([Lit: Events](https://lit.dev/docs/components/events/), 2026-11-21).

**Framework interop.**
- React listens through an `on` prefix with exact casing, for example
  `onsay-hi` for `say-hi`
  ([react-dom components](https://react.dev/reference/react-dom/components#custom-html-elements), 2026-11-21).
  `docs/frameworks.md:89-105` recommends a ref and `addEventListener` instead.
  Both work.
- Custom Elements Everywhere reports that Vue's declarative bindings handle only
  lowercase and kebab-case names
  ([results](https://custom-elements-everywhere.com/), 2026-11-21).
- The `hs-*` names are all lowercase kebab-case in the present tense, so they
  already sit in the subset every framework handles.

**Support at floor:** `CustomEvent` Chrome 5, Firefox 6, Safari 5. `Event.composed`
Chrome 53, Firefox 52, Safari 10
([BCD api/CustomEvent.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/CustomEvent.json),
[api/Event.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/Event.json), 2026-11-21).

**Cost here:** none. The manifest describes events with `@fires`. The house
pattern (F1) already matches the sources: state on the target (`selected`,
`value`, `checked`, `open`), `detail` describing the change, and cancelable
events only before an occurrence the listener may stop (`hs-dismiss`).

**The `composed` question.** Not composing matches `change`, `toggle`, and
`close`. The consequence is that an `hs-*` element inside a consumer's shadow
root (for example, a Lit app) is invisible to a listener on `document`.
**Judgment:** keep `composed: false` as the default. A consumer who renders the
element inside their own shadow root also owns that root and can listen inside
it. Composing would leak events through the consumer's encapsulation, and
retargeting would hide the `hs-*` target from outside listeners anyway.

**Verdict:** the primary upward channel. Keep it and write the rules down.

### 3.3 ID references (`for`, `popovertarget`, `commandfor`)

**Solves:** non-tree relationships, where one element controls or describes
another elsewhere on the page.

**Sources.**
- `popovertarget` "must be the ID of an element with a popover attribute in the
  same tree as the button"
  ([HTML popover](https://html.spec.whatwg.org/multipage/popover.html#attr-popovertarget), 2026-11-21).
- `commandfor` "must be the ID of an element in the same tree as the button". A
  command starting with `--` is a custom command that "Only dispatches the
  command event on the targeted element"
  ([HTML button](https://html.spec.whatwg.org/multipage/form-elements.html#attr-button-command), 2026-11-21).
- Element reflection lets script set a reference to a node "a descendant of any
  of element's shadow-including ancestors". References can point *out* of a
  shadow root, never *into* one. The ID fallback requires that the "candidate's
  root is the same as element's root"
  ([HTML §2.6.1](https://html.spec.whatwg.org/multipage/common-dom-interfaces.html#attr-associated-element), 2026-11-21).
  The Reference Target explainer describes this as "these attributes can 'refer
  out' of shadow roots"
  ([explainer](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/reference-target-explainer.md), 2026-11-21).
- Reference Target would forward references *into* a shadow root. Its spec PRs
  are open and unmerged: [whatwg/dom#1353](https://github.com/whatwg/dom/pull/1353)
  (updated 2026-11-13) and [whatwg/html#10995](https://github.com/whatwg/html/pull/10995)
  (updated 2026-11-18), both checked 2026-11-21.

**Support at floor** (BCD, 2026-11-21):

| Feature | Chrome | Firefox | Safari | At floor? |
|---|---|---|---|---|
| `popovertarget` | 114 | 125 | 17 | Yes |
| `command` / `commandfor` / `CommandEvent` | 135 | 144 | 26.2 | **No** (all three engines are above the floor) |
| `Element.aria*Elements` reflection | 135 | 136 | 16.4 | **No** (Chrome and Firefox) |
| `ElementInternals.aria*Element(s)` | 135 | 136 | 16.4 | **No** |
| `ShadowRoot.referenceTarget` | 152 | 144 behind a pref | 26 behind a pref | **No**. BCD marks it experimental and not standards-track |

Sources: [html/elements/button.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/html/elements/button.json),
[api/CommandEvent.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/CommandEvent.json),
[api/Element.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/Element.json),
[api/ElementInternals.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/ElementInternals.json),
[api/ShadowRoot.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/ShadowRoot.json).

**Cost here:** none for a `for`-style attribute resolved in `getRootNode()`,
which is what `hs-tooltip` does. The manifest can describe the attribute with
`@attr`, but it cannot express "this is an IDREF to an element of kind X",
which can only go in the description text.

**Verdict:** the right pattern for non-tree relationships. Resolve references in
the element's own tree to match the platform's rule (fixes F3). Invoker Commands
would give a declarative "this button opens that `hs-dialog`" through a custom
`--command`, but they do not qualify at this floor. **Judgment:** they are a
natural candidate for the next yearly floor review under ADR-0004.

### 3.4 Children, slots, and inline data as input

**Solves:** declarative data written in markup: `<hs-option>`,
`<hs-tab-panel>`, a wrapped `<table>` or `<details>`.

**Sources.**
- `slotchange` follows slot assignment. A slot change is signalled when a slot's
  assigned nodes change
  ([DOM: signal a slot change](https://dom.spec.whatwg.org/#signal-a-slot-change), 2026-11-21).
  It therefore says nothing about children that are not assigned to any slot,
  which is the case for `<hs-option>` and `<hs-menu-item>`.
- `MutationObserver` covers unassigned children. The TAG prefers events "unless
  an EventTarget can't work well", and names MutationObserver as the accepted
  observer
  ([TAG §7.10](https://w3ctag.github.io/design-principles/#events-vs-observers), 2026-11-21).
- A `<script>` whose type is not a JavaScript MIME type "is a data block, which
  is not processed by the user agent, but instead by author script or other
  tools"
  ([HTML: data block](https://html.spec.whatwg.org/multipage/scripting.html#data-block), 2026-11-21).
- `<template>` "is used to declare fragments of HTML that can be cloned and
  inserted in the document by script"
  ([HTML: template](https://html.spec.whatwg.org/multipage/scripting.html#the-template-element), 2026-11-21).
- Children are not available in the constructor
  ([HTML §4.13.2](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-conformance), 2026-11-21).
  **Judgment:** if a definition is registered before the parser reaches the
  element (for example, a non-deferred classic script in `<head>`),
  `connectedCallback` runs before the children are parsed. Observing children,
  rather than reading them once, removes that ordering dependence as well.

**Support at floor:** `MutationObserver` Chrome 26, Firefox 14, Safari 7.
`slotchange` Chrome 53, Firefox 63, Safari 10.1
([BCD api/MutationObserver.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/MutationObserver.json),
[api/HTMLSlotElement.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/HTMLSlotElement.json), 2026-11-21).

**Cost here:** none for no-build. It works without JavaScript for light DOM, and
frameworks render children natively. The manifest describes it with `@slot`, and
the child element can be declared as its own element (as `hs-option` is).
JSON data blocks are less discoverable: the manifest cannot describe the JSON
shape. **Judgment:** prefer element children over a JSON block, because an
element child is visible to the manifest and to an agent reading markup.

**Verdict:** a core pattern already used by six components (`hs-accordion`,
`hs-combobox`, `hs-menu`, `hs-sortable`, `hs-tabs`, `hs-toast-region`). Pick one
sync strategy (fixes F2). The Slottable Request protocol (3.6) is the related idea for
when the *component* asks the page to render content.

### 3.5 A `src` attribute the component fetches

**Solves:** a component that loads its own data from a URL.

**Sources.** The Fetch standard's scheme fetch says: "For now, unfortunate as it
is, file: URLs are left as an exercise for the reader. When in doubt, return a
network error"
([Fetch §4.2](https://fetch.spec.whatwg.org/#scheme-fetch), 2026-11-21). The HTML
spec lists fetching among work to defer to `connectedCallback`
([HTML §4.13.2](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-conformance), 2026-11-21).

**Probe:** `fetch('data.json')` from a `file://` page failed with "Failed to
fetch" in Chromium 145. I did not test Firefox or Safari.

**Cost here:** it fails on the `file://` path the project promises (CLAUDE.md,
"Delivery Model"). It also brings loading, error, retry, auth, and caching
policy into a component library, and the manifest cannot describe the response
shape.

**Verdict:** do not ship as a general mechanism. **Judgment:** if a data-heavy
component arrives, accept data as a property (an array, or a loader function)
and let the page fetch. That keeps `file://` pages working with inline data.

### 3.6 The Context protocol and the other community protocols

**Solves:** an ancestor providing a value to any descendant, at any depth and
across shadow roots, with no prop drilling.

**Sources.**
- Context is an event protocol. A consumer fires "a composed, bubbling,
  `context-request` Event" carrying `context`, `callback`, and optional
  `subscribe`. A provider that can answer "_MUST_ call
  `stopImmediatePropagation`". Keys match "with strict equality (`===`)", so a
  string key "can be intentionally made to match other contexts". Its non-goals
  say it is not dependency injection and "is not a state management
  alternative". Status: **Candidate**, last updated 2025-05-02
  ([context.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/context.md), 2026-11-21).
- Moving to "Accepted" needs two implementations, and protocols "are 'generally
  agreed upon patterns' and not 'browser specs'"
  ([README](https://github.com/webcomponents-cg/community-protocols/blob/main/README.md), 2026-11-21).
- An open PR proposes a browser-managed Context API with `event.respond()`,
  `element.requestContext()`, and `element.subscribeContext()`
  ([community-protocols#76](https://github.com/webcomponents-cg/community-protocols/pull/76),
  opened 2026-08-13, unmerged, checked 2026-11-21). I found no browser-vendor
  position on it. Its existence means the protocol's shape may still change.
- `@lit/context` is "based on the Context Community Protocol"
  ([Lit: Context](https://lit.dev/docs/data/context/), 2026-11-21). Its source
  adds pieces that are not in the protocol:
  - a `contextTarget` field on `ContextRequestEvent`
    ([context-request-event.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/context-request-event.ts));
  - a `context-provider` event plus a `ContextRoot` that replays requests made
    before a provider upgraded
    ([context-root.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/context-root.ts)).
    The protocol itself does not say what happens when the provider is not
    there yet.
  - `ContextConsumer` requires a `ReactiveControllerHost` and calls
    `host.addController`, which plain `HTMLElement` lacks
    ([context-consumer.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/controllers/context-consumer.ts)).
    `ContextProvider` can attach to any element if the author calls
    `hostConnected()`
    ([context-provider.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/controllers/context-provider.ts)).

  The package is `@lit/context` 1.1.6, depending on `@lit/reactive-element`
  ([package.json](https://github.com/lit/lit/blob/main/packages/context/package.json)).
  All Lit source was read at `lit/lit` `main`, 2026-11-21.

**The other protocols in the repo**, each with its status as of 2026-11-21:
- **Pending Task** (Draft, 2021-06-20): a composed, bubbling `pending-task`
  event carrying a `complete` promise, so ancestors can show loading state
  ([pending-task.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/pending-task.md)).
- **Slottable Request**: a non-bubbling, non-composed `slottable-request` event
  asking the owner to render slotted content from data, which amounts to "render
  props". The README table says "Proposal" and the file says "Draft"
  (2023-11-08)
  ([slottable-request.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/slottable-request.md)).
- **Defer Hydration** (Proposal, 2021-06-24): SSR hydration ordering
  ([defer-hydration.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/defer-hydration.md)).
- Two drafts not listed in the README table:
  - **Element Internals declaration**, a global WeakMap for audit tools (Draft,
    updated 2026-04-24)
    ([element-internals-declaration.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/element-internals-declaration.md)).
  - **On-Demand Definitions** (Draft, 2024-12-16)
    ([on-demand-definitions.md](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/on-demand-definitions.md)).
  None of these is about data access except Context and Slottable Request.

**Support at floor:** it is plain events, so it works everywhere at the floor.

**Cost here.**
- No-build: works only with string keys, because a consumer's classic script
  cannot import a Symbol from the IIFE bundle (section 1). String keys collide
  by design.
- Lit: `@lit/context` is a second npm package, and its consumer controller does
  not fit the eleven light-DOM components. **Judgment:** the raw protocol is
  short enough (one event class, one listener) to implement without the
  package.
- Manifest: there is no schema field. A consumer could be documented only as
  `@fires context-request` with the key and value type in free text.
- Frameworks: React or Vue context does not bridge automatically. The app would
  add a DOM listener on an ancestor element. **Judgment:** this is workable but
  is an adapter per framework, which ADR-0002 avoided.
- Spec-style tension: DOM §2.11 says events are occurrences, "not actions". A
  `context-request` is a request that expects a callback. **Judgment:** it is
  defensible ("this element connected and needs X"), but it is not the
  notification shape the TAG and DOM describe.

**Verdict:** the best candidate for the one relationship it targets, with zero
current customers (F6), a shape still under discussion (#76), and no manifest
representation. Do not ship now. See section 5 for what would change that.

### 3.7 A shared store (an `EventTarget` subclass)

**Solves:** siblings and distant relatives sharing mutable state, and page-wide
state.

**Sources.** `new EventTarget()` "Creates a new EventTarget object, which can be
used by developers to dispatch and listen for events", but "author-created
EventTargets do not participate in a tree structure"
([DOM §2.7](https://dom.spec.whatwg.org/#dom-eventtarget-eventtarget), 2026-11-21).
The TAG says not to invent "event listener-like infrastructure"
([§7.4](https://w3ctag.github.io/design-principles/#dont-invent-event-like), 2026-11-21).
An `EventTarget` store follows that advice, where a bespoke subscribe API would
not. Lit lists "state management" as a use for reactive controllers, whose hosts
need `addController`, `removeController`, `requestUpdate`, and `updateComplete`
([Lit: Controllers](https://lit.dev/docs/composition/controllers/), 2026-11-21).

**Support at floor:** `EventTarget()` constructor Chrome 64, Firefox 59,
Safari 14
([BCD api/EventTarget.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/EventTarget.json), 2026-11-21).

**Cost here.**
- On the no-build path a store must be reachable without imports, which means a
  global or a DOM element.
- It is outside the tree, so its data flow is invisible in markup and to the
  manifest.
- In a framework it becomes a second source of truth next to the framework's
  own state.
- `src/example-todo.html` shows the page script already acting as the store.
  The components never needed one.

**Verdict:** not a library feature. **Judgment:** where page-wide state is
needed (theme), keep the state in the DOM (an attribute or style on `<html>`, or
a provider element) and notify through the DOM, as F4's fix below does.

### 3.8 Signals

**Sources.** The TC39 proposal is at Stage 1
([tc39/proposals stage 1 list](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md);
[proposal README](https://github.com/tc39/proposal-signals), 2026-11-21; the
repo's last commit is 2025-08-11). The README expects "at least 2-3 years at an
absolute minimum" before native availability, and its "Status and development
plan" section still has older text calling it "Stage 0". Lit's integration is
`@lit-labs/signals`, a Labs package that "includes the signal-polyfill package
as a dependency" and may have "serious bugs ... and more frequent breaking
changes"
([Lit: Signals](https://lit.dev/docs/data/signals/), 2026-11-21).

**Support at floor:** none natively. It needs a polyfill.

**Verdict:** disqualified by the no-polyfill rule and the single-dependency rule.
Revisit only if the proposal reaches Stage 3 and ships.

### 3.9 CSS custom properties and custom states (existing, presentational only)

Custom properties are "Inherited: yes"
([CSS Variables 1](https://www.w3.org/TR/css-variables-1/#defining-variables), 2026-11-21).
CSS uses the flat tree "for all purposes after Selectors (including inheritance
and box construction)"
([CSS Shadow 1](https://drafts.csswg.org/css-shadow-1/#flattening), 2026-11-21).
That is why the `--hs-*` settings reach into shadow roots, and `position.js`
already uses custom properties as an output channel. `ElementInternals.states` and
`:state()` (Chrome 125, Firefox 126, Safari 17.4; BCD
[api/ElementInternals.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/api/ElementInternals.json),
[css/selectors/state.json](https://github.com/mdn/browser-compat-data/blob/1edef63031c8bbc2844b3f48e092433eecc4842e/css/selectors/state.json),
2026-11-21) qualify at the floor. They are a manifest-describable (`cssStates`)
way to expose component state to page CSS, and Lit recommends `:state` over
attribute reflection. These channels carry presentation and state flags, not
application data. They are mentioned here for completeness.

### Summary table

"Floor" means all three engines support it at Chrome 131 / Firefox 133 / Safari 18.

| Pattern | Floor | No-build / `file://` | Light DOM | Manifest | Frameworks | Customers today |
|---|---|---|---|---|---|---|
| Attributes / properties / methods down | Yes | Yes | Yes (needs upgrade handling) | Full | Native | All 15 |
| Events up (bubbling, not composed) | Yes | Yes | Yes | Full | Native (kebab-case) | 13 |
| IDREF, same tree | Yes (`for`, `popovertarget`) | Yes | Yes | Partial (text only) | Native | 2 (+1 internal) |
| Invoker Commands | **No** | — | — | — | — | — |
| Element reflection / Reference Target | **No** | — | — | — | — | — |
| Children / slots as data | Yes | Yes | Yes | Good (`@slot` + child element) | Native | 6 |
| JSON data block / `<template>` | Yes | Yes | Yes | Weak (shape undescribed) | Awkward | 0 |
| `src` fetch | Yes | **Fails** (Chromium probe) | Yes | Weak | Fine | 0 |
| Context protocol | Yes (userland) | String keys only | Raw only, not `@lit/context` consumer | None | Adapter needed | 0 |
| Shared `EventTarget` store | Yes | Needs a global | Yes | None | Second source of truth | 0 |
| Signals | **No** (polyfill) | — | — | — | — | 0 |

## 4. Which pattern for which relationship

| Relationship | First choice | Notes |
|---|---|---|
| Parent to child | Attribute (string config) or property (rich data). Method for imperative actions | Already universal |
| Child to parent | Bubbling event on the host. State on the target, change details in `detail` | Already universal |
| Siblings | The common parent (page script or framework) listens to one and sets the other | `example-todo.html` does exactly this |
| Distant relatives, ancestor to descendant | Today: the page sets attributes or properties. Later, on evidence: Context protocol | F6 |
| Distant relatives, descendant to ancestor | Bubbling event. Composed only if it must leave a shadow root the html.style element does not own | Pending Task is the community shape for loading state |
| Non-tree peers (control or describe elsewhere) | `for`-style IDREF resolved in `getRootNode()` | Invoker Commands once at the floor |
| Page-wide state | The DOM as the store (attribute or style on `<html>`) with one owner, plus a notification any instance can observe | F4 |
| Data from markup | Element children with one consistent sync strategy | F2 |
| Data from a framework | Properties, defined before first render | F5 for light DOM |
| Data from a URL | The page fetches and passes data in | 3.5 |

## 5. Recommendation

**Judgment, all of it.** These are my recommendations from the sources above,
not sourced facts.

**Ship a convention, not a mechanism.** Write down the rules the inventory mostly
follows already, and make every component follow all of them. An ADR is the
natural home, since this is a "why we build it this way" decision. The rules:

1. **Attributes for anything expressible in markup, mirrored by a property.
   Properties alone for rich data. Methods for imperative actions.** Every
   property must survive being set before upgrade.
2. **Events up.** Use `hs-` plus lowercase kebab-case in the present tense, or a
   native name (`change`) when the semantics match. Always `bubbles: true`.
   `composed: false` unless a specific event must cross a shadow root the
   component does not own. State lives on the element and `detail` describes the
   change. Make an event cancelable only when it is fired *before* an occurrence
   the listener may stop. Fire notifications after the change is done.
3. **Non-tree references are `for`-style IDREF attributes resolved in
   `this.getRootNode()`**, observed so they can change.
4. **Children as data are observed, not read once.** Use one strategy across
   components: a `MutationObserver` on the host for unslotted data children, or
   `slotchange` where children are slotted. Keep `refresh()` as a compatible
   no-op or alias.
5. **Page-wide state lives in the DOM with one owner.** Anything that reads it
   observes the DOM rather than trusting its own last write.
6. **Context, stores, Signals, and `src` are not used**, with the reasons in
   section 3 and the triggers below.

**Back it with internal helpers, not public API.** Put them in one module in the
spirit of `position.js`, shared and deletable:

- `upgradeProperties(element, names)`: the standard delete-and-reassign for
  plain `HTMLElement` accessors. Fixes F5 for `hs-dialog.open` and
  `hs-theme-toggle.scheme`. Extend the interop test at
  `framework-interop.spec.js:112` to cover a light-DOM component, and correct
  `docs/frameworks.md:231-235` until it passes.
- `resolveIdref(element, attribute)`, returning
  `element.getRootNode().getElementById?.(id) ?? null`. Fixes F3 in
  `hs-copy.js:75`.
- `observeChildren(host, selector, callback)`, wrapping a `MutationObserver`.
  Fixes F2 for `hs-combobox`, `hs-menu`, and `hs-sortable`, and removes the
  `refresh?.()` workaround in `example-todo.html:116`.
- For F4: give theme state one owner. Each `hs-theme-toggle` should observe
  `<html>`'s `style` attribute (or a dedicated attribute) and re-render from it,
  so any writer, including `ThemeManager` or devtools, is reflected.

**Why this and not a generic mechanism.**
- The convention covers every row in section 4 with features that are at the
  floor, work from `file://`, need no new dependency, and are already native in
  every framework the project supports.
- It is reversible in ADR-0002's sense. A component can start honoring a
  context request later without breaking anyone. A shipped store or context API
  that people depend on cannot be withdrawn without a migration.
- It is what an agent can learn once and predict everywhere, which is the
  project's stated audience.

**Trade-offs.**
- The convention does not remove prop drilling. A page that wants one locale for
  every component still sets it on each one.
- `composed: false` means an app built inside shadow roots must listen inside its
  own roots.
- Light-DOM components need the upgrade helper, which is code Lit gives the
  shadow components for free.

**What would make this wrong.**
- **A real context customer.** For example, a request for page-wide locale
  strings (F6), or a density or size setting that many components must follow
  and that custom properties cannot carry because it changes behavior, not just
  style. Then implement the raw Context protocol with string keys (no
  `@lit/context`), document the keys in a docs page because the manifest cannot
  hold them, and handle the "provider not yet upgraded" case, which the protocol
  leaves open.
- **A data-heavy component** (data grid, remote autocomplete, virtual list).
  Then a property for data, or for a loader function, becomes part of the
  convention. Slottable Request becomes relevant if consumers need to template
  rows.
- **The 2027 floor reaching Invoker Commands**, or Reference Target shipping in
  all three engines. The first adds a native declarative channel for non-tree
  control. The second changes the light-vs-shadow reasoning that `hs-tooltip`,
  `hs-tabs`, and `hs-combobox` document.
- **Context PR #76 landing as a browser API with vendor support.** Then context
  stops being a userland protocol and the cost analysis in 3.6 changes.

## 6. Open questions for the maintainer

1. Should the convention be an ADR (a decision with alternatives rejected), or a
   section in `CONTRIBUTING.md` and `docs/frameworks.md`?
2. Is `@lit/context` "Lit" for the single-dependency rule, or a second
   dependency? This matters only if context is ever adopted. The raw protocol
   avoids the question.
3. Should list-valued inputs (`hs-combobox` options, `hs-menu` items) also
   accept a property, for example `options = [{ value, label }]`, for framework
   users? Adding it later is cheap. Removing it would not be.
4. Should any `hs-*` event be composed? The default proposed here is no, which
   matches `change`, `toggle`, and `close`.
5. Should `hs-toast-region` accept a bubbling request event so a deeply nested
   component can raise a toast without `document.querySelector`? It is the one
   place where a component-to-distant-component channel is plausibly needed
   today.
6. Does theme state keep two owners (`hs-theme-toggle` and `ThemeManager` in
   `src/js/html.style.js`), or does one go?
7. Should Invoker Commands be named as the 2027 floor candidate under ADR-0004?
8. Should hard-coded UI strings (F6) become attributes everywhere now, which
   needs no mechanism, ahead of any page-wide strings source?

## Sources

All read on 2026-11-21.

**Specs**
- WHATWG DOM, "Last Updated 15 November 2026":
  [composed](https://dom.spec.whatwg.org/#dom-event-composed),
  [ShadowRoot get the parent](https://dom.spec.whatwg.org/#interface-shadowroot),
  [retarget](https://dom.spec.whatwg.org/#retarget),
  [CustomEvent](https://dom.spec.whatwg.org/#interface-customevent),
  [§2.11 Action versus occurrence](https://dom.spec.whatwg.org/#action-versus-occurrence),
  [EventTarget constructor](https://dom.spec.whatwg.org/#dom-eventtarget-eventtarget),
  [signal a slot change](https://dom.spec.whatwg.org/#signal-a-slot-change).
- WHATWG HTML (multipage):
  [reflection and attr-associated element](https://html.spec.whatwg.org/multipage/common-dom-interfaces.html#attr-associated-element),
  [custom element conformance](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-element-conformance),
  [autonomous element example](https://html.spec.whatwg.org/multipage/custom-elements.html#custom-elements-autonomous-example),
  [popovertarget](https://html.spec.whatwg.org/multipage/popover.html#attr-popovertarget),
  [command / commandfor](https://html.spec.whatwg.org/multipage/form-elements.html#attr-button-command),
  [input and change events](https://html.spec.whatwg.org/multipage/input.html#common-input-element-events),
  [data block](https://html.spec.whatwg.org/multipage/scripting.html#data-block),
  [template](https://html.spec.whatwg.org/multipage/scripting.html#the-template-element).
- WHATWG Fetch: [scheme fetch, `file`](https://fetch.spec.whatwg.org/#scheme-fetch).
- W3C TAG Design Principles, Editor's Draft 2 November 2026:
  [§7 Event design](https://w3ctag.github.io/design-principles/#event-design).
- CSS: [Custom Properties 1](https://www.w3.org/TR/css-variables-1/#defining-variables),
  [CSS Shadow 1, flat tree](https://drafts.csswg.org/css-shadow-1/#flattening).
  CSS Scoping 1 now redirects to CSS Shadow 1.
- Reference Target: [explainer](https://github.com/WICG/webcomponents/blob/gh-pages/proposals/reference-target-explainer.md),
  [whatwg/dom#1353](https://github.com/whatwg/dom/pull/1353),
  [whatwg/html#10995](https://github.com/whatwg/html/pull/10995).
- TC39: [proposal-signals](https://github.com/tc39/proposal-signals),
  [stage 1 list](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md).

**Community protocols** (`webcomponents-cg/community-protocols` at `main`, last
commit 2026-04-24):
[README](https://github.com/webcomponents-cg/community-protocols/blob/main/README.md),
[context](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/context.md),
[pending-task](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/pending-task.md),
[slottable-request](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/slottable-request.md),
[defer-hydration](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/defer-hydration.md),
[element-internals-declaration](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/element-internals-declaration.md),
[on-demand-definitions](https://github.com/webcomponents-cg/community-protocols/blob/main/proposals/on-demand-definitions.md),
[PR #76](https://github.com/webcomponents-cg/community-protocols/pull/76).

**Lit**
- Docs: [Context](https://lit.dev/docs/data/context/),
  [Events](https://lit.dev/docs/components/events/),
  [Properties](https://lit.dev/docs/components/properties/),
  [Controllers](https://lit.dev/docs/composition/controllers/),
  [Signals](https://lit.dev/docs/data/signals/).
- Source at `lit/lit` `main` (last commit 2026-11-05): `packages/context/src/lib/`
  [context-request-event.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/context-request-event.ts),
  [context-root.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/context-root.ts),
  [controllers/context-consumer.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/controllers/context-consumer.ts),
  [controllers/context-provider.ts](https://github.com/lit/lit/blob/main/packages/context/src/lib/controllers/context-provider.ts),
  [package.json](https://github.com/lit/lit/blob/main/packages/context/package.json).

**Browser support:** MDN browser-compat-data at
[`1edef63`](https://github.com/mdn/browser-compat-data/tree/1edef63031c8bbc2844b3f48e092433eecc4842e):
`api/CustomEvent.json`, `api/Event.json`, `api/EventTarget.json`,
`api/ElementInternals.json`, `api/Element.json`, `api/ShadowRoot.json`,
`api/HTMLSlotElement.json`, `api/HTMLButtonElement.json`,
`api/CommandEvent.json`, `api/MutationObserver.json`,
`api/CustomElementRegistry.json`, `api/HTMLElement.json`,
`html/elements/button.json`, `css/selectors/state.json`.

**Frameworks**
- [React 19 release post](https://react.dev/blog/2024/12/05/react-19#support-for-custom-elements),
  [react-dom components](https://react.dev/reference/react-dom/components#custom-html-elements).
- [Vue: Vue and Web Components](https://vuejs.org/guide/extras/web-components.html).
- [Angular: CUSTOM_ELEMENTS_SCHEMA](https://angular.dev/api/core/CUSTOM_ELEMENTS_SCHEMA).
- [Custom Elements Everywhere](https://custom-elements-everywhere.com/) and
  [its tests](https://github.com/webcomponents/custom-elements-everywhere/tree/main/libraries).

**Manifest:** [custom-elements-manifest `schema.d.ts`](https://github.com/webcomponents/custom-elements-manifest/blob/main/schema.d.ts)
(repo last commit 2024-10-02).

**Local probes:** headless Chromium 145.0.7632.6 through Playwright 1.58.0,
against `dist/js/html.style.components.classic.js` at `342ce01`. The probes
were not run in Firefox or WebKit.
