import type { Metadata } from 'next';
import { Checkout } from '@/components/checkout';
import { PageHead } from '@/components/site';
import { readStripeTestKey } from '@/lib/server/stripe-checkout';

export const metadata: Metadata = { title: 'Order Pickup', description: 'Build a pickup order from the Siamese Basil Thai menu and choose a collection time in Norcross, Georgia.' };
export const dynamic = 'force-dynamic';

export default function OrderPage() {
  let stripeTest = false;
  try { stripeTest = Boolean(readStripeTestKey(process.env.STRIPE_SECRET_KEY) && process.env.NEXT_PUBLIC_SITE_URL); } catch { stripeTest = false; }
  return <Checkout stripeTest={stripeTest}><PageHead label="Order online / Pickup" title="Pickup order." detail="Review your bag, choose a pickup time, and submit the order."/></Checkout>;
}
