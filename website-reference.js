/**
 * The pages that the build writes whole: one for each element, and one for each
 * task under Replace. Also the catalog on elements.html, and the list in
 * llms.txt.
 *
 * Names, types, and descriptions come from the JSDoc tags in src/components/,
 * through custom-elements.json. Defaults of the CSS settings come from the
 * var() that uses them. Only the explanation and the examples are written by
 * hand, in src/reference/<element>.html. So nothing here can describe an
 * attribute that doesn't exist, or miss one that does.
 */

const fs = require('fs');
const path = require('path');

const TEXTS = 'src/reference';
const REPLACE = 'src/replace';

/** Methods and fields that the browser calls or reads, never a page. */
const PLATFORM_MEMBERS = new Set(['formAssociated', 'formResetCallback', 'formStateRestoreCallback', 'role']);

const escape = (text) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** JSDoc text: escaped, one line, with `code` as <code>. */
const prose = (text) => escape(text.replace(/\s+/g, ' ').trim()).replace(/`([^`]+)`/g, '<code>$1</code>');

const plain = (text) => escape(text.replace(/\s+/g, ' ').replace(/`/g, '').trim());

/**
 * What a setting falls back to, read from the code that uses it. A setting used
 * with more than one fallback, such as one for each variant, has no single
 * default, so it gets none.
 */
function defaultOf(name, sources) {
  const found = new Set();
  for (const source of sources) {
    let from = 0;
    for (;;) {
      const at = source.indexOf(`var(${name},`, from);
      if (at === -1) break;
      const start = at + `var(${name},`.length;
      let depth = 1;
      let end = start;
      while (depth > 0 && end < source.length) {
        if (source[end] === '(') depth++;
        if (source[end] === ')') depth--;
        end++;
      }
      found.add(source.slice(start, end - 1).replace(/\s+/g, ' ').trim());
      from = end;
    }
  }
  // A shadow component repeats the token's value, for a page without the
  // stylesheet. Such a page is not what the reference describes.
  return found.size === 1 ? [...found][0].replace(/^var\((--[\w-]+)(?:, [^)]*)?\)$/, '$1') : '';
}

