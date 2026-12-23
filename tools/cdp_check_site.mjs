// Real-render acceptance for the HK ROKKSE site (CDP, no --dump-dom).
// Starts its own static server + headless Chrome, walks every page.
// Usage: node cdp_check_site.mjs
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { join, extname, normalize } from 'node:path';

const ROOT = 'E:/香港/56';
const PORT = 8899;
const CDP_PORT = 9334;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PROFILE = 'C:\\Users\\ll\\AppData\\Local\\Temp\\cdp_rokkse';
const SHOTS = 'E:/香港/56/tools/shots';

const PAGES = [
  ['/', 'index.html'],
  ['/services.html', 'services.html'],
  ['/culture.html', 'culture.html'],
  ['/news.html', 'news.html'],
  ['/contact.html', 'contact.html'],
  ['/privacy.html', 'privacy.html'],
  ['/terms.html', 'terms.html']
];

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp',
  '.xml': 'application/xml; charset=utf-8', '.txt': 'text/plain; charset=utf-8'
};

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- static server ----
const server = createServer(async (req, res) => {
  let url = decodeURIComponent(req.url.split('?')[0]);
  // Simulate a GitHub Pages project sub-path: /luokesihzp.com/<file>
  url = url.replace(/^\/luokesihzp\.com/, '');
  if (url === '/' || url === '') url = '/index.html';
  const file = join(ROOT, normalize(url).replace(/^([/\\])+/, ''));
  try {
    const st = await stat(file);
    if (!st.isFile()) throw new Error('nf');
    const data = await readFile(file);
    res.writeHead(200, { 'Content-Type': TYPES[extname(file).toLowerCase()] || 'application/octet-stream' });
    res.end(data);
  } catch {
    res.writeHead(404, { 'Content-Type': 'text/plain' }).end('404 ' + url);
  }
});
await new Promise((r) => server.listen(PORT, '127.0.0.1', r));

// ---- headless chrome ----
const proc = spawn(CHROME, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--no-first-run',
  `--remote-debugging-port=${CDP_PORT}`, `--user-data-dir=${PROFILE}`,
  '--window-size=1440,1000', 'about:blank'
], { stdio: 'ignore' });

