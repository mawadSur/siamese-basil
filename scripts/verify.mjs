// Local-only QA driver: screenshots the running production server, collects console errors,
// checks the reduced-motion fallback, walks the ordering flow, and renders public/og.png.
// Usage: node scripts/verify.mjs [baseUrl]
import { chromium } from '../.local/browser/node_modules/playwright-core/index.mjs';
import { mkdir, readFile, readdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const shots = path.join(root, '.local/shots');
const executablePath = path.join(process.env.HOME, '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const problems = [];

const catalog = JSON.parse(await readFile(path.join(root, 'data/menu.json'), 'utf8'));
const photos = JSON.parse(await readFile(path.join(root, 'data/menu-photos.json'), 'utf8'));
const dishIds = new Set(catalog.map(({ id }) => id));
const missingPhotos = catalog.filter(({ id }) => !Object.hasOwn(photos, id)).map(({ name }) => name);
const menuFiles = await readdir(path.join(root, 'public/images/menu'));
const mappedFiles = new Set(Object.values(photos).map(({ src }) => path.posix.basename(src)));
if (missingPhotos.join(', ') !== 'Lipton Sweet Tea' || Object.keys(photos).length !== 53 || mappedFiles.size !== 51 || menuFiles.length !== mappedFiles.size || menuFiles.some((file) => !mappedFiles.has(file))) {
  problems.push(`menu photos: unexpected coverage; omitted entries: ${missingPhotos.join(', ')}`);
}
for (const [id, { src, source }] of Object.entries(photos)) {
  if (!dishIds.has(id) || !/^\/images\/menu\/\d+\.webp$/.test(src) || !source.startsWith(`https://sb.thepos.online/web/image/product.template/${id}/image_512/`)) {
    problems.push(`menu photos: invalid mapping for ${id}`);
    continue;
  }
  const bytes = await readFile(path.join(root, 'public', src.slice(1)));
  if (bytes.toString('latin1', 0, 4) !== 'RIFF' || bytes.toString('latin1', 8, 12) !== 'WEBP') problems.push(`menu photos: ${src} is not a WebP file`);
}

await mkdir(shots, { recursive: true });
const browser = process.env.QA_CHROME_CDP
  ? await chromium.connectOverCDP(process.env.QA_CHROME_CDP)
  : await chromium.launch({ executablePath, args: ['--no-sandbox'] });

function watch(page, label) {
  page.on('console', (msg) => { if (msg.type() === 'error') problems.push(`${label}: console ${msg.text()}`); });
  page.on('pageerror', (error) => problems.push(`${label}: pageerror ${error.message}`));
  page.on('requestfailed', (request) => {
    // Chromium cancels speculative preloads when a context closes or JS is disabled.
    const error = request.failure()?.errorText;
    const scriptBlockedByTest = label === 'no-js /' && error === 'csp' && /\/_next\/static\/chunks\/[^?]+\.js$/.test(request.url());
    if (error !== 'net::ERR_ABORTED' && !scriptBlockedByTest) problems.push(`${label}: ${error} ${request.url()}`);
  });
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
async function verifySplit(page, label) {
  await page.locator('.knife-story[data-split="on"]').waitFor();
  const seek = async (fraction) => {
    await page.evaluate((fraction) => {
      const rail = document.querySelector('.split-rail');
      const stack = document.querySelector('.split-stack');
      window.scrollTo(0, scrollY + stack.getBoundingClientRect().top + rail.clientHeight * fraction);
    }, fraction);
    await page.waitForTimeout(450);
  };
  const blade = page.locator('.knife-traveler');
  await seek(.38);
  const before = await blade.boundingBox();
  await seek(.67);
  const after = await blade.boundingBox();
  if (!before || !after || Math.abs(after.x - before.x) < 20) problems.push(`${label}: knife did not travel`);
  const split = await page.locator('.split-panel[data-cutting]').evaluate((panel) => {
    const [top, bottom] = panel.querySelectorAll('.panel-face');
    return getComputedStyle(top).clipPath.startsWith('polygon') && getComputedStyle(bottom).clipPath.startsWith('polygon') &&
      new DOMMatrix(getComputedStyle(top).transform).f < 0 && new DOMMatrix(getComputedStyle(bottom).transform).f > 0 &&
      bottom.inert && bottom.getAttribute('aria-hidden') === 'true';
  });
  if (!split) problems.push(`${label}: missing opposing clipped faces or inert duplicate`);
  await page.screenshot({ path: path.join(shots, `${label}-cut.png`) });
  await seek(1.01);
  if (await page.locator('.split-panel[data-past]').count() !== 1) problems.push(`${label}: the next chapter was not revealed`);
  await seek(0);
  if (await page.locator('.split-panel[data-past]').count()) problems.push(`${label}: the chapter did not reassemble`);
  await page.getByRole('link', { name: /skip animation/i }).click();
  if (!await page.locator('#menu-preview').evaluate((el) => el === document.activeElement)) problems.push(`${label}: skip link did not focus the preview`);
}
async function verifyLocalPhoto(image, expectedSrc, label) {
  await image.scrollIntoViewIfNeeded();
  await image.evaluate((img) => img.decode());
  const src = await image.evaluate((img) => {
    const url = new URL(img.currentSrc);
    return url.origin === location.origin && url.pathname === '/_next/image' ? url.searchParams.get('url') : null;
  });
  if (src !== expectedSrc) problems.push(`${label}: unexpected decoded image source: ${src}`);
}

async function verifyChefPortrait(page, label) {
  const portrait = page.getByRole('img', { name: 'Chatchai in a white chef’s uniform and hat, with arms folded', exact: true });
  await verifyLocalPhoto(portrait, '/images/story/chatchai.webp', label);
  await page.getByText('Chatchai, co-founder · Photo: Siamese Basil', { exact: true }).waitFor();
}

await verifySplit(home, 'desktop');
await home.close();
const staticHome = await browser.newContext({ reducedMotion: 'reduce' });
const featured = await visit(staticHome, 'home featured photos', '/');
for (const id of ['242', '221', '261']) {
  const { name } = catalog.find((dish) => dish.id === id);
  await verifyLocalPhoto(featured.getByRole('img', { name, exact: true }), photos[id].src, `home photo ${id}`);
}
await staticHome.close();
const story = await visit(desktop, 'desktop /story', '/story');
await verifyChefPortrait(story, 'desktop /story');
await story.evaluate(() => window.scrollTo(0, 0));
await story.screenshot({ path: path.join(shots, 'desktop-story.png') });
await story.close();
for (const [url, shot] of [['/menu', 'desktop-menu.png'], ['/visit', 'desktop-visit.png']]) {
  const page = await visit(desktop, `desktop ${url}`, url, { shot });
  await page.close();
}

// 2. Mobile pass, including a scroll through the knife story.
const mobile = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const mhome = await visit(mobile, 'mobile /', '/', { scroll: true, shot: 'mobile-home-end.png' });
const overflow = await mhome.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
if (overflow > 1) problems.push(`mobile /: horizontal overflow of ${overflow}px`);
await verifySplit(mhome, 'mobile');
await mhome.close();
const mstory = await visit(mobile, 'mobile /story', '/story');
await verifyChefPortrait(mstory, 'mobile /story');
if (await mstory.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) problems.push('mobile /story: horizontal overflow');
await mstory.locator('.chef-portrait').screenshot({ path: path.join(shots, 'mobile-story-portrait.png') });
await mstory.close();
const mmenu = await visit(mobile, 'mobile /menu', '/menu', { shot: 'mobile-menu.png' });
const count = mmenu.getByRole('status').filter({ hasText: /dish/ });
await count.filter({ hasText: /^54 dishes$/ }).waitFor();
const chips = mmenu.getByRole('group', { name: 'Menu categories' });
const vegetarian = chips.getByRole('button', { name: 'Vegetarian', exact: true });
await vegetarian.focus();
await vegetarian.press('Space');
await count.filter({ hasText: /^1 dish$/ }).waitFor();
if (await vegetarian.getAttribute('aria-pressed') !== 'true') problems.push('menu filters: keyboard selection did not update pressed state');
const search = mmenu.getByRole('searchbox', { name: 'Search dishes' });
await search.fill('  PAD THAI ');
await count.filter({ hasText: /^0 dishes$/ }).waitFor();
await mmenu.getByRole('button', { name: 'Clear filters' }).press('Enter');
await count.filter({ hasText: /^54 dishes$/ }).waitFor();
if (await search.inputValue() || !await search.evaluate((el) => el === document.activeElement) || await chips.getByRole('button', { name: 'All dishes' }).getAttribute('aria-pressed') !== 'true') problems.push('menu filters: reset did not clear state and restore search focus');
await search.fill('  PAD THAI ');
await count.filter({ hasText: /^1 dish$/ }).waitFor();
await verifyLocalPhoto(mmenu.getByRole('img', { name: 'Pad Thai Noodles', exact: true }), photos['242'].src, 'menu photo 242');
await search.fill('Lipton Sweet Tea');
const tea = mmenu.getByRole('article').filter({ has: mmenu.getByRole('heading', { name: 'Lipton Sweet Tea', exact: true }) });
await tea.getByText('Photo placeholder · No verified photo', { exact: true }).waitFor();
if (await tea.locator('img').count()) problems.push('menu photos: placeholder card contains a photograph');
await mmenu.close();

// 3. Reduced motion and no JavaScript: all chapters in normal reading order.
for (const [label, options] of [['reduced', { reducedMotion: 'reduce' }], ['no-js', { javaScriptEnabled: false }]]) {
  const context = await browser.newContext({ viewport: { width: 390, height: 844 }, ...options });
  const page = await visit(context, `${label} /`, '/');
  const stacked = await page.locator('.split-rail').evaluate((rail) => {
    const sections = [...rail.querySelectorAll('.split-panel')];
    return !rail.closest('[data-split]') && getComputedStyle(rail).position !== 'sticky' &&
      sections.length === 6 && sections.every((section, i) => !i || section.offsetTop > sections[i - 1].offsetTop);
  });
  if (!stacked) problems.push(`${label} /: chapters not in normal flow`);
  await page.getByRole('link', { name: /skip animation/i }).click();
  if (!page.url().endsWith('#menu-preview')) problems.push(`${label} /: native skip link did not work`);
  await context.close();
}

// 4. Empty and invalid storage: no checkout flash, no confirmation redirect.
for (const [label, raw] of [['empty cart', null], ['invalid cart', '{not-json']]) {
  const context = await browser.newContext();
  const page = await context.newPage();
  watch(page, label);
  await page.addInitScript((raw) => {
    if (raw !== null) localStorage.setItem('siamese-basil-cart-v1', raw);
    window.sawCheckout = false;
    new MutationObserver(() => {
      if (location.pathname === '/order' && document.querySelector('main .page-head, main .checkout-confirmation, main .checkout')) window.sawCheckout = true;
    }).observe(document, { childList: true, subtree: true });
  }, raw);
  await page.goto(`${base}/order`);
  await page.waitForURL(`${base}/menu`);
  if (await page.evaluate(() => window.sawCheckout)) problems.push(`${label}: checkout flashed before redirect`);
  await page.goto(`${base}/order/confirmation`);
  await page.getByRole('heading', { name: 'Payment not confirmed' }).waitFor();
  if (new URL(page.url()).pathname !== '/order/confirmation') problems.push(`${label}: independent confirmation redirected`);
  await context.close();
}

// 5. Ordering flow end to end in fallback mode, driven by keyboard where practical.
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
if (new URL(order.url()).pathname !== '/order' || await order.evaluate(() => JSON.parse(localStorage.getItem('siamese-basil-cart-v1')).length !== 0)) problems.push('order flow: confirmation did not survive clearing the cart');
await order.screenshot({ path: path.join(shots, 'order-confirmation.png') });
await order.close();
await menu.getByRole('button', { name: 'Close bag' }).click();
await addButton.click();
await menu.getByRole('button', { name: /add to bag/i }).click();
await menu.getByRole('link', { name: 'Continue to checkout' }).click();
await menu.getByRole('heading', { name: 'Pickup details' }).waitFor();
await menu.getByRole('button', { name: 'Remove', exact: true }).click();
await menu.waitForURL(`${base}/menu`);
await shop.close();

// 6. Render the Open Graph card.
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
