// import chromium from '@sparticuz/chromium';
// import puppeteer from 'puppeteer-core';
import puppeteer from 'puppeteer';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Tiny static server so the test needs nothing running beforehand.
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.png': 'image/png' };
const server = http.createServer((req, res) => {
  const file = path.join(ROOT, decodeURIComponent(req.url.split('?')[0]).replace(/\/$/, '/index.html'));
  if (!file.startsWith(ROOT) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) { res.writeHead(404); return res.end('not found'); }
  res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise(r => server.listen(8012, r));
const BASE = 'http://localhost:8012/';
//const b = await puppeteer.launch({ args: chromium.args, executablePath: await chromium.executablePath(), headless: 'shell' });
const b = await puppeteer.launch({
  headless: true
});
const results = [];
const ok = (name, cond, extra = '') => { results.push([cond ? 'PASS' : 'FAIL', name, extra]); };
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function page(w = 375, h = 800, touch = false, setup) {
  const p = await b.newPage();
  p.errs = [];
  p.on('pageerror', e => p.errs.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_NAME_NOT_RESOLVED|Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.evaluateOnNewDocument(() => { try { localStorage.clear(); } catch (e) { } });
  await p.setViewport({ width: w, height: h, deviceScaleFactor: 1, isMobile: touch, hasTouch: touch });
  if (setup) { await p.setRequestInterception(true); p.on('request', r => setup(r)); }
  return p;
}
const bannerShown = p => p.evaluate(() => getComputedStyle(document.getElementById('offer-banner')).display !== 'none');
async function go(p, q = '') { await p.goto(BASE + q, { waitUntil: 'domcontentloaded' }); await sleep(900); }

// 1 overflow at sizes, both products
for (const w of [375, 390, 768, 1024, 1440]) for (const q of ['', '?product=hazelnut']) {
  const p = await page(w, 900); await go(p, q);
  const sw = await p.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
  ok(`no sideways scroll @${w} ${q || '/'}`, sw[0] <= sw[1], sw.join('/'));
  ok(`no JS errors @${w} ${q || '/'}`, p.errs.length === 0, p.errs.join('|'));
  await p.close();
}
// 2 touch targets on a phone (pointer: coarse)
{
  const p = await page(375, 800, true); await go(p);
  const small = await p.evaluate(() => {
    const out = [];
    document.querySelectorAll('a, button, input').forEach(el => {
      const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
      if (r.width > 0 && r.height > 0 && el.offsetParent !== null && cs.visibility !== 'hidden' && !el.closest('[hidden]') && !el.classList.contains('sr-only') && r.height < 44) {
        out.push((el.id || el.className || el.tagName) + ':' + Math.round(r.height));
      }
    });
    return out;
  });
  console.log('coarse pointer?', await p.evaluate(() => matchMedia('(pointer: coarse)').matches));
  ok('tap targets >= 44px on phone (excluding banner copy button)', small.filter(s => !s.startsWith('copy-code-btn')).length === 0, small.join(', '));
  await p.close();
}
// 3 banner date logic via ?offerDate
const cases = [
  ['inside window', '', true],
  ['start instant', '?offerDate=2026-12-01T00:00:00%2B05:30', true],
  ['one second before start', '?offerDate=2026-11-30T23:59:59%2B05:30', false],
  ['end instant', '?offerDate=2027-01-31T23:59:59%2B05:30', true],
  ['after end', '?offerDate=2027-02-01T00:00:00%2B05:30', false],
  ['before start', '?offerDate=2026-11-30T10:00:00%2B05:30', false],
];
for (const [n, q, exp] of cases) { const p = await page(); await go(p, q); ok(`banner ${n}`, (await bannerShown(p)) === exp); await p.close(); }
// 4 config failure modes
const mk = (kind) => r => {
  if (r.url().includes('config/offers.json')) {
    if (kind === '404') return r.respond({ status: 404, body: 'nope' });
    if (kind === 'broken') return r.respond({ status: 200, contentType: 'application/json', body: '{ not json' });
    if (kind === 'inactive') return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ active: false, text: 'x', code: 'X', discountPercent: 10, startDate: '2026-01-01T00:00:00+05:30', endDate: '2030-01-01T00:00:00+05:30' }) });
    if (kind === 'baddate') return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ active: true, text: 'x', code: 'X', discountPercent: 10, startDate: 'garbage', endDate: 'garbage' }) });
  }
  return r.continue();
};
for (const k of ['404', 'broken', 'inactive', 'baddate']) { const p = await page(375, 800, false, mk(k)); await go(p); ok(`banner hidden: config ${k}`, !(await bannerShown(p))); ok(`page still renders: config ${k}`, (await p.evaluate(() => document.getElementById('product-name').textContent.length)) > 10); await p.close(); }
// 5 live hide while page stays open (offer ends 4s after load; timer is 30s)
{
  const endsAt = new Date(Date.now() + 4000).toISOString();
  const p = await page(375, 800, false, r => r.url().includes('config/offers.json') ? r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ active: true, text: 'Live test', code: 'LIVE10', discountPercent: 10, startDate: '2026-01-01T00:00:00+05:30', endDate: endsAt }) }) : r.continue());
  await go(p);
  ok('banner visible right after load (live test)', await bannerShown(p));
  // add to cart + apply code, then wait for expiry
  await p.click('#add-to-cart-btn'); await p.click('#cart-trigger'); await sleep(300);
  await p.type('#promo-input', 'LIVE10'); await p.click('.promo-form__btn'); await sleep(200);
  const before = await p.$eval('#cart-total', e => e.textContent);
  await sleep(33000);
  ok('banner hides itself while the page is open', !(await bannerShown(p)));
  const after = await p.$eval('#cart-total', e => e.textContent);
  const sub = await p.$eval('#cart-subtotal', e => e.textContent);
  ok('applied code stops counting after expiry', after === sub && before !== after, `before ${before} after ${after}`);
  await p.close();
}
// 6 products, cart, promo
{
  const p = await page(1440, 900); await go(p);
  ok('default product is Classic ₹540', (await p.$eval('#product-price', e => e.textContent)) === '₹540');
  ok('meta description comes from JSON', (await p.$eval('meta[name=description]', e => e.content)).startsWith('Steeped cold'));
  ok('all gallery images load', await p.evaluate(async () => { const imgs = [...document.querySelectorAll('.gallery-thumb__img,#gallery-main-frame img')]; await Promise.all(imgs.map(i => i.complete ? 1 : new Promise(r => { i.onload = i.onerror = r }))); return imgs.length >= 3 && imgs.every(i => i.naturalWidth > 0) }));
  await p.click('#qty-increase'); await p.click('#add-to-cart-btn'); await sleep(200);
  await p.click('#tab-hazelnut'); await sleep(700);
  ok('tab switch loads Hazelnut', (await p.$eval('#product-price', e => e.textContent)) === '₹580' && /Hazelnut/.test(await p.title()));
  await p.click('#add-to-cart-btn'); await sleep(200);
  await p.click('#cart-trigger'); await sleep(300);
  ok('cart subtotal 2×540+580 = ₹1,660', (await p.$eval('#cart-subtotal', e => e.textContent)) === '₹1,660', await p.$eval('#cart-subtotal', e => e.textContent));
  await p.type('#promo-input', 'brew15'); await p.click('.promo-form__btn'); await sleep(200);
  ok('BREW15 = 15% off → ₹1,411', (await p.$eval('#cart-total', e => e.textContent)) === '₹1,411', await p.$eval('#cart-total', e => e.textContent));
  await p.$eval('#promo-input', e => e.value = ''); await p.type('#promo-input', 'WRONG'); await p.click('.promo-form__btn'); await sleep(200);
  ok('wrong code rejected and discount removed', (await p.$eval('#cart-total', e => e.textContent)) === '₹1,660');
  await p.keyboard.press('Escape'); await sleep(200);
  ok('Escape closes cart', await p.$eval('#cart-drawer', e => e.hidden));
  await p.close();
}
// 7 rapid tab switching does not leave a stale product on screen
{
  const p = await page(375, 800, false, r => { if (r.url().includes('classic-cold-brew.json')) { setTimeout(() => r.continue(), 700); } else r.continue(); });
  await p.goto(BASE + '?product=hazelnut', { waitUntil: 'domcontentloaded' }); await sleep(900);
  await p.click('#tab-classic');           // slow response
  await sleep(50); await p.click('#tab-hazelnut'); // user changes mind
  await sleep(1800);
  const name = await p.$eval('#product-name', e => e.textContent);
  ok('rapid tab clicks: last click wins', /Hazelnut/.test(name), name);
  await p.close();
}
// 8 URL handling
for (const [q, exp] of [['?product=unknown', 'Classic'], ['?product=hazelnut-cold-brew', 'Hazelnut'], ['?product=HAZELNUT', 'Hazelnut']]) { const p = await page(); await go(p, q); ok(`URL ${q}`, new RegExp(exp).test(await p.$eval('#product-name', e => e.textContent))); await p.close(); }
// 9 broken product file
{
  const p = await page(375, 800, false, r => r.url().includes('hazelnut-cold-brew.json') ? r.respond({ status: 500, body: 'x' }) : r.continue());
  await go(p, '?product=hazelnut');
  ok('broken product JSON shows error + retry', await p.$eval('#error-state', e => !e.hidden) && (await p.$eval('#retry-load-btn', e => e.offsetHeight)) > 0);
  await p.close();
}
// 10 third product from JSON only
{
  const p = await page(375, 800, false, r => {
    const u = r.url();
    if (u.endsWith('data/products.json')) return r.respond({ status: 200, contentType: 'application/json', body: JSON.stringify({ default: 'classic', products: [{ id: 'classic', slug: 'classic-cold-brew', label: 'Classic Cold Brew', file: 'classic-cold-brew.json' }, { id: 'hazelnut', slug: 'hazelnut-cold-brew', label: 'Hazelnut Cold Brew', file: 'hazelnut-cold-brew.json' }, { id: 'third', slug: 'third', label: 'Third', file: 'hazelnut-cold-brew.json' }] }) });
    r.continue();
  });
  await go(p, '?product=third');
  ok('a new catalog line adds a tab with no code change', (await p.$$('.product-switcher__tab')).length === 3);
  await p.close();
}
await b.close();
server.close();
let fail = 0; for (const [s, n, e] of results) { if (s === 'FAIL') fail++; console.log(s.padEnd(5), n, e ? `— ${e}` : ''); }
console.log(`\n${results.length - fail}/${results.length} passed`);
process.exit(fail ? 1 : 0);