/** Every element in the manifest, grouped by the module that defines it. */
function readElements(manifestPath) {
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  const css = fs.readFileSync('src/css/html.style.css', 'utf8');
  const pages = [];

  for (const module of manifest.modules) {
    const declared = (module.declarations ?? []).filter((d) => d.customElement && d.tagName);
    if (declared.length === 0) continue;
    const file = path.basename(module.path);
    const source = fs.readFileSync(path.join('src/components', file), 'utf8');
    const tag = path.basename(file, '.js');

    const main = declared.find((d) => d.tagName === tag);
    if (!main) throw new Error(`${file} must define <${tag}>, which its page is named for.`);

    const classBody = source.slice(source.indexOf(`class ${main.name} `));
    pages.push({
      tag,
      main,
      // Helpers, such as hs-option, are described on the page of their parent.
      helpers: declared.filter((d) => d !== main),
      kind: /attachShadow\(|extends LitElement/.test(source)
        ? 'Shadow DOM'
        : /^class \w+ extends HTMLElement \{\}/.test(classBody)
          ? 'CSS only'
          : 'Light DOM',
      sources: [css, source],
    });
  }
  return pages.sort((a, b) => a.tag.localeCompare(b.tag));
}

function describe(element, item, kind) {
  if (!item.description) {
    throw new Error(`<${element.tagName}> has no description for the ${kind} "${item.name}". Add it in src/components/.`);
  }
  return prose(item.description);
}

/** The lists for one element. `level` is the heading level under it. */
function reference(element, sources, level) {
  const id = (name) => `${element.tagName}-${name}`;
  const list = (title, name, items) =>
    items.length === 0
      ? ''
      : `    <h${level} id="${id(name)}">${title}</h${level}>\n    <dl class="api">\n` +
        items.map(([term, text]) => `      <dt>${term}</dt>\n      <dd>${text}</dd>\n`).join('') +
        '    </dl>\n';

  const code = (text) => `<code>${escape(text)}</code>`;
  const typed = (item) =>
    code(item.name) + (item.type?.text ? ` <span class="muted">${escape(item.type.text.replace(/\s*\|\s*/g, ' | '))}</span>` : '');

  const members = (element.members ?? []).filter(
    (m) =>
      m.privacy !== 'private' && !/^[_#]/.test(m.name) && !PLATFORM_MEMBERS.has(m.name) &&
      // Same name and meaning as the attribute, which is listed already.
      !m.attribute
  );
  const isMethod = (m) => m.kind === 'method' || /=>/.test(m.type?.text ?? '');
  const signature = (m) => `${m.name}(${(m.parameters ?? []).map((p) => p.name).join(', ')})`;

  return [
    list('Attributes', 'attributes', (element.attributes ?? []).map((a) => [typed(a), describe(element, a, 'attribute')])),
    list(
      'Content',
      'content',
      (element.slots ?? []).map((s) => [s.name ? code(`slot="${s.name}"`) : 'Between the tags', describe(element, s, 'slot')])
    ),
    list('Events', 'events', (element.events ?? []).map((e) => [code(e.name), describe(element, e, 'event')])),
    list(
      'Methods',
      'methods',
      members.filter(isMethod).map((m) => [code(signature(m)), describe(element, m, 'method')])
    ),
    list(
      'Properties',
      'properties',
      members.filter((m) => !isMethod(m)).map((m) => [typed(m), describe(element, m, 'property')])
    ),
    list(
      'CSS settings',
      'settings',
      (element.cssProperties ?? []).map((p) => {
        const fallback = defaultOf(p.name, sources);
        return [
          code(p.name),
          describe(element, p, 'CSS setting') + (fallback ? ` <span class="muted">Default: ${code(fallback)}</span>` : ''),
        ];
      })
    ),
    list(
      'Parts',
      'parts',
      (element.cssParts ?? []).map((p) => [code(`::part(${p.name})`), describe(element, p, 'part')])
    ),
  ].join('');
}

/**
 * <example-code> in a text holds markup once. The page gets it twice: running,
 * and as code to copy. With `code-only` it does not run.
 */
function examples(tag, text) {
  let count = 0;
  return text.replace(/^<example-code( code-only)?>\n([\s\S]*?)\n<\/example-code>$/gm, (_, codeOnly, markup) => {
    const id = `${tag}-example-${++count}`;
    const code = `<div class="snippet"><pre><code id="${id}">${escape(markup)}</code></pre><hs-copy for="${id}">Copy</hs-copy></div>`;
    return codeOnly ? code : `<div class="example">\n${markup}\n</div>\n${code}`;
  });
}

const link = (tag, current) =>
  `<li><a href="${tag}.html"${current ? ' aria-current="page"' : ''}><code>&lt;${tag}&gt;</code></a></li>`;

/** The page of each element, as { 'hs-tabs.html': html }. */
function elementPages(elements, partials, fill) {
  const pages = {};
  const texts = new Set(fs.readdirSync(TEXTS).filter((f) => f.endsWith('.html')));

  for (const { tag, main, helpers, kind, sources } of elements) {
    if (!texts.delete(`${tag}.html`)) {
      throw new Error(`<${tag}> has no page. Write ${TEXTS}/${tag}.html, with at least one <example-code>.`);
    }
    if ([main, ...helpers].some((d) => !d.summary)) {
      throw new Error(`Every element in ${tag}.js needs a @summary: it is the first line of its page.`);
    }
    const text = fs.readFileSync(path.join(TEXTS, `${tag}.html`), 'utf8').trimEnd();
    if (!text.includes('<example-code')) throw new Error(`${TEXTS}/${tag}.html has no <example-code>.`);

    const content = fill(partials['website-element'], {
      tag,
      kind,
      summary: prose(main.summary),
      text: examples(tag, text),
      reference: [
        reference(main, sources, 3),
        ...helpers.map(
          (d) =>
            `    <h3 id="${d.tagName}"><code>&lt;${d.tagName}&gt;</code></h3>\n    <p>${prose(d.summary)}</p>\n` +
            reference(d, sources, 4)
        ),
      ]
        .join('')
        .trimEnd(),
      siblings: elements.map((e) => `        ${link(e.tag, e.tag === tag)}`).join('\n'),
    });
    pages[`${tag}.html`] = fill(partials['website-page'], {
      source: `${TEXTS}/${tag}.html and src/components/${tag}.js`,
      file: `${tag}.html`,
      title: tag,
      description: plain(main.summary),
      content: content.trimEnd(),
    });
  }
  if (texts.size > 0) throw new Error(`${TEXTS}/ describes an element that does not exist: ${[...texts].join(', ')}`);
  return pages;
}

/**
 * The Replace pages: one for each file in src/replace/. Each is written by hand
 * except the examples and the page around it. The heading and the first
 * paragraph are also the title and the description.
 */
function replacePages(partials, fill) {
  const pages = {};
  for (const file of fs.readdirSync(REPLACE).filter((f) => f.endsWith('.html'))) {
    const text = fs.readFileSync(path.join(REPLACE, file), 'utf8').trimEnd();
    const inner = (pattern, what) => {
      const found = text.match(pattern);
      if (!found) throw new Error(`${REPLACE}/${file} needs ${what}.`);
      // The text goes into <title> and into content="..." attributes. Removing
      // tags once can still leave a "<" (for example "<<b>script>"), and a '"'
      // would end the attribute, so escape what is left. "&" is not escaped:
      // the source is HTML, so an "&" there already starts an entity.
      return found[1]
        .replace(/<[^>]+>/g, '')
        .replace(/\s+/g, ' ')
        .trim()
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    };
    // Every Replace page has these four parts (docs/site-structure.md). It is
    // honest only if it always says what you still give up.
    for (const [id, what] of [
      ['today', 'what you use today'],
      ['now', 'what the browser does now'],
      ['adds', 'what html.style adds'],
      ['give-up', 'what you still give up'],
    ]) {
      inner(new RegExp(`<h2 id="${id}">([\\s\\S]*?)</h2>`), `<h2 id="${id}">, ${what}`);
    }
    pages[file] = fill(partials['website-page'], {
      source: `${REPLACE}/${file}`,
      file,
      title: inner(/<h1>([\s\S]*?)<\/h1>/, 'an <h1>'),
      description: inner(/<p class="lede">([\s\S]*?)<\/p>/, 'a <p class="lede">'),
      content: examples(path.basename(file, '.html'), text),
    });
  }
  return pages;
}

/** Replace what is between two lines, and keep the lines. */
function between(file, text, start, end, content) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from + start.length);
  if (from === -1 || to === -1) throw new Error(`${file} needs "${start.trim()}", then "${end.trim()}".`);
  return `${text.slice(0, from + start.length)}${content}${text.slice(to)}`;
}

/** The cards on elements.html. */
const catalog = (elements, html) =>
  between(
    'website/elements.html',
    html,
    '<!-- Catalog: written by build.js from src/components/. -->\n',
    '    <!-- End of catalog. -->',
    '    <div class="card-grid">\n' +
      elements
        .map(
          ({ tag, main, kind }) =>
            `      <article class="card"><h3><a href="${tag}.html"><code>&lt;${tag}&gt;</code></a></h3><p>${prose(main.summary)}</p><p><hs-badge>${kind}</hs-badge></p></article>\n`
        )
        .join('') +
      '    </div>\n'
  );

/** The list in llms.txt: an agent finds the page of an element in one step. */
const agentList = (elements, text) =>
  between(
    'website/llms.txt',
    text,
    '## Elements\nEach page has examples and every attribute, event, method, and CSS setting.\n',
    '\n## ',
    elements
      .map(({ tag, main }) => `- https://html.style/${tag}: ${main.summary.replace(/`/g, '')}\n`)
      .join('')
  );

module.exports = { readElements, elementPages, replacePages, catalog, agentList };
