import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { test } from 'node:test';
import type Stripe from 'stripe';

// Next.js resolves the project's "@/" alias and the catalog's JSON import; supply both for Node tests.
const root = new URL('../', import.meta.url);
const hook = registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith('@/')) {
    const base = new URL(specifier.slice(2), root);
    const url = ['', '.ts', '.tsx'].map((suffix) => `${base.href}${suffix}`).find((candidate) => existsSync(new URL(candidate)));
    if (!url) throw new Error(`Cannot resolve ${specifier}`);
    return { url, shortCircuit: true };
  }
  const result = nextResolve(specifier, context);
  return specifier.endsWith('.json') ? { ...result, importAttributes: { type: 'json' } } : result;
} });
const { pickupDates, pickupSlots } = await import('@/lib/restaurant');
const { validateOrder } = await import('@/lib/server/order');
const { findStripeConfirmation, readSiteOrigin, readStripeTestKey, stripeTestAdapter } = await import('@/lib/server/stripe-checkout');
const { POST } = await import('@/app/api/order/route');
hook.deregister();

const now = new Date('2026-07-08T15:00:00.000Z'); // Wednesday 11:00 AM in New York (EDT).
const payload = {
  items: [{ id: '221', options: ['125', '128'], quantity: 2, note: 'line-private@example.test' }],
  pickupDate: '2026-07-08', pickupTime: '11:30', note: 'order-private@example.test',
};

function validatedOrder() {
  const result = validateOrder(payload, now);
  assert.ok('order' in result);
  return result.order;
}

test('validation resolves options and computes integer-cent totals using the catalog', () => {
  const order = validatedOrder();
  assert.match(order.id, /^SB-/);
  assert.equal(order.items[0].name, 'Emerald Curry');
  assert.deepEqual(order.items[0].optionNames, ['Medium', 'Chicken']);
  assert.equal(order.items[0].unitCents, 1799);
  assert.deepEqual(order.totals, { subtotal: 3598, tax: 216, total: 3814 });
});

test('validation rejects empty and oversized carts, invalid item options and quantities, and extra fields', () => {
  const line = payload.items[0];
  for (const input of [
    null,
    { ...payload, items: [] },
    { ...payload, items: Array(51).fill(line) },
    { ...payload, items: Array(5).fill({ ...line, quantity: 20 }) },
    { ...payload, email: 'not-collected@example.test' },
    { ...payload, note: 'x'.repeat(501) },
    ...[
      { id: 'not-an-item' }, { options: [] }, { options: ['128', '125'] }, { options: ['125', 'bogus'] },
      { quantity: 0 }, { quantity: 1.5 }, { quantity: '2' }, { quantity: 21 },
      { priceCents: 1 }, { note: 'x'.repeat(201) },
    ].map((changes) => ({ ...payload, items: [{ ...line, ...changes }] })),
  ]) assert.ok('error' in validateOrder(input, now));
});

test('pickup validation observes New York time, lead time, lunch closure and the booking horizon', () => {
  for (const changes of [
    { pickupDate: '2026-07-07' }, { pickupDate: '2026-07-15' }, { pickupDate: '2026-06-31' },
    { pickupTime: '11:29' }, { pickupTime: '11:31' }, { pickupTime: '15:00' },
    { pickupTime: '16:45' }, { pickupTime: '21:00' }, { pickupDate: '2026-07-11', pickupTime: '11:30' },
  ]) assert.ok('error' in validateOrder({ ...payload, ...changes }, now));
  assert.ok('error' in validateOrder(payload, new Date('2026-07-08T15:00:01Z')));
  assert.ok('order' in validateOrder({ ...payload, pickupDate: '2026-07-11', pickupTime: '12:30' }, now));
  assert.ok('order' in validateOrder({ ...payload, pickupTime: '17:00' }, now));
});

function sendOrder(body: string) {
  return POST(new Request('https://untrusted-host.example/api/order', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body,
  }));
}

function orderBody() {
  const current = new Date();
  const pickupDate = pickupDates(current)[1];
  return JSON.stringify({ ...payload, pickupDate, pickupTime: pickupSlots(pickupDate, current)[0] });
}

