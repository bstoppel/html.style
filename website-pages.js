/**
 * The site's sections, and the header and footer they produce.
 *
 * The pages in website/ are committed, plain HTML that works without a build.
 * build.js writes only the shared parts into them: everything before <main>
 * and after it inside .page-layout. The rest of each page is edited by hand.
 *
 * docs/site-structure.md says why there are five sections.
 */

/** The first page of a section is where the main navigation goes. */
const SECTIONS = [
  { name: 'Start', pages: [['getting-started.html', 'Get started'], ['cookbook.html', 'Cookbook']] },
  { name: 'Replace', pages: [['dialogs.html', 'Dialogs'], ['compare.html', 'Compare']] },
  { name: 'Platform', pages: [['platform-2026.html', '2026 platform'], ['support.html', 'Browser support']] },
  {
    name: 'Reference',
    pages: [
      ['elements.html', 'Elements'],
      ['style.html', 'Style'],
      ['extend.html', 'Extend'],
      ['agents.html', 'For agents'],
    ],
  },
  { name: 'Why', pages: [['mission.html', 'Mission']] },
];

/** They have the header and footer, but belong to no section. */
const OUTSIDE = ['index.html', '404.html'];

/** They leave before anyone can see a header. */
const REDIRECTS = ['docs.html', 'components.html'];

// Labels and hrefs go into the HTML as they are, without escaping: they come
// only from the fixed list above. Escape them if they ever come from elsewhere.
const link = ([href, label], current) =>
  `<li><a href="${href}"${current ? ` aria-current="${current}"` : ''}>${label}</a></li>`;

const indent = (lines, by) => lines.map((line) => ' '.repeat(by) + line).join('\n');

/** build.js writes these whole: see website-reference.js. */
const isElementPage = (file) => /^hs-[\w-]+\.html$/.test(file);

/** The page that the navigation shows for this one. */
const listedAs = (file) => (isElementPage(file) ? 'elements.html' : file);

/** The text for each slot of the two partials, for one page. */
function slots(file) {
  const isHere = ([href]) => href === file;
  const section = SECTIONS.find((s) => s.pages.some(([href]) => href === listedAs(file)));

  return {
    // "true" says that the visitor is inside the section, but on another page.
    sections: indent(
      SECTIONS.map((s) => link([s.pages[0][0], s.name], isHere(s.pages[0]) ? 'page' : s === section && 'true')),
      14
    ),
    // One link to the page you are on is no navigation, so a section with one
    // page gets none.
    'section-nav':
      section?.pages.length > 1
        ? indent(
            [
              `<nav class="section-nav" aria-label="${section.name}">`,
              '  <div class="center center--wide">',
              '    <ul class="cluster">',
              ...section.pages.map((p) => `      ${link(p, isHere(p) ? 'page' : p[0] === listedAs(file) && 'true')}`),
              '    </ul>',
              '  </div>',
              '</nav>',
            ],
            4
          )
        : '',
    'site-map': indent(
      SECTIONS.flatMap((s) => [`<li>${s.name}`, '  <ul>', ...s.pages.map((p) => `    ${link(p)}`), '  </ul>', '</li>']),
      14
    ),
  };
}

/** The page with its shared parts written again. `fill` puts text in slots. */
function writeSharedParts(file, html, partials, fill) {
  if (REDIRECTS.includes(file)) return html;
  if (!OUTSIDE.includes(file) && !SECTIONS.some((s) => s.pages.some(([href]) => href === listedAs(file)))) {
    throw new Error(`website/${file} is in no section, so nothing links to it. Add it to website-pages.js.`);
  }

  const text = slots(file);
  let header = fill(partials['website-header'], text).trimEnd();
  let footer = fill(partials['website-footer'], text).trimEnd();
  if (file === '404.html') {
    // It answers for any address, such as /releases/x/y.css, where a relative
    // link would point into a folder that doesn't exist.
    const fromRoot = (part) => part.replace(/\b(href|src)="(?!https?:|\/|#)/g, '$1="/');
    header = fromRoot(header);
    footer = fromRoot(footer);
  }

  const parts = html.match(
    /^([\s\S]*?<div class="page-layout">\n)[\s\S]*?( *<main id="main-content">[\s\S]*<\/main>\n)[\s\S]*?(\n  <\/div>\n  <script[\s\S]*)$/
  );
  if (!parts) {
    throw new Error(`website/${file} must have <main id="main-content"> in <div class="page-layout">, then the scripts.`);
  }
  return `${parts[1]}${header}\n${parts[2]}${footer}${parts[3]}`;
}

module.exports = { SECTIONS, OUTSIDE, REDIRECTS, isElementPage, writeSharedParts };
