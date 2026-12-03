import type { Metadata } from 'next';
import Link from 'next/link';
import { PageHead } from '@/components/site';
import { findStripeConfirmation, readStripeTestKey, stripeTestSessions } from '@/lib/server/stripe-checkout';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Test checkout confirmation',
  description: 'Server-verified confirmation for a Stripe test-mode pickup order.',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};

export default async function OrderConfirmationPage({ searchParams }: {
  searchParams: Promise<{ session_id?: string | string[] }>;
}) {
  const { session_id } = await searchParams;
  const confirmation = await findStripeConfirmation(session_id, () => {
    const key = readStripeTestKey(process.env.STRIPE_SECRET_KEY);
    return key ? stripeTestSessions(key) : null;
  });

  return (
    <>
      <PageHead
        label="Test checkout"
        title={confirmation ? 'Test payment confirmed' : 'Payment not confirmed'}
        detail={confirmation
          ? 'No real charge was made and no order was sent to the restaurant.'
          : 'We couldn’t verify a completed test payment. If you just finished checkout, you can refresh this page to try again.'}
      />
      <div className="container-wide">
        {confirmation && <p>Reference: <strong>{confirmation.id}</strong></p>}
        <Link href="/order" className="button button-primary">Back to order</Link>
      </div>
    </>
  );
}
