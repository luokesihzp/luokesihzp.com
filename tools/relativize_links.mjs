// One-off: make internal links deployment-path agnostic.
// Root-absolute "/services.html" breaks on GitHub Pages project sub-paths
// (https://user.github.io/repo/). Relative links work at any depth.
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = 'E:/香港/56';
const HTML = [
  'index.html', 'services.html', 'culture.html', 'news.html',
  'contact.html', 'privacy.html', 'terms.html', '404.html'
];

let changed = 0;

for (const f of HTML) {
  const p = join(ROOT, f);
  const before = readFileSync(p, 'utf8');
  let after = before
    .replace(/href="\/(?![\/\w]+\.)/g, 'href="./')      // href="/" -> href="./"
    .replace(/href="\/([\w-]+\.html)"/g, 'href="$1"');   // href="/x.html" -> href="x.html"
  if (after !== before) {
    writeFileSync(p, after, 'utf8');
    changed++;
    console.log(`rewrote ${f}`);
  }
}

// main.js: nav + footer hrefs
{
  const p = join(ROOT, 'js/main.js');
  const before = readFileSync(p, 'utf8');
  const after = before.replace(/href: '(\/[^']*)'/g, (m, path) => {
    if (path === '/') return "href: './'";
    return "href: '" + path.replace(/^\//, '') + "'";
  });
  if (after !== before) {
    writeFileSync(p, after, 'utf8');
    changed++;
    console.log('rewrote js/main.js');
  }
}

// main.js: resolve the current page by file name so sub-path deployments
// (and "/index.html") still light up the right nav item.
{
  const p = join(ROOT, 'js/main.js');
  const before = readFileSync(p, 'utf8');
  const after = before.replace(
    /  function currentPath\(\) \{[\s\S]*?\n  \}/,
    `  function currentPath() {
    var p = window.location.pathname.replace(/\\\\/g, '/');
    var file = p.substring(p.lastIndexOf('/') + 1);
    if (!file || file === 'index.html') return '/';
    return '/' + file;
  }`
  );
  if (after !== before) {
    writeFileSync(p, after, 'utf8');
    changed++;
    console.log('patched currentPath() in js/main.js');
  }
}

console.log(`\n${changed} file(s) updated`);