test('POST defaults to a note-free structured request log and returns its reference', async (t) => {
  const oldKey = process.env.STRIPE_SECRET_KEY;
  delete process.env.STRIPE_SECRET_KEY;
  t.after(() => {
    if (oldKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldKey;
  });
  const log = t.mock.method(console, 'info', () => {});
  const response = await sendOrder(orderBody());
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  const result = await response.json();
  assert.deepEqual(result, { mode: 'request', id: result.id });
  assert.match(result.id, /^SB-/);
  assert.equal(log.mock.calls.length, 1);
  const entry = JSON.parse(String(log.mock.calls[0].arguments[0]));
  const { pickupDate, pickupTime } = JSON.parse(orderBody());
  assert.deepEqual(entry, {
    event: 'order.request', id: result.id,
    items: [{ id: '221', options: ['125', '128'], quantity: 2, unitCents: 1799 }],
    pickupDate, pickupTime, totals: { subtotal: 3598, tax: 216, total: 3814 },
  });
});

test('POST rejects invalid JSON, oversized requests, and live Stripe configuration', async (t) => {
  const oldKey = process.env.STRIPE_SECRET_KEY;
  process.env.STRIPE_SECRET_KEY = 'sk_live_neverUse';
  t.after(() => {
    if (oldKey === undefined) delete process.env.STRIPE_SECRET_KEY;
    else process.env.STRIPE_SECRET_KEY = oldKey;
  });
  const log = t.mock.method(console, 'info', () => {});
  for (const [body, status] of [['{', 400], ['{}', 400], [' '.repeat(64 * 1024 + 1), 413], [orderBody(), 503]] as const) {
    const response = await sendOrder(body);
    assert.equal(response.status, status);
    const result = await response.json();
    assert.deepEqual(result, { error: result.error });
    assert.equal(typeof result.error, 'string');
    assert.doesNotMatch(result.error, /sk_live/);
  }
  assert.equal(log.mock.calls.length, 0);
});

test('Stripe uses only test credentials and an explicit site origin', () => {
  assert.equal(readStripeTestKey(undefined), null);
  assert.equal(readStripeTestKey('   '), null);
  assert.equal(readStripeTestKey('sk_test_dummy123'), 'sk_test_dummy123');
  for (const key of ['sk_live_dummy', 'pk_test_dummy', 'rk_test_dummy', 'sk_test_']) {
    assert.throws(() => readStripeTestKey(key));
  }
  assert.equal(readSiteOrigin('https://site.example/'), 'https://site.example');
  assert.equal(readSiteOrigin('http://localhost:3000'), 'http://localhost:3000');
  for (const url of [undefined, 'http://site.example', 'https://site.example/order', 'https://site.example/?x=1', 'https://user:password@site.example']) {
    assert.throws(() => readSiteOrigin(url));
  }
});

test('Stripe session uses catalog totals and fixed return paths without sending notes or email', async () => {
  const order = validatedOrder();
  const url = 'https://checkout.stripe.com/c/pay/test';
  const adapter = stripeTestAdapter({ async create(params: Stripe.Checkout.SessionCreateParams) {
    assert.deepEqual(params.line_items, [
      { quantity: 2, price_data: { currency: 'usd', unit_amount: 1799, product_data: { name: 'Emerald Curry', description: 'Medium · Chicken' } } },
      { quantity: 1, price_data: { currency: 'usd', unit_amount: 216, product_data: { name: 'Estimated tax' } } },
    ]);
    assert.equal(params.client_reference_id, order.id);
    assert.equal(params.success_url, 'https://site.example/order/confirmation?session_id={CHECKOUT_SESSION_ID}');
    assert.equal(params.cancel_url, 'https://site.example/order');
    assert.deepEqual(params.payment_method_types, ['card']);
    assert.equal(params.customer_email, undefined);
    assert.equal(params.payment_intent_data?.receipt_email, undefined);
    assert.doesNotMatch(JSON.stringify(params), /private@example\.test/);
    return { livemode: false, url };
  } }, 'https://site.example');
  assert.deepEqual(await adapter(order), { mode: 'stripe-test', url });
  for (const session of [{ livemode: true, url }, { livemode: false, url: null }, { livemode: false, url: 'https://example.test' }]) {
    const rejected = stripeTestAdapter({ create: async () => session }, 'https://site.example');
    await assert.rejects(async () => rejected(order));
  }
});

test('confirmation verifies a paid, completed, matching app session and exposes only its reference', async () => {
  const order = validatedOrder();
  const id = 'cs_test_abc123';
  const session = {
    id, livemode: false, mode: 'payment', status: 'complete', payment_status: 'paid',
    client_reference_id: order.id, metadata: { checkout: 'siamese-basil-pickup-demo' },
  } as const;
  assert.deepEqual(await findStripeConfirmation(id, () => ({ retrieve: async (requested) => {
    assert.equal(requested, id);
    return session;
  } })), { id: order.id });

  for (const invalid of [undefined, ['cs_test_abc123'], 'cs_live_abc123', 'cs_test_invalid/path', 'success']) {
    let called = false;
    assert.equal(await findStripeConfirmation(invalid, () => { called = true; return null; }), null);
    assert.equal(called, false);
  }
  for (const changes of [
    { id: 'cs_test_other' }, { livemode: true }, { mode: 'setup' }, { status: 'open' },
    { status: 'expired' }, { payment_status: 'unpaid' }, { client_reference_id: null }, { metadata: null },
  ] as const) {
    assert.equal(await findStripeConfirmation(id, () => ({ retrieve: async () => ({ ...session, ...changes }) })), null);
  }
  assert.equal(await findStripeConfirmation(id, () => null), null);
  assert.equal(await findStripeConfirmation(id, () => ({ retrieve: async () => { throw new Error('Stripe unavailable'); } })), null);
});
