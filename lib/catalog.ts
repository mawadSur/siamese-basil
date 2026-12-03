import raw from '../data/menu.json';

export type MenuItem = {
  id: string; name: string; category: string; categories?: string[]; description: string | null;
  priceCents: number; defaultPriceCents: number; spiceLevels?: string[]; vegetarian?: true;
  options: { name: string; values: { id: string; name: string; extraCents: number }[]; defaultId: string }[];
  exclusions?: Record<string,string[]>; archived?: string[][]; source: string;
};
export const menu = raw as MenuItem[];
export const categories = [...new Set(menu.flatMap((item) => item.categories ?? [item.category]))];
export const byId = (id: string) => menu.find((item) => item.id === id);
export const inCategory = (item: MenuItem, category: string) => item.category === category || item.categories?.includes(category);
export const money = (cents: number) => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
export const defaultOptions = (item: MenuItem) => item.options.map((group) => group.defaultId);
export function resolveOptions(item: MenuItem, ids: string[]) {
  if (ids.length !== item.options.length || ids.some((id) => item.exclusions?.[id]?.some((exclude) => ids.includes(exclude))) || item.archived?.some((combo) => combo.length === ids.length && combo.every((id) => ids.includes(id)))) return null;
  const values = item.options.map((group, i) => group.values.find((value) => value.id === ids[i]));
  if (!values.every((value) => value !== undefined)) return null;
  return { priceCents: item.priceCents + values.reduce((sum, value) => sum + value.extraCents, 0), names: values.map((value) => value.name) };
}
export type CartLine = { id: string; options: string[]; quantity: number; note: string };
export const lineKey = ({ id, options, note }: CartLine) => JSON.stringify([id, options, note]);
export function resolveLine(line: CartLine) {
  const item = byId(line.id);
  const options = item && resolveOptions(item, line.options);
  return item && options ? { ...line, item, ...options } : null;
}
export const estimatedTaxBps = 600; // Demo estimate only; confirm actual rate with owner before enabling production ordering.
export function estimate(subtotal: number) {
  const tax = Math.round(subtotal * estimatedTaxBps / 10_000);
  return { subtotal, tax, total: subtotal + tax };
}
