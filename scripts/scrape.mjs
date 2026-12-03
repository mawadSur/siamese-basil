import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdir, writeFile } from 'node:fs/promises';
import { load } from 'cheerio';

const origin = 'https://sb.thepos.online';
const dir = new URL('../data/scrape/', import.meta.url);
const run = promisify(execFile);
const clean = (s) => s.replace(/\s+/g, ' ').trim();
const cents = (s) => Math.round(Number(s.replaceAll(',', '')) * 100);
const save = (name, value) => writeFile(new URL(`../data/${name}`, import.meta.url), `${JSON.stringify(value, null, 2)}\n`);
await mkdir(dir, { recursive: true });

async function capture(path) {
  const url = new URL(path, origin);
  if (url.origin !== origin) throw new Error(`Unexpected source ${url.origin}`);
  const { stdout } = await run('curl', ['-fLsS', '--retry', '2', '--max-time', '25', url.href], { maxBuffer: 4_000_000 });
  // Strip ephemeral tokens before retaining public snapshots in version control.
  const html = stdout.replace(/(name="csrf_token" value=")[^"]+/g, '$1[redacted]')
    .replace(/(csrf_token\s*:\s*")[^"]+/g, '$1[redacted]');
  const filename = (url.pathname.slice(1).replaceAll('/', '--') || 'home') + '.html';
  await writeFile(new URL(filename, dir), html);
  return load(html);
}
async function pool(values, fn) {
  const result = [];
  for (let i = 0; i < values.length; i += 8) result.push(...await Promise.all(values.slice(i, i + 8).map(fn)));
  return result;
}

const [, about, shop] = await Promise.all(['/','/about-us','/shop'].map(capture));
const aboutCopy = [...new Set(about('main p, main span').toArray().map((el) => clean(about(el).text())).filter((text) => text.startsWith('Founded by Chatchai') && text.length < 500))];
if (!aboutCopy.length) throw new Error('No About copy found');
await save('about.json', { source: `${origin}/about-us`, copy: aboutCopy });

const categories = shop('[data-link-href^="/shop/category/"]').toArray().map((el) => ({ path: shop(el).attr('data-link-href'), name: clean(shop(el).text()) }));
const products = new Map();
const categoryRanks = new Map(categories.map((category, index) => [category.name, index]));
const links = ($) => $('[itemprop="name"][href^="/shop/"]').toArray().map((el) => new URL($(el).attr('href'), origin).pathname);
const categoryPages = await pool(categories, async ({path, name}) => {
  const $ = await capture(path);
  const pages = [...new Set($(`a.page-link[href^="${path}/page/"]`).toArray().map((el) => $(el).attr('href')))];
  return { name, paths: [...links($), ...(await pool(pages, capture)).flatMap(links)] };
});
for (const {name, paths} of categoryPages) for (const path of paths) {
  if (!products.has(path)) products.set(path, new Set());
  products.get(path).add(name);
}
const pages = [...new Set(shop('a.page-link[href^="/shop/page/"]').toArray().map((el) => shop(el).attr('href')))];
for (const path of [...links(shop), ...(await pool(pages, capture)).flatMap(links)]) if (!products.has(path)) products.set(path, new Set());

const rows = await pool([...products], async ([path, names]) => {
  const $ = await capture(path);
  const name = clean($('h1[itemprop="name"]').text());
  const priceLabel = $('.oe_price .oe_currency_value').first().text().trim();
  const price = cents(priceLabel);
  const tracking = JSON.parse($('#product_detail').attr('data-product-tracking-info') || '{}');
  const category = [...names][0] || tracking.item_category || null;
  const variants = $('.js_add_cart_variants');
  const rawRules = variants.attr('data-attribute_exclusions');
  const rules = !rawRules || rawRules === "{'exclusions: []'}" ? {} : JSON.parse(rawRules);
  const groups = variants.find('li.variant_attribute').toArray().map((group) => {
    const label = $(group).attr('data-attribute_name');
    const values = $(group).find('option[data-value_id], input[data-value_id]').toArray().map((el) => {
      const node = $(el);
      const extra = node.is('option') ? node : node.closest('label');
      const amount = extra.find('.variant_price_extra .oe_currency_value').first().text();
      return { id: node.attr('data-value_id'), name: clean(node.attr('data-value_name') || ''), extra: cents(amount) * (extra.find('.sign_badge_price_extra').text().trim() === '-' ? -1 : 1), selected: node.is('[selected], [checked]') };
    });
    if (!label || !values.length || values.some((v) => !v.id || !v.name || !Number.isInteger(v.extra))) throw new Error(`Unsupported option markup at ${path}`);
    return { name: label, values };
  });
  const base = price - groups.flatMap((g) => g.values.filter((v) => v.selected).slice(0, 1)).reduce((sum, v) => sum + v.extra, 0);
  const description = clean($('#product_details [itemprop="description"], #product_details .oe_structure[class*="description"]').text()) || clean($('meta[property="og:description"]').attr('content') || '');
  if (!name || !category || !priceLabel || !Number.isInteger(base) || base < 0) throw new Error(`Missing product data for ${path}`);
  const spice = groups.find((g) => g.name.toLowerCase() === 'spicy');
  const vegetarian = names.has('Vegetarian') || /\bvegetarian\b/i.test(name);
  return {
    id: path.split('-').at(-1), name, category, ...(names.size > 1 ? { categories: [...names] } : {}),
    description: description || null, priceCents: base, defaultPriceCents: price,
    ...(spice ? { spiceLevels: spice.values.map((v) => v.name) } : {}), ...(vegetarian ? { vegetarian: true } : {}),
    options: groups.map(({name, values}) => ({name, values: values.map(({id, name, extra}) => ({id, name, extraCents: extra})), defaultId: (values.find((v) => v.selected) || values[0]).id})),
    ...(Object.values(rules.exclusions || {}).some((v) => v.length) ? { exclusions: rules.exclusions } : {}),
    ...(rules.archived_combinations?.some((v) => v.length) ? { archived: rules.archived_combinations.filter((v) => v.length) } : {}),
    source: `${origin}${path}`,
  };
});
rows.sort((a,b) => (categoryRanks.get(a.category) ?? 99) - (categoryRanks.get(b.category) ?? 99));
await save('menu.json', rows);
console.log(`${rows.length} items, ${categories.length} category pages, ${rows.filter((row) => row.description).length} descriptions`);
