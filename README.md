# html.style

Styled HTML, with no classes to learn and no build step. It shows what browsers
can do now, so that you need a framework less.

**[html.style](https://html.style/)** has everything you need to use it:

- [Get started](https://html.style/getting-started): a styled page in a few minutes
- [Elements](https://html.style/elements): every `<hs-*>` element, with examples
- [Style](https://html.style/style): colors, spacing, layout, and dark mode
- [Browser support](https://html.style/support)
- [Why it exists](https://html.style/mission)

## The Idea

Write plain HTML. It comes out styled.

```html
<h1>Settings</h1>
<form>
  <label for="email">Email</label>
  <input id="email" type="email" required>
  <button>Save</button>
</form>
<details><summary>Advanced</summary>Nothing to see yet.</details>
```

No classes, no components, no vocabulary. The stylesheet styles the elements
themselves, so a document written from nothing but the HTML spec renders themed,
accessible, and dark-mode aware. The framework targets a web where machines write
most of the HTML. A model already knows the specification, so the framework needs
no training and no configuration.

The `<hs-*>` elements add what HTML does not have yet, such as tabs, or what
takes a script to get right, such as a toast. You never have to use one.

## Install

Link to a release. Its files never change:

```html
<link rel="stylesheet" href="https://html.style/releases/2026.1798442474.0/css/html.style.css">
<script defer src="https://html.style/releases/2026.1798442474.0/js/html.style.components.classic.js"></script>
```

Or download [html.style-2026.1798442474.0.zip](https://html.style/releases/2026.1798442474.0/html.style-2026.1798442474.0.zip)
and open `html.style/index.html`. It works from disk.

The npm package is not published yet.

## What is in the ZIP

The ZIP holds `dist/`, which the build makes from `src/`:

```
html.style/
├── dist/                             # What you copy — everything below is generated
│   ├── css/html.style.css            # Framework styles
│   ├── js/
│   │   ├── html.style.js             # Optional enhancements, as an ES module
│   │   ├── html.style.classic.js     # Same, as a classic script for file:// pages
│   │   ├── html.style.theme.js       # Applies the stored theme before first paint
│   │   ├── html.style.components.js  # All components, one ES module bundle
│   │   └── html.style.components.classic.js  # Same, for file:// pages
│   ├── components/                   # Individual component modules
│   ├── custom-elements.json          # Manifest — editor completion for <hs-*>
│   ├── index.html                    # Starter template
│   ├── examples.html                 # Showcase of every pattern
│   ├── example-vanilla.html          # Minimal no-build page
│   ├── template-landing.html         # Landing page example
│   ├── template-blog.html            # Blog layout example
│   ├── 404.html
│   ├── icons.html                    # Makes every icon file from your logo
│   ├── favicon.svg, favicon.ico, apple-touch-icon.png, icon-*.png
│   ├── site.webmanifest
│   └── robots.txt
├── src/                              # The only hand-edited tree
│   ├── css/, js/, components/        # Sources for the above
│   ├── partials/                     # Build-time HTML partials
│   └── *.html                        # Page sources
└── docs/                             # Guides, decisions (adr/), and yearly feature lists (standards/)
```

To use your own logo, open `icons.html`, choose an SVG, and download the icon
files.

## Browser support

The floor is the last release of each browser in the year:

- **Chrome/Edge**: 159+
- **Firefox**: 162+
- **Safari**: 27.3+

There are no polyfills. [What the floor includes](https://html.style/support) is
on the site, and [the full list](docs/standards/2026.md) is in this repository.

## Privacy

The library collects nothing and sends nothing. It stores one thing in the
browser: the theme that someone chose with `<hs-theme-toggle>`.

## Version

A version is the year, then the time of the release: `2026.<time>.0`. Each year
ends with one locked release, which then gets only fixes
([ADR-0004](docs/adr/0004-browser-floor-and-yearly-release.md)).

## Contributing

Read [CONTRIBUTING.md](CONTRIBUTING.md) first. [The mission](docs/mission.md) says
what fits the project, and [the decision records](docs/adr/README.md) say why it
is built the way it is.

## License

MIT. See [LICENSE](LICENSE).

## Acknowledgments

- [HTML5 Boilerplate](https://html5boilerplate.com/) gave the first idea
- [Every Layout](https://every-layout.dev/) is the source of the layout classes
- [Atomic Design](https://atomicdesign.bradfrost.com/) is the source of the layers
