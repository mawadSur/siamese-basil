import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { estimate, resolveLine } from '@/lib/catalog';
import { pickupSlots } from '@/lib/restaurant';

const orderInput = z.strictObject({
  items: z.array(z.strictObject({
    id: z.string().min(1).max(64),
    options: z.array(z.string().min(1).max(64)).max(16),
    quantity: z.number().int().min(1).max(20),
    note: z.string().max(200).trim(),
  })).min(1).max(50),
  pickupDate: z.string().length(10).regex(/^\d{4}-\d{2}-\d{2}$/),
  pickupTime: z.string().length(5).regex(/^\d{2}:\d{2}$/),
  note: z.string().max(500).trim(),
});

export type OrderResult = { mode: 'request'; id: string } | { mode: 'stripe-test'; url: string };

type ValidatedLine = {
  id: string;
  name: string;
  options: string[];
  optionNames: string[];
  quantity: number;
  unitCents: number;
  note: string;
};

export type ValidatedOrder = {
  id: string;
  items: ValidatedLine[];
  pickupDate: string;
  pickupTime: string;
  note: string;
  totals: ReturnType<typeof estimate>;
};

export type OrderAdapter = (order: ValidatedOrder) => OrderResult | Promise<OrderResult>;

export function validateOrder(input: unknown, now = new Date()): { order: ValidatedOrder } | { error: string } {
  const parsed = orderInput.safeParse(input);
  if (!parsed.success) {
    return { error: 'Check your pickup date and time, item quantities (1–20 per line), and notes (200 characters per item, 500 per order).' };
  }
  const { items, pickupDate, pickupTime, note } = parsed.data;
  if (!pickupSlots(pickupDate, now).includes(pickupTime)) {
    return { error: 'That pickup time is no longer available. Please choose another time.' };
  }

  const lines: ValidatedLine[] = [];
  let subtotal = 0;
  let quantity = 0;
  for (const line of items) {
    const resolved = resolveLine(line);
    if (!resolved) return { error: 'A cart item or its options are no longer available.' };
    subtotal += resolved.priceCents * line.quantity;
    quantity += line.quantity;
    if (quantity > 99) return { error: 'Please limit your order to 99 items.' };
    lines.push({
      id: resolved.item.id,
      name: resolved.item.name,
      options: line.options,
      optionNames: resolved.names,
      quantity: line.quantity,
      unitCents: resolved.priceCents,
      note: line.note,
    });
  }
  return { order: { id: `SB-${randomUUID()}`, items: lines, pickupDate, pickupTime, note, totals: estimate(subtotal) } };
}

// Demo only. A future adapter can opt in to persisting notes; never spread the order into a log.
export const logOrderRequest: OrderAdapter = (order) => {
  console.info(JSON.stringify({
    event: 'order.request',
    id: order.id,
    items: order.items.map(({ id, options, quantity, unitCents }) => ({ id, options, quantity, unitCents })),
    pickupDate: order.pickupDate,
    pickupTime: order.pickupTime,
    totals: order.totals,
  }));
  return { mode: 'request', id: order.id };
};
