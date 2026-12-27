/**
 * Documentation checker
 *
 *   node check-docs.js
 *
 * Verifies the claims in the Markdown that a machine can verify. It does not
 * judge prose — it catches the specific way these docs have gone wrong
 * repeatedly: naming a file that does not exist, linking to a heading that was
 * renamed, documenting a script that was removed, and describing a component
 * layer that has moved on.
 *
 * No dependencies, consistent with the rest of the project.
 */

const fs = require('fs');
const path = require('path');

const ADR_DIR = 'docs/adr';

/** Read from disk, not listed by hand, so a new ADR cannot skip the checks. */
function adrFiles() {
  return fs
    .readdirSync(ADR_DIR)
    .filter((name) => /^\d{4}-.+\.md$/.test(name))
    .map((name) => `${ADR_DIR}/${name}`);
}

const DOCS = [
  'README.md',
  'CLAUDE.md',
  'CONTRIBUTING.md',
  'tests/README.md',
  'docs/mission.md',
  'docs/frameworks.md',
  'docs/design-system.md',
  'docs/positioning.md',
  'docs/navigation.md',
  'docs/site-structure.md',
  'docs/standards/README.md',
  'docs/adr/README.md',
  ...adrFiles(),
  'docs/agents/domain.md',
  'docs/agents/issue-tracker.md',
  'docs/agents/triage-labels.md',
  'src/FAVICON_GENERATION.md',
];

const MANIFEST = 'dist/custom-elements.json';

const problems = [];
const fail = (file, message) => problems.push({ file, message });

/** Markdown outside fenced code blocks. Links in samples are illustrative. */
function prose(source) {
  return source.replace(/```[\s\S]*?```/g, '');
}

/** GitHub's heading-to-anchor rule, close enough for our own headings. */
function slug(heading) {
  return heading
    .toLowerCase()
    .replace(/`/g, '')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');
}

function checkLinksAndAnchors(file, source) {
  const text = prose(source);
  const headings = new Set(
    [...source.matchAll(/^#{1,6}\s+(.+)$/gm)].map((m) => slug(m[1]))
  );

  for (const [, , target] of text.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g)) {
    if (/^(https?:|mailto:)/.test(target)) continue;

    const [pathPart, anchor] = target.split('#');

    if (pathPart) {
      const resolved = path.join(path.dirname(file), pathPart);
      if (!fs.existsSync(resolved)) {
        fail(file, `link points at a missing path: ${target}`);
      }
    } else if (anchor && !headings.has(anchor)) {
      fail(file, `link points at a missing heading: #${anchor}`);
    }
  }
}

/** Every npm script a doc tells the reader to run must exist. */
function checkNpmScripts(file, source) {
  const scripts = new Set(Object.keys(readJson('package.json').scripts ?? {}));
  for (const [, name] of source.matchAll(/npm run ([a-z0-9:_-]+)/g)) {
    if (!scripts.has(name)) fail(file, `references a missing npm script: ${name}`);
  }
}

/** Every filename drawn in a directory tree must exist somewhere in the repo. */
function checkFileTrees(file, source) {
  const known = new Set();
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (['node_modules', '.git', 'test-results', 'playwright-report'].includes(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else known.add(entry.name);
    }
  };
  walk('.');

  // Scan lines carrying tree glyphs rather than trying to pair code fences.
  // Pairing is easy to get wrong — a regex expecting ``` followed by a newline
  // skips ```bash openers and then matches a CLOSING fence to the next opener,
  // inverting which text counts as a block.
  for (const line of source.split('\n')) {
    if (!line.includes('├──') && !line.includes('└──')) continue;
    const match = line.match(/([A-Za-z0-9_.-]+\.(?:webmanifest|json|html|css|svg|txt|md|js))\b/);
    if (match && !known.has(match[1])) {
      fail(file, `directory tree names a missing file: ${match[1]}`);
    }
  }
}

