// LIVE production acceptance against the deployed HTTPS site.
// No local server — this hits the real public URL.
// Usage: node cdp_live_check.mjs https://luokesihzp.com/
import { spawn } from 'node:child_process';
import { writeFileSync, mkdirSync } from 'node:fs';

const BASE = (process.argv[2] || 'https://luokesihzp.com/').replace(/\/$/, '');
const CDP_PORT = 9335;
const CHROME = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const PROFILE = 'C:\\Users\\ll\\AppData\\Local\\Temp\\cdp_live_rokkse';
const SHOTS = 'E:/香港/56/tools/shots-live';

const PAGES = ['/', '/services.html', '/culture.html', '/news.html', '/contact.html', '/privacy.html', '/terms.html', '/404.html'];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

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
  await sleep(500);
  const max = () => Math.max(document.body.scrollHeight, document.documentElement.scrollHeight);
  const step = Math.max(220, window.innerHeight * 0.7);
  for (let y = 0; y < max(); y += step) { window.scrollTo(0, y); await sleep(130); }
  window.scrollTo(0, 0);
  await sleep(600);
  const de = document.documentElement;
  const reveals = Array.from(document.querySelectorAll('.reveal'));
  const stillHidden = reveals.filter(e => parseFloat(getComputedStyle(e).opacity) < 0.9).length;
  const imgs = Array.from(document.images);
  const brokenImgs = imgs.filter(i => i.complete && i.naturalWidth === 0).map(i => i.getAttribute('src'));
  const mascotHosts = Array.from(document.querySelectorAll('[data-mascot]'));
  const mascotResolved = mascotHosts.filter(h => h.querySelector('svg use')).length;
  const useRefs = Array.from(document.querySelectorAll('use'));
  const brokenUse = useRefs.filter(u => {
    const id = (u.getAttribute('href') || '').replace('#', '');
    return !!id && !document.getElementById(id);
  }).length;
  const active = document.querySelector('.nav__link.is-active');
  return {
    url: location.href,
    protocol: location.protocol,
    title: document.title,
    canonical: (document.querySelector('link[rel=canonical]')||{}).href || null,
    headerInjected: !!document.querySelector('#site-header .site-header__inner'),
    footerInjected: !!document.querySelector('#site-footer .site-footer__grid'),
    footerLegal: (function(){const a=Array.from(document.querySelectorAll('#site-footer a')).map(x=>x.getAttribute('href')||'');return a.some(h=>h.indexOf('privacy.html')>-1)&&a.some(h=>h.indexOf('terms.html')>-1);})(),
    activeNav: active ? active.textContent.trim() : null,
    spriteSymbols: document.querySelectorAll('symbol').length,
    mascotResolved, mascotHosts: mascotHosts.length, brokenUse,
    images: imgs.length, brokenImgs,
    revealsTotal: reveals.length, stillHidden,
    hOverflow: de.scrollWidth - de.clientWidth,
    jsonLd: !!document.querySelector('script[type="application/ld+json"]'),
    jsonLdName: (function(){const s=document.querySelector('script[type="application/ld+json"]');try{return JSON.parse(s.textContent).name;}catch(e){return null;}})(),
    toTopBtn: !!document.querySelector('.to-top')
  };
})()`;

const problems = [];
const rows = [];

try {
  const page = await findPage();
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((res, rej) => { ws.addEventListener('open', res); ws.addEventListener('error', rej); });

  let seq = 0;
  const pending = new Map();
  let consoleErrors = [];
  let failedRequests = [];

  ws.addEventListener('message', (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      consoleErrors.push('EXCEPTION: ' + ((d.exception && d.exception.description) || d.text));
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      consoleErrors.push('CONSOLE.ERROR: ' + msg.params.args.map(a => a.value || a.description || '').join(' '));
    }
    if (msg.method === 'Log.entryAdded' && msg.params.entry.level === 'error') {
      consoleErrors.push('LOG.ERROR: ' + msg.params.entry.text + ' ' + (msg.params.entry.url || ''));
    }
    if (msg.method === 'Network.responseReceived' && msg.params.response.status >= 400) {
      failedRequests.push(msg.params.response.status + ' ' + msg.params.response.url);
    }
    if (msg.method === 'Network.loadingFailed') {
      failedRequests.push('LOAD-FAILED ' + (msg.params.errorText || '') + ' ' + (msg.params.type || ''));
    }
  });

  const send = (method, params = {}) => {
    const id = ++seq;
    ws.send(JSON.stringify({ id, method, params }));
    return new Promise((res) => pending.set(id, res));
  };

  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  await send('Network.enable');
  await send('Security.enable').catch(() => {});
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false });

  mkdirSync(SHOTS, { recursive: true });

  for (const route of PAGES) {
    consoleErrors = [];
    failedRequests = [];
    await send('Page.navigate', { url: BASE + route });
    await sleep(3000);

    const ev = await send('Runtime.evaluate', { expression: METRICS, awaitPromise: true, returnByValue: true });
    if (!ev || !ev.result || !ev.result.result || ev.result.exceptionDetails) {
      problems.push(`${route}: metrics error ${JSON.stringify(ev).slice(0, 200)}`);
      continue;
    }
    const m = ev.result.result.value;
    rows.push(m);

    const shot = await send('Page.captureScreenshot', { format: 'png', fromSurface: true, captureBeyondViewport: true });
    if (shot.result && shot.result.data) {
      writeFileSync(SHOTS + '/' + (route === '/' ? 'index' : route.replace(/\//g, '').replace('.html', '')) + '.png', Buffer.from(shot.result.data, 'base64'));
    }

    if (m.protocol !== 'https:') problems.push(`${route}: not served over https (${m.protocol})`);
    if (!m.headerInjected) problems.push(`${route}: header not injected`);
    if (!m.footerInjected) problems.push(`${route}: footer not injected`);
    if (!m.footerLegal) problems.push(`${route}: footer missing legal links`);
    if (m.mascotHosts !== m.mascotResolved) problems.push(`${route}: ${m.mascotHosts - m.mascotResolved} mascot(s) unresolved`);
    if (m.brokenUse) problems.push(`${route}: ${m.brokenUse} broken <use> ref`);
    if (m.brokenImgs.length) problems.push(`${route}: broken images ${m.brokenImgs.join(', ')}`);
    if (m.stillHidden) problems.push(`${route}: ${m.stillHidden} .reveal still hidden`);
    if (m.hOverflow > 2) problems.push(`${route}: overflow ${m.hOverflow}px`);
    if (!m.jsonLd) problems.push(`${route}: JSON-LD missing`);
    if (!m.toTopBtn) problems.push(`${route}: back-to-top missing`);
    if (consoleErrors.length) problems.push(`${route}: console errors ${JSON.stringify(consoleErrors)}`);
    if (failedRequests.length) problems.push(`${route}: failed requests ${JSON.stringify(failedRequests)}`);
  }

  ws.close();

  console.log('='.repeat(80));
  console.log('LIVE PRODUCTION ACCEPTANCE — ' + BASE);
  console.log('='.repeat(80));
  rows.forEach((m) => {
    console.log(`\n${m.url}`);
    console.log(`  protocol    : ${m.protocol}`);
    console.log(`  title       : ${String(m.title).slice(0, 68)}`);
    console.log(`  canonical   : ${m.canonical}`);
    console.log(`  jsonLd name : ${m.jsonLdName}`);
    console.log(`  header/foot : ${m.headerInjected ? 'OK' : 'MISSING'} / ${m.footerInjected ? 'OK' : 'MISSING'} legal=${m.footerLegal} active="${m.activeNav}"`);
    console.log(`  sprite      : ${m.spriteSymbols} symbols | mascots ${m.mascotResolved}/${m.mascotHosts} | brokenUse ${m.brokenUse}`);
    console.log(`  images      : ${m.images} total, ${m.brokenImgs.length} broken`);
    console.log(`  reveals     : ${m.revealsTotal} total, ${m.stillHidden} still hidden | overflow ${m.hOverflow}px`);
  });
  console.log('-'.repeat(80));
  if (problems.length === 0) {
    console.log('RESULT: PASS — 0 problems on the live HTTPS site');
  } else {
    console.log(`RESULT: ${problems.length} problem(s):`);
    problems.forEach(p => console.log('  x ' + p));
  }
  console.log('='.repeat(80));
  process.exitCode = problems.length ? 1 : 0;
} catch (err) {
  console.log('LIVE_CHECK_FAILED: ' + err.message);
  process.exitCode = 1;
} finally {
  try { proc.kill(); } catch { /* ignore */ }
}
