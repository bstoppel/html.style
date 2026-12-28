# Tailwind, React, Vue, Svelte, and UI SDK

> Research note, not a decision record. Written 2026-12-28. Question from the
> maintainer: add these five to the research. It feeds the Replace section in
> [site-structure.md](../site-structure.md).
>
> Versions: Tailwind CSS 4.3.5, React 19.3.1, Vue 3.5.48 (3.6 is a release
> candidate), Svelte 5.63.0, UI SDK 0.1.0-beta.26. Browser support is from
> web-features 3.51.0, against the floor in
> [ADR-0004](../adr/0004-browser-floor-and-yearly-release.md). "At the floor"
> means that every floor browser has it.

## Short answer

- **They are not one kind of thing.** Tailwind is a way to write CSS. React, Vue,
  and Svelte keep a page in step with its data. UI SDK is component behavior.
  Replace has to answer each separately.
- **Tailwind is the easiest to replace on features.** Its case now rests on how
  people work, not on what CSS lacks.
- **The core of React, Vue, and Svelte is not replaceable yet.** No browser
  updates a page from data by itself. The parts around that core are: dialogs,
  popups, transitions, and the base of a router.
- **UI SDK is the closest to html.style, and the one to watch.** It is for AI
  agents, has web components, and works with no build step. It also builds in
  script some of what the browser already does, such as the modal dialog.

## What each one is for

