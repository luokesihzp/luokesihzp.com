// Static acceptance check for the HK ROKKSE site build.
// Verifies: replacement table applied, reuse rules honoured, links/sprite refs resolve.
import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = 'E:/香港/56';
const problems = [];
const notes = [];

const HTML_FILES = [
  'index.html',
  'services.html',
  'culture.html',
  'news.html',
  'contact.html',
  'privacy.html',
  'terms.html',
  '404.html'
];

function read(p) {
  return readFileSync(join(ROOT, p), 'utf8');
}

const html = {};
for (const f of HTML_FILES) {
  if (!existsSync(join(ROOT, f))) {
    problems.push(`MISSING FILE: ${f}`);
    continue;
  }
  html[f] = read(f);
}

// ---------------------------------------------------------------- 1. existence
const REQUIRED = [
  'css/style.css', 'js/main.js', 'images/sprite.svg', 'robots.txt',
  'sitemap.xml', '.htaccess', 'app-ads.txt',
  'images/hero.png', 'images/app-phone.png', 'images/app-1.png', 'images/app-2.png',
  'images/map.png', 'images/favicon.svg',
  ...Array.from({ length: 8 }, (_, i) => `images/news-${i + 1}.png`)
];
for (const p of REQUIRED) {
  if (!existsSync(join(ROOT, p))) problems.push(`MISSING ASSET: ${p}`);
}
notes.push(`files checked: ${REQUIRED.length} assets + ${HTML_FILES.length} html`);

