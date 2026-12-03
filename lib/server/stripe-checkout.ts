import Stripe from 'stripe';
import type { OrderAdapter, ValidatedOrder } from '@/lib/server/order';

const checkoutTag = 'siamese-basil-pickup-demo';
const testSessionId = /^cs_test_[A-Za-z0-9]{1,200}$/;
const orderId = /^SB-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

type CheckoutSessions = {
  create(params: Stripe.Checkout.SessionCreateParams): Promise<Pick<Stripe.Checkout.Session, 'livemode' | 'url'>>;
  retrieve(id: string): Promise<Pick<Stripe.Checkout.Session,
    'id' | 'livemode' | 'mode' | 'status' | 'payment_status' | 'client_reference_id' | 'metadata'>>;
};

export function readStripeTestKey(value: string | undefined) {
  const key = value?.trim();
  if (!key) return null;
  if (!/^sk_test_[A-Za-z0-9]+$/.test(key)) throw new Error('A Stripe test secret key is required.');
  return key;
}

export function readSiteOrigin(value: string | undefined) {
  if (!value) throw new Error('A checkout site URL is required.');
  const url = new URL(value);
  const loopback = ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
  if ((url.protocol !== 'https:' && !(loopback && url.protocol === 'http:')) ||
      url.username || url.password || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Set the checkout site URL to an HTTPS origin or an HTTP loopback origin.');
  }
  return url.origin;
}

export function stripeTestSessions(key: string) {
  const secret = readStripeTestKey(key);
  if (!secret) throw new Error('A Stripe test secret key is required.');
  return new Stripe(secret, { timeout: 8_000, maxNetworkRetries: 0, telemetry: false }).checkout.sessions;
}

function sessionParams(order: ValidatedOrder, origin: string): Stripe.Checkout.SessionCreateParams {
  const lineItems = order.items.map(({ name, optionNames, quantity, unitCents }) => ({
    quantity,
    price_data: {
      currency: 'usd',
      unit_amount: unitCents,
      product_data: { name, ...(optionNames.length ? { description: optionNames.join(' · ') } : {}) },
    },
  }));
  if (order.totals.tax > 0) {
    lineItems.push({ quantity: 1, price_data: {
      currency: 'usd', unit_amount: order.totals.tax, product_data: { name: 'Estimated tax' },
    } });
  }
  return {
    mode: 'payment',
    payment_method_types: ['card'],
    wallet_options: { link: { display: 'never' } },
    adaptive_pricing: { enabled: false },
    customer_creation: 'if_required',
    line_items: lineItems,
    client_reference_id: order.id,
    metadata: { checkout: checkoutTag, pickupDate: order.pickupDate, pickupTime: order.pickupTime },
    success_url: `${origin}/order/confirmation?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/order`,
  };
}

export function stripeTestAdapter(sessions: Pick<CheckoutSessions, 'create'>, origin: string): OrderAdapter {
  return async (order) => {
    const session = await sessions.create(sessionParams(order, origin));
    if (session.livemode !== false || !session.url) throw new Error('Stripe test checkout is unavailable.');
    const url = new URL(session.url);
    if (url.origin !== 'https://checkout.stripe.com' || url.username || url.password) {
      throw new Error('Stripe returned an unexpected checkout URL.');
    }
    return { mode: 'stripe-test', url: session.url };
  };
}

export async function findStripeConfirmation(
  sessionId: unknown,
  getSessions: () => Pick<CheckoutSessions, 'retrieve'> | null,
) {
  if (typeof sessionId !== 'string' || !testSessionId.test(sessionId)) return null;
  try {
    const session = await getSessions()?.retrieve(sessionId);
    if (!session || session.id !== sessionId || session.livemode !== false || session.mode !== 'payment' ||
        session.status !== 'complete' || session.payment_status !== 'paid' ||
        session.metadata?.checkout !== checkoutTag || !session.client_reference_id ||
        !orderId.test(session.client_reference_id)) return null;
    return { id: session.client_reference_id };
  } catch {
    // Do not surface or log Stripe errors or session details, which may contain PII.
    return null;
  }
}
