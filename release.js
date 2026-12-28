/**
 * Cut a release
 *
 *   npm run release           a release of the year that is in package.json
 *   npm run release -- 2027   the first release of another year
 *
 * Sets the version, builds, and copies what a page can link to into
 * website/releases/<version>/, with a ZIP of dist/. Then it points the site at
 * the new version. Publishing is the merge: the site deploys from main.
 *
 * A release is never written again. Pages link to it, and browsers are told to
 * keep it for a year (website/_headers), so a changed file would reach some
 * visitors and not others. That is why this is not part of build.js, which
 * overwrites what it makes.
 */

const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');

const run = (command, args, options) => execFileSync(command, args, { stdio: 'inherit', ...options });

/** What a page or an editor loads by address. The ZIP has the rest of dist/. */
const LINKED = [
  'css/html.style.css',
  'js/html.style.js',
  'js/html.style.classic.js',
  'js/html.style.theme.js',
  'js/html.style.components.js',
  'js/html.style.components.classic.js',
  'custom-elements.json',
];

/** Files that name the current release. Older releases stay as they are. */
const NAMES_VERSION = [
  'README.md',
  'website/llms.txt',
  ...fs.readdirSync('website').filter((f) => f.endsWith('.html')).map((f) => `website/${f}`),
];

const year = process.argv[2] ?? require('./package.json').version.split('.')[0];
if (!/^\d{4}$/.test(year)) throw new Error(`Not a year: ${year}`);

// {year}.{timestamp}.{patch}: docs/adr/0004-browser-floor-and-yearly-release.md
const version = `${year}.${Math.floor(Date.now() / 1000)}.0`;
const folder = `website/releases/${version}`;
if (fs.existsSync(folder)) throw new Error(`${folder} exists. A release is never written again.`);

const zip = `html.style-${version}.zip`;

// If a step fails (zip missing, build error), undo what this run did. A half
// release folder has no SHA256SUMS, so the "has not changed" test would fail,
// and the next run takes a new timestamp and would leave it behind.
const packageFiles = ['package.json', 'package-lock.json'].map((file) => [file, fs.readFileSync(file)]);
try {
  run('npm', ['version', version, '--no-git-tag-version']);
  run('npm', ['run', 'build']);

  for (const file of LINKED) {
    fs.mkdirSync(path.dirname(`${folder}/${file}`), { recursive: true });
    fs.copyFileSync(`dist/${file}`, `${folder}/${file}`);
  }

  // Zipped from a copy, so that it opens as one folder named html.style.
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'html-style-'));
  try {
    fs.cpSync('dist', `${tmp}/html.style`, { recursive: true });
    fs.copyFileSync('LICENSE', `${tmp}/html.style/LICENSE`);
    run('zip', ['-rqX', path.resolve(folder, zip), 'html.style', '-x', '*.DS_Store'], { cwd: tmp });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }

  // The usual format, so that `shasum -c SHA256SUMS` works in a download too.
  const sums = [...LINKED, zip].map((file) => {
    const hash = crypto.createHash('sha256').update(fs.readFileSync(`${folder}/${file}`)).digest('hex');
    return `${hash}  ${file}\n`;
  });
  fs.writeFileSync(`${folder}/SHA256SUMS`, sums.join(''));
} catch (error) {
  fs.rmSync(folder, { recursive: true, force: true });
  for (const [file, contents] of packageFiles) fs.writeFileSync(file, contents);
  console.error(`\nRelease failed. Removed ${folder} and restored package.json. Run npm run build to match.`);
  throw error;
}

for (const file of NAMES_VERSION) {
  const before = fs.readFileSync(file, 'utf8');
  const after = before.replace(
    /(\/?releases\/|html\.style-)\d{4}\.\d+\.\d+/g,
    (_, prefix) => prefix + version
  );
  if (after !== before) fs.writeFileSync(file, after);
}

console.log(`\nRelease ${version} is in ${folder}. Run npm test, then open a pull request.`);