async function findPage() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`http://127.0.0.1:${CDP_PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === 'page' && t.webSocketDebuggerUrl);
      if (page) return page;
    } catch { /* not up */ }
    await sleep(500);
  }
  throw new Error('devtools endpoint never ready');
}

const METRICS = `(async () => {
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  document.documentElement.style.scrollBehavior = 'auto';
  await sleep(400);
  const max = () => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
  const step = Math.max(220, window.innerHeight * 0.7);
  for (let y = 0; y < max(); y += step) { window.scrollTo(0, y); await sleep(140); }
  window.scrollTo(0, 0);
  await sleep(600);

  const de = document.documentElement;
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  const stillHidden = reveals.filter(e => parseFloat(getComputedStyle(e).opacity) < 0.9).map(e => e.className);
  const staggerGroups = Array.from(document.querySelectorAll('.stagger'));
  const staggerHidden = staggerGroups.filter(g => Array.from(g.children).some(c => parseFloat(getComputedStyle(c).opacity) < 0.9)).length;
  const imgs = Array.from(document.images);
  const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
  const mascotHosts = Array.from(document.querySelectorAll('[data-mascot]'));
  const mascotResolved = mascotHosts.filter(h => h.querySelector('svg use')).length;
  const mascotBroken = mascotHosts.filter(h => {
    const u = h.querySelector('use');
    if (!u) return true;
    const id = (u.getAttribute('href') || '').replace('#', '');
    return !!id && !document.getElementById(id);
  }).length;
  const useRefs = Array.from(document.querySelectorAll('use'));
  const brokenUse = useRefs.filter(u => {
    const id = (u.getAttribute('href') || '').replace('#', '');
    return !!id && !document.getElementById(id);
  }).length;
  const active = document.querySelector('.nav__link.is-active');
  const footerLinks = Array.from(document.querySelectorAll('#site-footer a')).map(a => a.getAttribute('href'));
  const headerNav = Array.from(document.querySelectorAll('.nav__link')).map(a => a.getAttribute('href'));

  return {
    url: location.pathname,
    title: document.title,
    canonical: (document.querySelector('link[rel=canonical]')||{}).href || null,
    desc: (document.querySelector('meta[name=description]')||{}).content || null,
    headerInjected: !!document.querySelector('#site-header .site-header__inner'),
    footerInjected: !!document.querySelector('#site-footer .site-footer__grid'),
    footerHasPrivacy: footerLinks.some(h => (h || '').indexOf('privacy.html') > -1),
    footerHasTerms: footerLinks.some(h => (h || '').indexOf('terms.html') > -1),
    footerHasYear: /20\\d\\d/.test(document.querySelector('#site-footer .footer-legal').textContent),
    headerNav,
    activeNav: active ? active.textContent.trim() : null,
    spriteSymbols: document.querySelectorAll('symbol').length,
    mascotHosts: mascotHosts.length,
    mascotResolved,
    mascotBroken,
    brokenUse,
    images: imgs.length,
    brokenImgs,
    revealsTotal: reveals.length,
    stillHidden,
    staggerGroups: staggerGroups.length,
    staggerHidden,
    hOverflow: de.scrollWidth - de.clientWidth,
    jsonLd: !!document.querySelector('script[type="application/ld+json"]'),
    toTopBtn: !!document.querySelector('.to-top'),
    faqItems: document.querySelectorAll('.faq__item').length,
    filterChips: document.querySelectorAll('[data-filter]').length,
    formFields: document.querySelectorAll('#contact-form [name]').length
  };
})()`;

const problems = [];
const summary = [];

try {
  const page = await findPage();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => {
    ws.addEventListener('open', res);
    ws.addEventListener('error', rej);
  });

  let seq = 0;
  const pending = new Map();
  let consoleErrors = [];
  let failedRequests = [];

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      pending.get(msg.id)(msg);
      pending.delete(msg.id);
    }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      consoleErrors.push('EXCEPTION: ' + ((d.exception && d.exception.description) || d.text));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push('CONSOLE.ERROR: ' + msg.params.args.map(a => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      failedRequests.push(msg.params.response.status + ' ' + msg.params.response.url);
    }
  });

  const send = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res) => pending.set(id, res));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false
  });

  mkdirSync(SHOTS, { recursive: true });

  // ---- SUB-PATH DEPLOYMENT SIMULATION (GitHub Pages project URL) ----
  // Every internal link must resolve inside /luokesihzp.com/ and the active
  // nav item must still light up.
  const SUB = '/luokesihzp.com';
  const subPathResults = [];
  for (const [route, file] of PAGES) {
    consoleErrors = [];
    failedRequests = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${SUB}${route === '/' ? '/' : route}` });
    await sleep(1800);
    const ev = await send('Runtime.evaluate', { expression: METRICS, awaitPromise: true, returnByValue: true });
    if (!ev || !ev.result || !ev.result.result || ev.result.exceptionDetails) {
      problems.push(`[sub-path] ${file}: metrics error ${JSON.stringify(ev).slice(0, 300)}`);
      continue;
    }
    const m = ev.result.result.value;
    subPathResults.push({ file, pathname: m.url, active: m.activeNav, brokenImgs: m.brokenImgs.length, header: m.headerInjected, footer: m.footerInjected, overflow: m.hOverflow });
    if (!m.headerInjected || !m.footerInjected) problems.push(`[sub-path] ${file}: header/footer not injected`);
    if (m.brokenImgs.length) problems.push(`[sub-path] ${file}: broken images ${m.brokenImgs.join(', ')}`);
    if (m.hOverflow > 2) problems.push(`[sub-path] ${file}: overflow ${m.hOverflow}px`);
    if (['/index.html', '/services.html', '/culture.html', '/news.html', '/contact.html'].includes(route) && m.activeNav === null) {
      problems.push(`[sub-path] ${file}: active nav not resolved`);
    }
    if (failedRequests.length) problems.push(`[sub-path] ${file}: failed requests ${JSON.stringify(failedRequests)}`);
    if (consoleErrors.length) problems.push(`[sub-path] ${file}: console errors ${JSON.stringify(consoleErrors)}`);
  }

  // Nav click must stay inside the sub-path
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${SUB}/` });
  await sleep(1800);
  const clickRes = await send('Runtime.evaluate', {
    returnByValue: true, expression: `(() => {
      const links = Array.from(document.querySelectorAll('.nav__link'));
      const link = links.find(a => (a.getAttribute('href') || '').endsWith('services.html'));
      if (!link) return 'NO_LINK_FOUND:' + links.map(a => a.getAttribute('href')).join(',');
      link.click();
      return 'clicked';
    })()`
  });
  await sleep(2200); // navigation replaces the execution context — poll it separately
  const hrefRes = await send('Runtime.evaluate', {
    returnByValue: true, expression: `({ href: location.pathname, title: document.title })`
  });
  const nc = (hrefRes && hrefRes.result && hrefRes.result.result && hrefRes.result.result.value) || { href: '(failed)', title: '' };
  if (clickRes && clickRes.result && clickRes.result.result && String(clickRes.result.result.value).startsWith('NO_LINK')) {
    problems.push(`[sub-path] nav link not found: ${clickRes.result.result.value}`);
  }
  if (!/^\/luokesihzp\.com\/services\.html$/.test(nc.href)) {
    problems.push(`[sub-path] nav click left the sub-path: ${nc.href}`);
  }
  if (!/^\/luokesihzp\.com\/services\.html$/.test(nc.href)) {
    problems.push(`[sub-path] nav click left the sub-path: ${nc.href}`);
  }

  for (const [route, file] of PAGES) {
    consoleErrors = [];
    failedRequests = [];
    await send('Page.navigate', { url: `http://127.0.0.1:${PORT}${route}` });
    await sleep(2200);

    const ev = await send('Runtime.evaluate', { expression: METRICS, awaitPromise: true, returnByValue: true });
    if (ev.result && ev.result.exceptionDetails) {
      problems.push(`${file}: metrics error ${ev.result.exceptionDetails.text}`);
      continue;
    }
    const m = ev.result.result.value;
    summary.push(m);

    const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true });
    if (shot.result && shot.result.data) {
      writeFileSync(join(SHOTS, file.replace('.html', '') + '.png'), Buffer.from(shot.result.data, 'base64'));
    }

    if (!m.headerInjected) problems.push(`${file}: header not injected`);
    if (!m.footerInjected) problems.push(`${file}: footer not injected`);
    if (!m.footerHasPrivacy) problems.push(`${file}: footer missing privacy link`);
    if (!m.footerHasTerms) problems.push(`${file}: footer missing terms link`);
    if (!m.footerHasYear) problems.push(`${file}: footer missing year`);
    if (m.mascotHosts !== m.mascotResolved) problems.push(`${file}: ${m.mascotHosts - m.mascotResolved} mascot(s) unresolved`);
    if (m.mascotBroken) problems.push(`${file}: ${m.mascotBroken} broken mascot symbol ref`);
    if (m.brokenUse) problems.push(`${file}: ${m.brokenUse} broken <use> ref`);
    if (m.brokenImgs.length) problems.push(`${file}: broken images ${m.brokenImgs.join(', ')}`);
    if (m.stillHidden.length) problems.push(`${file}: ${m.stillHidden.length} .reveal still hidden after scroll (${m.stillHidden[0]})`);
    if (m.staggerHidden) problems.push(`${file}: ${m.staggerHidden} .stagger group still hidden`);
    if (m.hOverflow > 2) problems.push(`${file}: horizontal overflow ${m.hOverflow}px`);
    if (!m.jsonLd) problems.push(`${file}: JSON-LD missing`);
    if (!m.toTopBtn) problems.push(`${file}: back-to-top button missing`);
    if (m.activeNav === null && !['/privacy.html', '/terms.html'].includes(route)) {
      problems.push(`${file}: no active nav item`);
    }
    if (consoleErrors.length) problems.push(`${file}: console errors ${JSON.stringify(consoleErrors)}`);
    if (failedRequests.length) problems.push(`${file}: failed requests ${JSON.stringify(failedRequests)}`);
  }

  // ---- interaction checks on the pages that need them ----
  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/news.html` });
  await sleep(2000);
  const filterTest = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true, expression: `(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const chips = Array.from(document.querySelectorAll('[data-filter]'));
      chips.find(c => c.getAttribute('data-filter') === 'product').click();
      await sleep(200);
      const visible = Array.from(document.querySelectorAll('[data-category]')).filter(c => !c.classList.contains('is-hidden'));
      const count = (document.getElementById('filter-count')||{}).textContent;
      const names = visible.map(c => c.getAttribute('data-category'));
      chips.find(c => c.getAttribute('data-filter') === 'all').click();
      await sleep(150);
      const back = Array.from(document.querySelectorAll('[data-category]')).filter(c => !c.classList.contains('is-hidden')).length;
      return { afterProduct: names, count, afterAll: back };
    })()`
  });
  const ft = filterTest.result.result.value;
  if (ft.afterProduct.length !== 2 || ft.afterProduct.some(c => c !== 'product')) {
    problems.push(`news.html: filter broken -> ${JSON.stringify(ft.afterProduct)}`);
  }
  if (ft.afterAll !== 8) problems.push(`news.html: reset-to-all broken (${ft.afterAll})`);

  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/contact.html` });
  await sleep(2000);
  const formTest = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true, expression: `(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const form = document.getElementById('contact-form');
      form.querySelector('[name=name]').value = 'A';
      form.querySelector('[name=email]').value = 'not-an-email';
      form.querySelector('[name=company]').value = '';
      form.querySelector('[name=message]').value = 'short';
      form.querySelector('[name=consent]').checked = false;
      form.querySelector('button[type=submit]').click();
      await sleep(250);
      const errs = Array.from(form.querySelectorAll('.field.has-error')).length;
      const status = form.querySelector('.form__status').textContent.trim();
      form.querySelector('[name=name]').value = 'Alex Chan';
      form.querySelector('[name=email]').value = 'alex@example.com';
      form.querySelector('[name=company]').value = 'Demo Ltd';
      form.querySelector('[name=message]').value = 'We need a serum line for the EU market.';
      form.querySelector('[name=consent]').checked = true;
      form.querySelector('button[type=submit]').click();
      await sleep(250);
      const status2 = form.querySelector('.form__status').textContent.trim();
      const errs2 = Array.from(form.querySelectorAll('.field.has-error')).length;
      return { invalidErrors: errs, invalidStatus: status.slice(0, 40), validErrors: errs2, validStatus: status2.slice(0, 40) };
    })()`
  });
  const fm = formTest.result.result.value;
  if (fm.invalidErrors < 5) problems.push(`contact.html: validation too lax (${fm.invalidErrors} errors flagged)`);
  if (!fm.invalidStatus) problems.push('contact.html: no status on invalid submit');
  if (fm.validErrors !== 0) problems.push(`contact.html: valid submit still flagged ${fm.validErrors} errors`);
  if (!/Thank you/i.test(fm.validStatus)) problems.push(`contact.html: no success status -> "${fm.validStatus}"`);

  await send('Page.navigate', { url: `http://127.0.0.1:${PORT}/services.html` });
  await sleep(2000);
  const faqTest = await send('Runtime.evaluate', {
    awaitPromise: true, returnByValue: true, expression: `(async () => {
      const sleep = ms => new Promise(r => setTimeout(r, ms));
      const item = document.querySelector('.faq__item');
      const btn = item.querySelector('.faq__q');
      btn.click();
      await sleep(300);
      const open = item.classList.contains('is-open');
      const h = item.querySelector('.faq__a').getBoundingClientRect().height;
      return { open, height: Math.round(h) };
    })()`
  });
  const fq = faqTest.result.result.value;
  if (!fq.open || fq.height < 20) problems.push(`services.html: FAQ accordion not opening (${JSON.stringify(fq)})`);

  ws.close();

  console.log('='.repeat(78));
  console.log('REAL-RENDER ACCEPTANCE (CDP) — HK ROKKSE COSMETICS');
  console.log('='.repeat(78));
  for (const m of summary) {
    console.log(`\n${m.url}`);
    console.log(`  title      : ${String(m.title).slice(0, 72)}`);
    console.log(`  canonical  : ${m.canonical}`);
    console.log(`  header/foot: ${m.headerInjected ? 'OK' : 'MISSING'} / ${m.footerInjected ? 'OK' : 'MISSING'}  active="${m.activeNav}"`);
    console.log(`  sprite     : ${m.spriteSymbols} symbols | mascots ${m.mascotResolved}/${m.mascotHosts} | brokenUse ${m.brokenUse}`);
    console.log(`  images     : ${m.images} total, ${m.brokenImgs.length} broken`);
    console.log(`  reveals    : ${m.revealsTotal} total, ${m.stillHidden.length} still hidden | stagger groups ${m.staggerGroups}, hidden ${m.staggerHidden}`);
    console.log(`  overflow-x : ${m.hOverflow}px | jsonLd ${m.jsonLd} | toTop ${m.toTopBtn}`);
  }
  console.log(`\ninteractions: filter ${JSON.stringify(ft)}`);
  console.log(`interactions: form   ${JSON.stringify(fm)}`);
  console.log(`interactions: faq    ${JSON.stringify(fq)}`);
  console.log('\nSUB-PATH DEPLOYMENT SIMULATION (/luokesihzp.com)');
  subPathResults.forEach((r) => {
    console.log(`  ${r.file.padEnd(16)} path=${r.pathname.padEnd(34)} active=${String(r.active).padEnd(10)} broken=${r.brokenImgs} overflow=${r.overflow}`);
  });
  console.log(`  nav click -> ${nc.href} (${nc.title.slice(0, 46)})`);
  console.log('-'.repeat(78));
  if (problems.length === 0) {
    console.log('RESULT: PASS — 0 problems');
  } else {
    console.log(`RESULT: ${problems.length} problem(s):`);
    problems.forEach(p => console.log('  x ' + p));
  }
  console.log('='.repeat(78));
  process.exitCode = problems.length ? 1 : 0;
} catch (err) {
  console.log('VERIFY_FAILED: ' + err.message);
  process.exitCode = 1;
} finally {
  try { proc.kill(); } catch { /* ignore */ }
  server.close();
}
