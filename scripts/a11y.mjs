// Local-only accessibility audit: runs axe-core (WCAG 2.1 A/AA) against every page
// at desktop and mobile widths, plus the cart drawer and the item options dialog.
// Usage: node scripts/a11y.mjs [baseUrl]
import { chromium } from '../.local/browser/node_modules/playwright-core/index.mjs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const base = process.argv[2] ?? 'http://127.0.0.1:3000';
const executablePath = path.join(process.env.HOME, '.cache/ms-playwright/chromium-1255/chrome-linux64/chrome');
const axeSource = await readFile(path.join(root, '.local/browser/node_modules/axe-core/axe.min.js'), 'utf8');
const tags = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'best-practice'];
const problems = [];

async function audit(page, label) {
  await page.addScriptTag({ content: axeSource });
  const { violations } = await page.evaluate((runTags) => window.axe.run(document, { runOnly: { type: 'tag', values: runTags } }), tags);
  for (const violation of violations) {
    const where = violation.nodes.slice(0, 3).map((node) => node.target.join(' ')).join(' | ');
    problems.push(`${label}: [${violation.impact}] ${violation.id} — ${violation.help} (${violation.nodes.length}×: ${where})`);
  }
  return violations.length;
}

const browser = process.env.QA_CHROME_CDP
  ? await chromium.connectOverCDP(process.env.QA_CHROME_CDP)
  : await chromium.launch({ executablePath, args: ['--no-sandbox'] });
const pages = ['/', '/story', '/menu', '/visit', '/order', '/order/confirmation'];
const catalog = JSON.parse(await readFile(path.join(root, 'data/menu.json'), 'utf8'));
const padThai = catalog.find((dish) => dish.id === '242');
const checkoutCart = [{ id: padThai.id, options: padThai.options.map((group) => group.defaultId), quantity: 1, note: '' }];

for (const [name, viewport] of [['desktop', { width: 1440, height: 900 }], ['mobile', { width: 390, height: 844 }]]) {
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1 });
  for (const url of pages) {
    const page = await context.newPage();
    if (url === '/order') await page.addInitScript((cart) => localStorage.setItem('siamese-basil-cart-v1', JSON.stringify(cart)), checkoutCart);
    await page.goto(`${base}${url}`, { waitUntil: 'load' });
    if (url === '/order') await page.getByRole('heading', { name: 'Pickup details' }).waitFor();
    if (url === '/order/confirmation') await page.getByRole('heading', { name: 'Payment not confirmed' }).waitFor();
    const count = await audit(page, `${name} ${url}`);
    console.log(`${name.padEnd(7)} ${url.padEnd(8)} ${count ? `${count} violation(s)` : 'clean'}`);
    await page.close();
  }
  await context.close();
}

// Open UI: the item options dialog and the cart drawer are only in the tree once opened.
const shop = await browser.newContext({ viewport: { width: 1280, height: 900 } });
const menu = await shop.newPage();
await menu.goto(`${base}/menu`, { waitUntil: 'load' });
const addButton = menu.getByRole('button', { name: /^Add Pad Thai Noodles$/i });
await addButton.waitFor();
let opened = false;
for (let attempt = 0; attempt < 20 && !opened; attempt += 1) {
  await addButton.click();
  opened = await menu.waitForSelector('dialog[open] form', { timeout: 1500 }).then(() => true, () => false);
}
if (!opened) problems.push('item dialog never opened');
else console.log(`dialog  /menu    ${(await audit(menu, 'item dialog')) || 'clean'}`);
// Adding to the bag opens the drawer on its own, so there is nothing to click here.
await menu.getByRole('button', { name: /add to bag/i }).click();
await menu.waitForSelector('dialog.cart-drawer[open]', { timeout: 5000 });
console.log(`drawer  /menu    ${(await audit(menu, 'cart drawer')) || 'clean'}`);
await menu.close();
await shop.close();

await browser.close();
console.log(problems.length ? `\nFAIL\n- ${problems.join('\n- ')}` : '\nPASS — no axe-core violations');
process.exit(problems.length ? 1 : 0);