// ---------------------------------------------------------------- 2. reuse rules
for (const [f, src] of Object.entries(html)) {
  if (/<style[\s>]/i.test(src)) problems.push(`${f}: inline <style> block (violates 复用-A)`);
  if (/\sstyle\s*=\s*"/i.test(src)) problems.push(`${f}: inline style attribute (violates 复用-A)`);
  if (/\son[a-z]+\s*=\s*"/i.test(src)) problems.push(`${f}: inline event handler attribute`);
  const scripts = src.match(/<script\b[^>]*>/gi) || [];
  for (const s of scripts) {
    if (!/src\s*=/i.test(s)) problems.push(`${f}: inline <script> without src (violates 复用-B)`);
  }
  if (!/src="js\/main\.js"/.test(src)) problems.push(`${f}: missing js/main.js reference`);
  if (!/href="css\/style\.css"/.test(src)) problems.push(`${f}: missing css/style.css reference`);
  if (!/<header id="site-header"><\/header>/.test(src)) problems.push(`${f}: missing header placeholder`);
  if (!/<footer id="site-footer"><\/footer>/.test(src)) problems.push(`${f}: missing footer placeholder`);
  if (!/data-page="/.test(src)) problems.push(`${f}: missing data-page attribute`);
  if (/{{[A-Z_]+}}/.test(src)) problems.push(`${f}: unresolved placeholder token`);
  // Root-absolute internal refs break when the site is hosted under a sub-path
  // (e.g. GitHub Pages project URLs) — everything internal must be relative.
  (src.match(/(?:href|src)="\/[\w.\-]+/g) || []).forEach((r) => {
    problems.push(`${f}: root-absolute internal ref ${r} (breaks sub-path hosting)`);
  });
  if (/index\.html/i.test(src.replace(/<!--[\s\S]*?-->/g, ''))) {
    problems.push(`${f}: mentions index.html (canonical must not)`);
  }
}

// CSS must not contain @keyframes duplicates of the animation library count
const css = read('css/style.css');
if (/<style[\s>]/i.test(css)) problems.push('css/style.css: unexpected <style>');
for (const cls of ['.reveal', '.fade-up', '.fade-in', '.slide-left', '.slide-right', '.zoom-in', '.float', '.bounce', '.pulse', '.wiggle', '.spin-slow', '.stagger']) {
  if (!css.includes(cls)) problems.push(`css/style.css: missing animation utility ${cls}`);
}
if (!css.includes('prefers-reduced-motion')) problems.push('css/style.css: missing reduced-motion guard');
for (const bp of ['1024px', '768px', '480px']) {
  if (!css.includes(bp)) problems.push(`css/style.css: missing breakpoint ${bp}`);
}

// main.js must own header/footer/SEO/sprite logic
const js = read('js/main.js');
for (const fn of ['renderHeader', 'renderFooter', 'applySEO', 'loadSprite', 'initReveal', 'initNav', 'initFilters', 'initForm']) {
  if (!js.includes(fn)) problems.push(`js/main.js: missing responsibility ${fn}`);
}
if (/app-ads\.txt/.test(js)) problems.push('js/main.js: must not reference app-ads.txt');
(js.match(/href="\/[\w.\-]+/g) || []).forEach((r) => {
  problems.push(`js/main.js: root-absolute internal ref ${r} (breaks sub-path hosting)`);
});

// ---------------------------------------------------------------- 3. replacement table
const FORBIDDEN = [
  ['HK ENIX CO., LIMITED', 'old company name'],
  ['Room 1011, 10/F, The Cloud', 'old address'],
  ['111 Tung Chau Street', 'old address'],
  ['Tai Kok Tsui', 'old address'],
  ['hkheng.com', 'old domain'],
  ['support@hkheng.com', 'old email'],
  ['liuxiang@hkheng.com', 'old email'],
  ['import/export of various goods', 'old business scope'],
  ['Lynk', 'old visual reference'],
  ['领克', 'old visual reference']
];
const ALL_SRC = Object.values(html).join('\n') + '\n' + js + '\n' + css;
for (const [needle, label] of FORBIDDEN) {
  if (ALL_SRC.includes(needle)) problems.push(`REPLACEMENT NOT APPLIED (${label}): "${needle}" still present`);
}

const REQUIRED_NEW = [
  ['HK ROKKSE COSMETICS Co., LIMITED', 'company name'],
  ['Rm 135 1/F 143 WAI YIP ST, Kwun Tong, HK', 'address'],
  ['luokesihzp.com', 'domain'],
  ['support@luokesihzp.com', 'support email'],
  ['caixiangguo@luokesihzp.com', 'account email'],
  ['Trade of beauty and skincare products', 'business scope'],
  ['cosmetic formulation consultation and packaging design', 'business scope'],
  ['brand operation and marketing', 'business scope'],
  ['import &amp; export of personal care products and beauty consumables', 'business scope'],
  ['business information consultation', 'business scope']
];
for (const [needle, label] of REQUIRED_NEW) {
  if (!ALL_SRC.includes(needle)) problems.push(`MISSING REPLACEMENT VALUE (${label}): "${needle}"`);
}

// canonical / og urls
for (const [f, src] of Object.entries(html)) {
  const canon = src.match(/<link rel="canonical" href="([^"]+)"/);
  if (!canon) problems.push(`${f}: no canonical`);
  else {
    if (!canon[1].startsWith('https://luokesihzp.com/')) problems.push(`${f}: bad canonical ${canon[1]}`);
    if (/index\.html/.test(canon[1])) problems.push(`${f}: canonical contains index.html`);
  }
}
const sitemap = read('sitemap.xml');
for (const u of ['https://luokesihzp.com/', 'https://luokesihzp.com/services.html', 'https://luokesihzp.com/culture.html', 'https://luokesihzp.com/news.html', 'https://luokesihzp.com/contact.html', 'https://luokesihzp.com/privacy.html', 'https://luokesihzp.com/terms.html']) {
  if (!sitemap.includes(`<loc>${u}</loc>`)) problems.push(`sitemap.xml: missing ${u}`);
}
if (!read('robots.txt').includes('Sitemap: https://luokesihzp.com/sitemap.xml')) problems.push('robots.txt: sitemap line wrong');
if (read('app-ads.txt').trim() !== '') problems.push('app-ads.txt: must be empty');

// ---------------------------------------------------------------- 4. link / asset resolution
const linkRe = /(?:href|src)="([^"]+)"/g;
for (const [f, src] of Object.entries(html)) {
  let m;
  while ((m = linkRe.exec(src)) !== null) {
    const ref = m[1];
    if (/^(https?:|mailto:|tel:|#|data:)/.test(ref)) continue;
    const clean = ref.split('#')[0].split('?')[0];
    if (!clean) continue;
    // "/" maps to the homepage document
    const target = clean === '/' ? 'index.html' : clean.replace(/^\//, '');
    if (!existsSync(join(ROOT, target))) problems.push(`${f}: broken local reference -> ${ref}`);
  }
}

// ---------------------------------------------------------------- 5. sprite symbol refs
const sprite = read('images/sprite.svg');
const symbols = new Set((sprite.match(/<symbol[^>]*id="([^"]+)"/g) || []).map(s => s.match(/id="([^"]+)"/)[1]));
const REQUIRED_SYMBOLS = ['logo', 'menu', 'close', 'plus', 'arrow-right', 'arrow-up', 'mail', 'phone', 'map-pin', 'globe', 'chart', 'cart', 'truck', 'shield', 'star', 'check', 'play', 'download', 'apple', 'google-play', 'mobile-app', 'settings', 'users', 'briefcase', 'layers', 'cat', 'dog', 'fox', 'panda', 'rabbit', 'bear', 'owl', 'penguin', 'smile', 'heart-eyes', 'wink', 'thumbs-up', 'party', 'rocket-cat'];
for (const s of REQUIRED_SYMBOLS) {
  if (!symbols.has(s)) problems.push(`sprite.svg: missing symbol #${s}`);
}
const useRe = /<use href="#([^"]+)"/g;
for (const [f, src] of Object.entries(html)) {
  let m;
  while ((m = useRe.exec(src)) !== null) {
    if (!symbols.has(m[1])) problems.push(`${f}: <use href="#${m[1]}"> not in sprite`);
  }
}
const mascotRe = /data-mascot="([^"]+)"/g;
for (const [f, src] of Object.entries(html)) {
  let m;
  while ((m = mascotRe.exec(src)) !== null) {
    if (!symbols.has(m[1])) problems.push(`${f}: data-mascot="${m[1]}" not in sprite`);
  }
}

