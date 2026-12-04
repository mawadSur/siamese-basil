// Local-only QA driver: screenshots the running dev server, collects console errors,
// checks the reduced-motion fallback, walks the ordering flow, and renders public/og.png.
// Usage: node scripts/verify.mjs [baseUrl]
import { chromium } from '../.local/browser/node_modules/playwright-core/index.mjs';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const shots = path.join(root, '.local/shots');
const executablePath = path.join(process.env.HOME, '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const problems = [];

await mkdir(shots, { recursive: true });
const browser = await chromium.launch({ executablePath, args: ['--no-sandbox'] });

function watch(page, label) {
  page.on('console', (msg) => { if (msg.type() === 'error') problems.push(`${label}: console ${msg.text()}`); });
  page.on('pageerror', (error) => problems.push(`${label}: pageerror ${error.message}`));
  page.on('requestfailed', (request) => problems.push(`${label}: request failed ${request.url()}`));
}

async function visit(context, label, url, { scroll = false, shot } = {}) {
  const page = await context.newPage();
  watch(page, label);
  const response = await page.goto(`${base}${url}`, { waitUntil: 'load' });
  if (response?.status() !== 200) problems.push(`${label}: HTTP ${response?.status()}`);
  if (scroll) {
    const height = await page.evaluate(() => document.body.scrollHeight);
    for (let y = 0; y <= height; y += 400) {
      await page.mouse.wheel(0, 400);
      await page.waitForTimeout(90);
    }
    await page.waitForTimeout(400);
  }
  if (shot) await page.screenshot({ path: path.join(shots, shot), fullPage: false });
  return page;
}

// 1. Desktop pass over every page, scrolling the homepage through all five cuts.
const desktop = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
const home = await visit(desktop, 'desktop /', '/', { scroll: true, shot: 'desktop-home-end.png' });
await home.evaluate(() => window.scrollTo(0, 0));
await home.waitForTimeout(500);
await home.screenshot({ path: path.join(shots, 'desktop-home-hero.png') });
const knifeMoved = await home.evaluate(async () => {
  const blade = document.querySelector('.knife-traveler');
  if (!blade) return 'missing .knife-traveler';
  const before = blade.getBoundingClientRect();
  window.scrollTo(0, window.innerHeight * 2.2);
  await new Promise((r) => setTimeout(r, 900));
  const after = blade.getBoundingClientRect();
  return Math.abs(after.top - before.top) > 20 || Math.abs(after.left - before.left) > 20 ? 'ok' : 'knife did not travel on scroll';
});
if (knifeMoved !== 'ok') problems.push(`desktop /: ${knifeMoved}`);
const skip = await home.evaluate(() => {
  const link = [...document.querySelectorAll('a')].find((a) => /skip animation/i.test(a.textContent ?? ''));
  return link ? link.getAttribute('href') : 'missing';
});
if (skip !== '#menu-preview') problems.push(`desktop /: skip-animation link href is ${skip}`);
await home.close();
for (const [url, shot] of [['/story', 'desktop-story.png'], ['/menu', 'desktop-menu.png'], ['/visit', 'desktop-visit.png'], ['/order', 'desktop-order.png']]) {
  const page = await visit(desktop, `desktop ${url}`, url, { shot });
  await page.close();
}

// 2. Mobile pass, including a scroll through the knife story.
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mhome = await visit(mobile, 'mobile /', '/', { scroll: true, shot: 'mobile-home-end.png' });
const overflow = await mhome.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 1) problems.push(`mobile /: horizontal overflow of ${overflow}px`);
await mhome.close();
const mmenu = await visit(mobile, 'mobile /menu', '/menu', { shot: 'mobile-menu.png' });
await mmenu.close();

// 3. Reduced motion: no pinning, static divider knives visible.
const reduced = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' });
const rhome = await visit(reduced, 'reduced /', '/', { scroll: true, shot: 'reduced-home.png' });
const fallback = await rhome.evaluate(() => {
  const pin = document.querySelector('.knife-pin');
  const statics = [...document.querySelectorAll('.cut-static')];
  const pinned = pin ? getComputedStyle(pin).display !== 'none' : false;
  const shown = statics.filter((node) => getComputedStyle(node).display !== 'none').length;
  return { pinned, statics: statics.length, shown, pinSpacer: Boolean(document.querySelector('.pin-spacer')) };
});
if (fallback.pinned) problems.push('reduced /: .knife-pin is still displayed');
if (fallback.shown !== fallback.statics || !fallback.statics) problems.push(`reduced /: ${fallback.shown}/${fallback.statics} static knives visible`);
if (fallback.pinSpacer) problems.push('reduced /: ScrollTrigger pin spacer present');
await rhome.close();

// 4. Ordering flow end to end in fallback mode, driven by keyboard where practical.
const shop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const menu = await visit(shop, 'order flow', '/menu');
const addButton = menu.getByRole('button', { name: /^Add Pad Thai Noodles$/i });
await addButton.waitFor();
let opened = false;
for (let attempt = 0; attempt < 20 && !opened; attempt += 1) {
  // React may not have hydrated the card yet; retry until the dialog answers.
  await addButton.click();
  opened = await menu.waitForSelector('dialog[open] form', { timeout: 1500 }).then(() => true, () => false);
}
if (!opened) problems.push('order flow: item dialog never opened');
await menu.getByRole('button', { name: /add to bag/i }).click();
await menu.waitForTimeout(500);
await menu.screenshot({ path: path.join(shots, 'order-added.png') });
const bagCount = await menu.evaluate(() => document.querySelector('.cart-trigger')?.getAttribute('aria-label') ?? 'missing');
if (!/Open bag, 1 item$/.test(bagCount)) problems.push(`order flow: bag label is "${bagCount}"`);
const order = await visit(shop, 'order flow /order', '/order');
await order.waitForFunction(() => {
  const select = document.querySelectorAll('.pickup-form select')[1];
  return select && select.options.length > 1;
}, null, { timeout: 15_000 });
const times = await order.evaluate(() => [...document.querySelectorAll('.pickup-form select')[1].options].map((o) => o.value).filter(Boolean));
await order.selectOption('.pickup-form select >> nth=1', times[0]);
await order.getByRole('textbox').fill('No peanuts please.');
await order.screenshot({ path: path.join(shots, 'order-form.png') });
await order.getByRole('button', { name: /submit test order request/i }).click();
await order.waitForSelector('.checkout-confirmation', { timeout: 15_000 });
const reference = await order.evaluate(() => document.querySelector('.checkout-confirmation strong')?.textContent ?? 'missing');
if (!/^SB-/.test(reference)) problems.push(`order flow: confirmation reference is ${reference}`);
const focused = await order.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.textContent ?? '').slice(0, 24));
if (!/^H2/.test(focused)) problems.push(`order flow: focus after submit is ${focused}`);
await order.screenshot({ path: path.join(shots, 'order-confirmation.png') });
await order.close();

// 5. Render the Open Graph card.
const og = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
const card = await og.newPage();
await card.goto(`file://${path.join(root, 'scripts/og-card.html')}`, { waitUntil: 'load' });
await card.evaluate(() => document.fonts.ready);
await card.waitForTimeout(300);
await card.screenshot({ path: path.join(root, 'public/og.png') });
await card.close();

await browser.close();
console.log(problems.length ? `FAIL\n- ${problems.join('\n- ')}` : `PASS — reference ${reference}, bag ${bagCount}, shots in .local/shots`);
process.exit(problems.length ? 1 : 0);