| | Job | Needs a build | Runs in the browser |
|---|---|---|---|
| Tailwind | Style with utility classes | Yes, for production | CSS only |
| React | Page from data, components | In practice | About 69 kB |
| Vue | Page from data, components | [No](https://vuejs.org/guide/extras/ways-of-using-vue.html) | About 23 kB |
| Svelte | Page from data, components | Yes, it is a compiler | About 22 kB |
| UI SDK | Component behavior | [No](https://ui-sdk.dev/web.md) | 83 kB for one dialog |
| html.style | Styled HTML, some components | No | 16 kB for all fifteen elements, or none |

Sizes are gzipped JavaScript, measured on 2026-12-28. The html.style figure is
`dist/js/html.style.components.js`, gzipped. The first three are a
counter button, bundled with esbuild. UI SDK is what a page downloads from
`ui-sdk.dev`, in 35 files. It shares code between components, so the second one
costs less: a dialog and tabs are 94 kB, and a select makes it 126 kB. A bundled
app would download less. Its components also do more than ours.

## Tailwind

**What people get.** Its own list: faster work, safer changes, easier upkeep,
code that you can copy between projects, and CSS that stops growing
([docs](https://tailwindcss.com/docs/styling-with-utility-classes)). Most of
those are about not naming things and not breaking another page.

| Used for | The platform now | At the floor |
|---|---|---|
| Theme values | Custom properties, `@property` | Yes |
| Shades and hover colors | OKLCH, relative colors, `color-mix()` | Yes |
| Dark mode | `light-dark()` | Yes |
| Order of styles | `@layer` | Yes |
| Styles that stay in one part of a page | `@scope`, nesting | Yes |
| Responsive parts | Container queries | Yes |
| Reusable groups of styles | `@mixin` | No browser |
| Conditions in a value | `if()`, `@function` | No, Firefox lacks both |

**What you give up.** A shared vocabulary that people and AI models know, and one
scale that stops one-off values. Tokens cover the scale only if people use them.

**For html.style.** The [mission](../mission.md) rejects utility classes, and
nothing here changes that. Compare still says "If you want utilities as the
language, use Tailwind". That is honest, and can stay.

## React, Vue, and Svelte

Vue's own docs name what an app needs and the platform lacks: templates,
reactive state, and efficient server rendering
([Vue and Web Components](https://vuejs.org/guide/extras/web-components.html#web-components-vs-vue-components)).
The support data agrees.

| Used for | The platform now | At the floor |
|---|---|---|
| Update the page when data changes | Signals are a [stage 1 proposal](https://github.com/tc39/proposals/blob/main/stage-1-proposals.md) | No browser |
| State shared across a page | Custom events, `EventTarget`. No reactive store | Partly |
| Templates with data | `<template>` clones markup and binds nothing | Partly |
| Replace part of a page with new HTML | `<template for>` | No, Chrome and Edge only |
| Move an element and keep its state | `moveBefore()` | No, Safari lacks it |
| Client-side routes | Navigation API and `URLPattern` | Yes, the parts and not a router |
| Animate between pages | Cross-document view transitions | Yes |
| Animate a change in a page | `startViewTransition()`, `@starting-style` | Yes |
| Render outside the parent (portal) | Top layer: `<dialog>` and `popover` | Yes |
| Reusable components | Custom elements, declarative shadow DOM | Yes, and you write the rendering |
| Styles that stay in a component | Shadow DOM, `@scope` | Yes |
| Form state and errors | Constraint validation, `:user-invalid` | Yes, for one form |

**They build on the platform too.** React 19.3 added `<ViewTransition>`, which
calls the browser's `startViewTransition()`, and turned on its Trusted Types
support ([changelog](https://github.com/facebook/react/blob/main/CHANGELOG.md)).
A framework user benefits from learning the platform, which is a better message
than "instead of".

**Our components work in all three.** See [frameworks.md](../frameworks.md) for
the setup.

**For html.style.**

- "Still missing" is right about data and shared state. **Client-side routing
  is halfway, not missing:** the browser parts are at the floor. What is missing
  is the rest of a router, such as nested layouts and loading data. The site plan
  first listed routing as missing, and now says halfway.
- Many sites need no router at all. Separate pages with a transition between them
  now work in every floor browser.

## UI SDK

[ui-sdk.dev](https://ui-sdk.dev/) is from Vercel Labs. The
[repository](https://github.com/vercel-labs/ui) dates from October 2026, has an
Apache-2.0 license, and is in beta.

**What it is.** About fifty behaviors, such as `createPopup` and
`createTypeahead`. An agent joins them into a component, which then renders in
React, Vue, Svelte, Solid, Angular, or as web components. It also ships more than
fifty finished components.

### Where it agrees with us

- AI agents are the first reader.
- Web components in light DOM, around the author's own `<button>` and `<input>`.
- One script tag and one stylesheet, a cascade layer, and
  `custom-elements.json`.
- Popups use the browser's top layer.

### Where it differs

| | UI SDK | html.style |
|---|---|---|
| Modal dialog | A custom element with `popover="manual"`. Script makes the page inert and holds focus | A native `<dialog>` |
| Popup position | Script sets `left` and `top` | CSS anchor positioning |
| Before the script runs | Native buttons and inputs show, and do not respond yet | Semantic HTML is styled. Shadow components are blank |
| From `file://` | [No](https://ui-sdk.dev/web.md), modules need a server | Yes |
| Strict policy | A dialog opened under our Trusted Types policy. A strict `style-src` needs a setup tag | Tested in CI, for scripts |
| Range | Date picker, color picker, tree, drawer, and more | Fifteen elements |

The dialog row was checked in Chromium: with the dialog open, the page has no
`<dialog>` and nothing matches `:modal`. Building it this way lets one behavior
serve every framework. Our mission rules it out for us.

### Its claim about agents

It says that an agent works a page more than twice as fast, at less than half the
cost. Its [published numbers](https://ui-sdk.dev/docs/agents) are stronger: 2
tool calls instead of 17, and 82 to 85% cheaper. Two limits:

- It is their own test: one task, and three runs for each result.
- **They say that the components are not the reason.** With ordinary browser
  tools, their page cost about as much as the others. The gain comes from a
  script that lists each component's state and actions for the agent.

That script can also register with the browser through WebMCP. Chrome has WebMCP
as a [trial](https://developer.chrome.com/blog/ai-webmcp-origin-trial), and the
support data lists it in no browser. It is too early to use, and worth a row in
the yearly list.

## What to take from this

These are recommendations. The maintainer decides.

1. **Split Replace by job, then name the products inside.** "Style a page"
   answers Tailwind. "Open a dialog" answers UI SDK and its kind. "Update a page
   from data" says to keep React, Vue, or Svelte.
2. **Publish files at an address that includes the version.** UI SDK does this,
   and its files never change. Today `html.style/css/html.style.css` changes with
   every deploy. This also fixes step 1 of the site plan.
3. **Give agents one complete file.** UI SDK's `web.md` has setup, rules, and
   every component. Our `llms.txt` could link to the same, generated from the
   components.
4. **Do not copy the behavior library.** A date picker or a tree is a fair reason
   to use UI SDK beside html.style, and the site can say so.
5. **Review this page each year.** WebMCP and signals would change it the most.
   The sizes, versions, and UI SDK's agent numbers are from 2026-12-28 and will
   go stale.

## Not covered

- How many people use each one. The 2026 survey results were not available from
  a source that could be checked.
- Accessibility of UI SDK with a screen reader.
- Next.js, Nuxt, SvelteKit, and other tools built on these.