// ---------------------------------------------------------------- 6. content completeness
const privacy = html['privacy.html'];
for (const p of ['GDPR', 'UK GDPR', 'CCPA', 'CPRA', 'LGPD', 'PIPEDA', 'Australian Privacy Principles', 'PDPA', 'PDPB', 'APPI', 'PIPA', 'COPPA', 'ATT', 'IDFA', 'AAID', 'Global Privacy Control']) {
  if (!privacy.includes(p)) problems.push(`privacy.html: missing concept "${p}"`);
}
const AD_PLATFORMS = ['Google AdMob', 'Google Ad Manager', 'Meta Audience Network', 'Unity Ads', 'AppLovin', 'ironSource', 'Vungle', 'Liftoff', 'Pangle', 'Mintegral', 'Chartboost', 'AdColony', 'InMobi', 'Amazon Ads', 'Digital Turbine', 'Smaato', 'Fyber', 'Ogury', 'Criteo', 'Teads', 'Moloco', 'PubMatic', 'Magnite'];
for (const p of AD_PLATFORMS) {
  if (!privacy.includes(p)) problems.push(`privacy.html: missing ad platform "${p}"`);
}
for (const s of ['App open ads', 'Rewarded video ads', 'Interstitial ads', 'Banner ads']) {
  if (!privacy.includes(s)) problems.push(`privacy.html: missing ad format "${s}"`);
}
const privacySections = (privacy.match(/<h2 id="p\d+"/g) || []).length;
if (privacySections !== 18) problems.push(`privacy.html: expected 18 h2 sections, got ${privacySections}`);

const terms = html['terms.html'];
const termsSections = (terms.match(/<h2 id="t\d+"/g) || []).length;
if (termsSections !== 18) problems.push(`terms.html: expected 18 h2 sections, got ${termsSections}`);
for (const p of ['Hong Kong Special Administrative Region', 'HKIAC', 'sanctions', 'Apple App Store', 'Google Play', 'Privacy Policy']) {
  if (!terms.includes(p)) problems.push(`terms.html: missing concept "${p}"`);
}

const news = html['news.html'];
const newsCards = (news.match(/data-category="/g) || []).length;
if (newsCards !== 8) problems.push(`news.html: expected 8 news cards, got ${newsCards}`);
if (!/data-filter="all"/.test(news)) problems.push('news.html: missing filter chips');

const services = html['services.html'];
if (!/id="app"/.test(services)) problems.push('services.html: missing app anchor');
for (const f of ['images/app-1.png', 'images/app-2.png', 'images/app-phone.png']) {
  if (!services.includes(f)) problems.push(`services.html: missing ${f}`);
}

const contact = html['contact.html'];
if (!/id="contact-form"/.test(contact)) problems.push('contact.html: missing #contact-form');
for (const n of ['name="name"', 'name="email"', 'name="company"', 'name="message"', 'name="consent"']) {
  if (!contact.includes(n)) problems.push(`contact.html: missing form field ${n}`);
}

// ---------------------------------------------------------------- 7. image integrity
for (const f of readdirSync(join(ROOT, 'images'))) {
  const st = statSync(join(ROOT, 'images', f));
  if (f.endsWith('.svg')) continue; // vector sprites/icons are legitimately small
  if (st.size < 1024) problems.push(`images/${f}: suspiciously small (${st.size} B)`);
}

// ---------------------------------------------------------------- report
console.log('='.repeat(64));
console.log('STATIC ACCEPTANCE — HK ROKKSE COSMETICS build');
console.log('='.repeat(64));
notes.forEach(n => console.log('  note: ' + n));
console.log(`  html pages: ${Object.keys(html).length}`);
console.log(`  sprite symbols: ${symbols.size}`);
console.log(`  privacy sections: ${privacySections} | terms sections: ${termsSections} | news cards: ${newsCards}`);
console.log('-'.repeat(64));
if (problems.length === 0) {
  console.log('RESULT: PASS — 0 problems');
} else {
  console.log(`RESULT: ${problems.length} problem(s):`);
  problems.forEach(p => console.log('  x ' + p));
}
console.log('='.repeat(64));
process.exit(problems.length ? 1 : 0);
