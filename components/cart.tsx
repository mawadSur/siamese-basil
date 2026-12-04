'use client';
import Link from 'next/link';
import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { ArrowRight, Minus, Plus, X } from 'lucide-react';
import { estimate, lineKey, money, resolveLine, type CartLine } from '@/lib/catalog';

const storageKey = 'siamese-basil-cart-v1';
const empty: CartLine[] = [];
let lastRaw: string | null = null;
let lastLines = empty;
const listeners = new Set<() => void>();
function snapshot() {
  let value: string | null;
  try { value = localStorage.getItem(storageKey); } catch { return lastLines; }
  if (value !== lastRaw) {
    lastRaw = value;
    try {
      const parsed: unknown = value ? JSON.parse(value) : [];
      lastLines = Array.isArray(parsed) ? parsed.filter((line) => line && typeof line.id === 'string' && Array.isArray(line.options) && line.options.every((id: unknown) => typeof id === 'string') && typeof line.note === 'string' && line.note.length <= 200 && Number.isInteger(line.quantity) && line.quantity > 0 && line.quantity <= 20 && resolveLine(line)) : empty;
    } catch { lastLines = empty; }
  }
  return lastLines;
}
function store(items: CartLine[]) {
  lastLines = items;
  try { lastRaw = JSON.stringify(items); localStorage.setItem(storageKey, lastRaw); } catch { /* Storage is optional. */ }
  listeners.forEach((fn) => fn());
}
function subscribe(fn: () => void) {
  listeners.add(fn);
  window.addEventListener('storage', fn);
  return () => { listeners.delete(fn); window.removeEventListener('storage',fn); };
}

const serverCart = { items: empty, ready: false };
let clientCart = { items: empty, ready: true };
function cartSnapshot() {
  const items = snapshot();
  if (items !== clientCart.items) clientCart = { items, ready: true };
  return clientCart;
}

const CartContext = createContext<{ items: CartLine[]; ready: boolean; count: number; add: (line: CartLine) => void; change: (key: string, quantity: number) => void; clear: () => void; open: () => void; close: () => void } | null>(null);
export function useCart() { const cart = useContext(CartContext); if (!cart) throw new Error('Cart unavailable'); return cart; }
export function CartProvider({ children }: { children: ReactNode }) {
  const { items, ready } = useSyncExternalStore(subscribe, cartSnapshot, () => serverCart);
  const [shown, setShown] = useState(false);
  const count = items.reduce((sum, item) => sum + item.quantity, 0);
  const add = (line: CartLine) => {
    const previous = snapshot();
    const key = lineKey(line);
    const found = previous.find((item) => lineKey(item) === key);
    store(found ? previous.map((item) => lineKey(item) === key ? {...item, quantity: Math.min(20,item.quantity+line.quantity)} : item) : [...previous,line]);
    setShown(true);
  };
  const change = (key: string, quantity: number) => store(snapshot().flatMap((line) => lineKey(line) !== key ? [line] : quantity < 1 ? [] : [{ ...line, quantity: Math.min(20,quantity) }]));
  return <CartContext.Provider value={{ items, ready, count, add, change, clear: () => store([]), open: () => setShown(true), close: () => setShown(false) }}>{children}<CartDrawer shown={shown}/></CartContext.Provider>;
}

export function CartLines() {
  const {items,change} = useCart();
  return <ul className="cart-lines">{items.map((line) => {
    const resolved = resolveLine(line);
    if (!resolved) return null;
    const key = lineKey(line);
    return <li key={key}><div><h3>{resolved.item.name}</h3>{resolved.names.length > 0 && <p>{resolved.names.join(' · ')}</p>}{line.note && <p className="line-note">Note: {line.note}</p>}<div className="quantity"><button type="button" className="icon-button" onClick={() => change(key,line.quantity-1)} aria-label={`Decrease ${resolved.item.name} quantity`}><Minus size={15}/></button><span aria-label="Quantity">{line.quantity}</span><button type="button" className="icon-button" disabled={line.quantity >= 20} onClick={() => change(key,line.quantity+1)} aria-label={`Increase ${resolved.item.name} quantity`}><Plus size={15}/></button><button type="button" className="remove-line" onClick={() => change(key,0)}>Remove</button></div></div><strong className="price">{money(resolved.priceCents * line.quantity)}</strong></li>;
  })}</ul>;
}
export function CartTotals() {
  const { items } = useCart();
  const totals = estimate(items.reduce((sum, line) => sum + (resolveLine(line)?.priceCents ?? 0) * line.quantity, 0));
  return <dl className="cart-totals"><div><dt>Subtotal</dt><dd>{money(totals.subtotal)}</dd></div><div><dt>Estimated tax</dt><dd>{money(totals.tax)}</dd></div><div className="total"><dt>Estimated total</dt><dd>{money(totals.total)}</dd></div></dl>;
}
function CartDrawer({ shown }: { shown: boolean }) {
  const { close, items, count } = useCart();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current;
    if (shown && !dialog?.open) dialog?.showModal();
    else if (!shown && dialog?.open) dialog.close();
  },[shown]);
  return <dialog className="cart-drawer" ref={ref} onClose={close} aria-labelledby="drawer-title">
    <header><div><p className="eyebrow">PICKUP ORDER</p><h2 id="drawer-title">Your bag <span>({count})</span></h2></div><button type="button" className="icon-button" onClick={close} aria-label="Close bag" autoFocus><X size={20}/></button></header>
    {items.length ? <><CartLines/><div className="drawer-end"><CartTotals/><Link className="button button-primary" onClick={close} href="/order">Continue to checkout <ArrowRight size={17}/></Link></div></> : <div className="drawer-empty"><p>Your bag is empty.</p><Link className="button button-primary" onClick={close} href="/menu">Explore the menu <ArrowRight size={17}/></Link></div>}
  </dialog>;
}
