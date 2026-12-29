# html.style marketing site

Complete static drop-in. Copy **every file** into `website/` on
[github.com/bstoppel/html.style](https://github.com/bstoppel/html.style),
replacing the current files. This is the folder behind
[html.style](https://html.style/). `docs.html` and `components.html`
redirect so old links keep working.

Pages use relative URLs, except `404.html`. The host serves `404.html` for any
missing address, also inside folders such as `/releases/x/`, so its links and
assets start with `/` on purpose. It therefore works only when the site is
served from the root of a domain, not from disk or a sub-path. Don't make its
URLs relative: `npm run build` writes its header and footer from the root.

The header, the section links, and the footer of every page are written by
`npm run build`. Edit `src/partials/website-header.html`,
`src/partials/website-footer.html`, or `website-pages.js` (the list of sections),
never the copies in the pages. A new page needs an entry in `website-pages.js`.

| File | Role |
| --- | --- |
| index.html | Home |
| getting-started.html | Install |
| style.html | Tokens, layers, atoms |
| elements.html | hs-* catalog. The build writes the cards |
| hs-*.html | One page for each element. The build writes them from `src/reference/` and `src/components/`: never edit one |
| extend.html | Extension ladder |
| cookbook.html | Article / settings / pricing |
| dialogs.html | Replace: dialogs. The build writes it from `src/replace/`: never edit it |
| compare.html | vs Pico, Open Props, Web Awesome, Tailwind, daisyUI |
| agents.html | CEM, llms.txt, system prompt |
| support.html | 2026 browser floor |
| platform-2026.html | What became Baseline in 2026, what html.style uses, what is queued for 2027 |
| mission.html | Why html.style exists |
| 404.html | Not found page; uses URLs from the root (see above) |
| docs.html / components.html | Redirects for older links |
| logo.svg | Header wordmark: "html.style" in Nabla (OFL 1.1), as outlines |
| custom-elements.json | CEM for agents and editors |
| llms.txt | Agent index |
| releases/ | One folder for each release. Never edit one: pages link to it. `npm run release` adds one |
| _headers | Tells browsers to keep release files for a year |

Refresh `css/html.style.css`, `js/`, and `custom-elements.json` from library
`dist/` when you cut a release — copy `dist/custom-elements.json` verbatim,
never hand-edit it, or it drifts from what the npm package actually ships.