/**
 * ADRs are living documents (ADR-0001): a version, an update date, and a change
 * log whose newest line matches them. The body holds nothing tied to a date,
 * because that text goes stale without anyone editing it.
 */
function checkAdr(file, source, index) {
  const number = path.basename(file).slice(0, 4);
  if (!source.startsWith(`# ADR-${number}: `)) fail(file, `title must start with "# ADR-${number}: "`);

  const header = source.match(/^> Version (\d{4})\.(\d+) · Updated (\d{4}-\d{2}-\d{2})$/m);
  if (!header) {
    fail(file, `needs a header line: > Version ${number}.1 · Updated YYYY-MM-DD`);
    return;
  }
  const [line, versionNumber, revision, date] = header;
  if (versionNumber !== number) fail(file, `version ${versionNumber}.${revision} does not match ADR-${number}`);

  const [body, log = ''] = source.split(/^## Change log$/m);
  const entries = [...log.matchAll(/^- \*\*(\d{4}\.\d+)\*\* \((\d{4}-\d{2}-\d{2})\): \S/gm)];
  if (entries[0]?.[1] !== `${versionNumber}.${revision}` || entries[0]?.[2] !== date) {
    fail(file, 'the newest change log line must match the version and date in the header');
  }
  // One line per version, so none can be dropped from the history.
  if (entries.length !== Number(revision)) {
    fail(file, `version ${revision} needs ${revision} change log line(s), found ${entries.length}`);
  }

  // Link targets are dropped first: an issue URL or a file name is not a claim.
  // Any 20xx number counts as a year. That also rejects a non-year such as a
  // 2048-pixel size; write such a number another way, because a looser pattern
  // would let real years through.
  const claims = body.replace(line, '').replace(/\]\([^)]*\)/g, ']');
  const dated = claims.match(/\b20\d{2}\b|\b(?:Chrome|Chromium|Edge|Firefox|Safari|iOS|macOS|WebKit)(?: Android)? \d+/);
  if (dated) fail(file, `"${dated[0]}" is tied to a date; put it in docs/standards/<year>.md`);

  if (!index.includes(`(${path.basename(file)})`)) fail(file, 'missing from docs/adr/README.md');
}

/** The README should document every element the build actually ships. */
function checkComponentsDocumented() {
  if (!fs.existsSync(MANIFEST)) {
    fail(MANIFEST, 'missing — run `npm run build` first');
    return;
  }

  const readme = fs.readFileSync('README.md', 'utf8');
  const manifest = readJson(MANIFEST);
  const tags = manifest.modules
    .flatMap((m) => m.declarations ?? [])
    .filter((d) => d.customElement && d.tagName)
    .map((d) => d.tagName);

  for (const tag of tags) {
    if (!readme.includes(`<${tag}`) && !readme.includes(`\`${tag}\``)) {
      fail('README.md', `ships ${tag} but never mentions it`);
    }
  }
  return tags.length;
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'));
}

let checked = 0;
for (const file of DOCS) {
  if (!fs.existsSync(file)) {
    fail(file, 'listed in check-docs.js but does not exist');
    continue;
  }
  const source = fs.readFileSync(file, 'utf8');
  checkLinksAndAnchors(file, source);
  checkNpmScripts(file, source);
  checkFileTrees(file, source);
  checked++;
}

const adrIndex = fs.readFileSync(`${ADR_DIR}/README.md`, 'utf8');
for (const file of adrFiles()) checkAdr(file, fs.readFileSync(file, 'utf8'), adrIndex);

const elementCount = checkComponentsDocumented();

if (problems.length > 0) {
  console.error(`Documentation is out of date (${problems.length} problem(s)):\n`);
  for (const { file, message } of problems) console.error(`  ${file}: ${message}`);
  console.error('');
  process.exit(1);
}

console.log(`Docs OK: ${checked} file(s), ${elementCount} element(s) documented.`);
