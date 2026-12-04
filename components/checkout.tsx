'use client';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, Check } from 'lucide-react';
import { CartLines, CartTotals, useCart } from './cart';
import { dateLabel, pickupDates, pickupSlots, restaurant, timeLabel } from '@/lib/restaurant';

type Confirmation = { id: string; date: string; time: string };
export function Checkout({ stripeTest, children }: { stripeTest: boolean; children: ReactNode }) {
  const { items, clear, ready } = useCart();
  const router = useRouter();
  const [now,setNow] = useState<Date | null>(null);
  const [date,setDate] = useState('');
  const [time,setTime] = useState('');
  const [note,setNote] = useState('');
  const [pending,setPending] = useState(false);
  const [error,setError] = useState('');
  const [confirmation,setConfirmation] = useState<Confirmation | null>(null);
  const confirmationHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const update = () => setNow(new Date());
    const first = window.setTimeout(update,0);
    const timer = window.setInterval(update,15_000);
    window.addEventListener('focus',update);
    return () => {window.clearTimeout(first);window.clearInterval(timer);window.removeEventListener('focus',update);};
  }, []);
  const redirect = ready && !items.length && !confirmation && !pending;
  useEffect(() => { if (redirect) router.replace('/menu'); }, [redirect, router]);
  useEffect(() => { if (confirmation) confirmationHeading.current?.focus(); },[confirmation]);
  const dates = now ? pickupDates(now) : [];
  const selectedDate = dates.includes(date) ? date : dates.find((value) => pickupSlots(value,now!).length) ?? '';
  const slots = now && selectedDate ? pickupSlots(selectedDate,now) : [];
  const selectedTime = slots.includes(time) ? time : '';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending || !items.length || !selectedTime) return;
    setPending(true); setError('');
    try {
      const response = await fetch('/api/order',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({items,pickupDate:selectedDate,pickupTime:selectedTime,note:note.trim()})});
      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Could not submit your order. Please try again.');
      if (result.mode === 'stripe-test') { window.location.assign(result.url); return; }
      if (result.mode !== 'request' || typeof result.id !== 'string') throw new Error('The order response was incomplete.');
      setConfirmation({ id:result.id,date:selectedDate,time:selectedTime }); clear();
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Could not submit your order. Please try again.');
      setNow(new Date());
    } finally { setPending(false); }
  }

  if (confirmation) return <>{children}<section className="checkout-confirmation container-wide"><Check className="confirmation-marker" size={34}/><h2 ref={confirmationHeading} tabIndex={-1}>Test request recorded.</h2><p>Reference: <strong>{confirmation.id}</strong></p><p>{dateLabel(confirmation.date)} at {timeLabel(confirmation.time)} Eastern</p><p className="lede">This request was not sent to the restaurant, and no payment was taken. To place a real order, call <a className="text-link" href={restaurant.tel}>{restaurant.phone}</a>.</p><Link className="button button-primary" href="/menu">Back to the menu <ArrowRight size={16}/></Link></section></>;
  if (!ready || !items.length) return <noscript><p className="container-wide">Pickup checkout requires JavaScript. <Link href="/menu">Browse the menu</Link>.</p></noscript>;
  return <>{children}<div className="checkout container-wide"><section aria-labelledby="bag-title"><h2 id="bag-title">Your bag</h2><CartLines/><Link href="/menu" className="text-link">Add more dishes <ArrowRight size={16}/></Link></section><section className="checkout-sheet" aria-labelledby="checkout-title"><h2 id="checkout-title">Pickup details</h2><form className="pickup-form" onSubmit={submit}>
    <p className="checkout-note">{restaurant.street}, {restaurant.city}. All times are Eastern.</p>
    <label>Pickup date<select value={selectedDate} onChange={(e) => {setDate(e.target.value);setTime('');}} required disabled={!now || pending}>{!dates.length && <option value="">Loading dates…</option>}{dates.map((value) => <option key={value} value={value}>{dateLabel(value)}</option>)}</select></label>
    <label>Pickup time<select value={selectedTime} onChange={(e) => setTime(e.target.value)} required disabled={!slots.length || pending}><option value="">{slots.length ? 'Select a time' : 'No times available'}</option>{slots.map((value) => <option key={value} value={value}>{timeLabel(value)}</option>)}</select></label>
    <p className="checkout-note">Pickup times are at least 30 minutes from now and within posted hours.</p>
    <label>Order note (optional)<textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3} maxLength={300} disabled={pending}/></label>
    <CartTotals/>
    <p className="checkout-note">{stripeTest ? 'Stripe test checkout only. Use a Stripe test card, not real card details.' : 'Demo request only. No payment is collected and nothing is sent to the restaurant.'}</p>
    {error && <p className="form-error" role="alert">{error}</p>}
    <button className="button button-primary" type="submit" disabled={!selectedTime || pending}>{pending ? 'Submitting…' : stripeTest ? 'Continue to Stripe test checkout' : 'Submit test order request'} <ArrowRight size={16}/></button>
  </form></section></div></>;
}
