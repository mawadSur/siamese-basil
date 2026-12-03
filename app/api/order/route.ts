import { logOrderRequest, validateOrder } from '@/lib/server/order';
import { readSiteOrigin, readStripeTestKey, stripeTestAdapter, stripeTestSessions } from '@/lib/server/stripe-checkout';

export const runtime = 'nodejs';

const maxBodyBytes = 64 * 1024;

function json(data: object, status = 200) {
  return Response.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  let input: unknown;
  const reader = request.body?.getReader();
  if (!reader) return json({ error: 'Send a valid JSON order.' }, 400);
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    let bytes = 0;
    let text = '';
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > maxBodyBytes) {
        void reader.cancel().catch(() => {});
        return json({ error: 'This order request is too large.' }, 413);
      }
      text += decoder.decode(value, { stream: true });
    }
    input = JSON.parse(text + decoder.decode());
  } catch {
    void reader.cancel().catch(() => {});
    return json({ error: 'Send a valid JSON order.' }, 400);
  } finally {
    reader.releaseLock();
  }

  const validated = validateOrder(input);
  if ('error' in validated) return json({ error: validated.error }, 400);

  let adapter = logOrderRequest;
  try {
    const key = readStripeTestKey(process.env.STRIPE_SECRET_KEY);
    if (key) {
      const origin = readSiteOrigin(process.env.NEXT_PUBLIC_SITE_URL);
      adapter = stripeTestAdapter(stripeTestSessions(key), origin);
    }
  } catch {
    return json({ error: 'Checkout is not configured correctly.' }, 503);
  }

  try {
    return json(await adapter(validated.order));
  } catch {
    // Do not reflect SDK errors, request contents, or credentials in responses or logs.
    return json({ error: 'Checkout is temporarily unavailable. Please try again.' }, 502);
  }
}
