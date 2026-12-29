# Site structure

How [html.style](https://html.style/) is organized, and where each fact lives.
It follows from the [mission](mission.md): the site teaches the platform, and a
visitor never needs the repository.

**Status: approved on 2026-12-28.** The site changes one step at a time, in the
[order of work](#order-of-work).

## What was wrong before

- **Nobody could finish Get started** (fixed in step 1). It said to link `css/html.style.css` but not
  where to get the file. It also said to run `npm install @bstoppel/html.style`,
  and that package is not published yet.
- **The teaching is hard to find** (fixed in step 2). The page about what the
  platform can do now was not in the navigation.
- **Nothing says what a feature replaces.** Compare rates html.style against
  other libraries. It does not start from what a visitor builds today.
- **The reference is in the README** (fixed in step 3). Attributes, events, and
  examples for each element were there. The site had a demo and one line for each.
- **Facts are written twice and have drifted** (elements fixed in step 3). The
  README said that there were eleven elements. The site said fifteen.

## Five sections

```mermaid
flowchart LR
  home[Home] --> start[Start]
  home --> replace[Replace]
  home --> platform[Platform]
  home --> reference[Reference]
  home --> why[Why]
  start -->|I have a page| reference
  replace -->|how the feature works| platform
  replace -->|use it now| reference
  platform -->|not there yet| why
```

| Section | The visitor asks | Pages |
|---|---|---|
| **Start** | How do I get a working page? | Get started, Cookbook, Use it in a framework |
| **Replace** | What can I stop using? | One page for each task, and one for what is still missing |
| **Platform** | What can the browser do now? | One page for each year, and browser support |
| **Reference** | What is the exact name? | Elements, tokens, layout, extending, for agents |
| **Why** | Why should I trust this? | Mission, and how it is released, which is new |

The navigation shows these five, then GitHub.

### Home

One idea per screen, in this order:

1. The claim: you need a framework for less every year.
2. Proof: plain HTML beside the page it makes.
3. What you can stop using, with links into Replace.
4. What is still missing. Saying it on the front page is what makes the claim
   believable.
5. Get started.

### Replace

This is the center of the site, and it is new. Each page covers one task, because
a visitor knows that they need a dialog, not which feature provides it.

1. **What you use today,** such as a dialog from a component library.
2. **What the platform does now,** with a live example in plain HTML.
3. **What html.style adds,** if anything.
4. **What you still give up.** Every page has this part.

The first tasks are the ones that the mission names: styling, dialogs, menus, and
theming. Tooltips, tabs, form validation, and page transitions come next.

**Still missing** lists what a framework does better today: state shared across a
page, and updating the page from data. It says to use the framework for these.
Routing is halfway: the browser has the parts, but not a complete router.

[The framework research](research/frameworks.md) has the evidence for Tailwind,
React, Vue, Svelte, and UI SDK.

Compare becomes part of this section. Its advice to use Tailwind if you want
utilities stays only if it is still true under the mission.

## Where each fact lives

Each fact has one source. The build writes every other copy, and
`npm run build:check` fails when a copy is out of date.

| Fact | Source | Written into |
|---|---|---|
| Attributes, events, slots, and properties of an element | JSDoc tags on each class in `src/components/` | `custom-elements.json`, and a page for each element |
| Defaults of an element's CSS settings | The CSS that uses them | The page of the element |
| Explanation and examples of an element | `src/reference/<element>.html`. An example is written once, and shown running and as code | The page of the element |
| What an element is, in one line | Its `@summary` tag | Its page, the catalog, and `llms.txt` |
| Number of elements | `src/components/` | Any page that states it |
| Browser floor | `docs/standards/<year>.md` | Browser support, `llms.txt`, README |
| Features of a year | `docs/standards/<year>.md` | The Platform page for the year |
| Mission | `docs/mission.md` | The mission page |
| Header, navigation, footer | `src/partials/website-*.html`, and `website-pages.js` for the sections | Every page |
| How to use anything | The site | Nowhere else. The README links to it |

The site keeps its rule: the published pages are plain HTML files that work
without a build step. Only this repository runs the build.

The mission rules out build-time complexity without a clear benefit. Here the
benefit is ending the drift described above: the README and the site
disagreed on the number of elements. The build writes its copies into committed
files, so nobody who uses html.style needs a build step.

### The README

It keeps what a contributor needs, and what npm and GitHub show: what html.style
is, how to install it, and a link to the site. Usage and reference move out.

The decision records and research stay in the repository. They are for people who
change html.style, not for people who use it.

## Where the current pages go

| Page now | Becomes |
|---|---|
| `getting-started.html`, `cookbook.html` | Start |
| `compare.html` | Replace. The old address redirects |
| `platform-2026.html`, `support.html` | Platform |
| `elements.html`, `style.html`, `extend.html`, `agents.html` | Reference |
| `mission.html` | Why |
| `components.html`, `docs.html` | Nothing. They stay redirects to `elements.html` and `getting-started.html`, and get no header |
| README usage and component sections | Reference |
| `docs/frameworks.md` | Start: Use it in a framework |

Addresses do not change unless the table says so.

## Order of work

Each step is one pull request that leaves the site better by itself.

1. **Make Get started work.** Done: each release has a permanent address and a
   ZIP on the site. The npm steps are gone until the package is published.
2. **One header, navigation, and footer,** with the five sections. Done: the
   build writes them into each page in `website/`, so the pages stay committed
   plain HTML. `website-pages.js` lists the sections and their pages, and the
   build fails for a page that is in no section.
3. **Reference generated from the components.** Done: each element has a page,
   such as [html.style/hs-dialog](https://html.style/hs-dialog). The README only
   says what html.style is and how to get it.
4. **The first Replace page: dialogs.** Written:
   [html.style/dialogs](https://html.style/dialogs). The build makes it from
   `src/replace/dialogs.html`. Agree on its shape before writing more.
5. **The other three tasks, Still missing, and the new home page.**
6. **Platform pages generated from the yearly list.**

## Decisions

The maintainer decided these on 2026-12-28.

1. **The five sections** are Start, Replace, Platform, Reference, and Why.
2. **Before npm, a visitor gets the files from the site:** a permanent address
   for each release, and a ZIP
   ([ADR-0004](adr/0004-browser-floor-and-yearly-release.md)).
3. **The site names products,** such as React, Tailwind, and UI SDK, because
   people search for those names. Each claim about a product needs a source and a
   date.
