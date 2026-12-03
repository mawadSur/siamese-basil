'use client';
import { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { ArrowUpRight, Menu, ShoppingBag, X } from 'lucide-react';
import { Brand } from './brand';
import { useCart } from './cart';

const links = [['Home','/'],['Our Story','/story'],['Menu','/menu'],['Visit','/visit']];
export function SiteHeader() {
  const pathname = usePathname();
  const [expanded, setExpanded] = useState(false);
  const { count, open } = useCart();
  const nav = links.map(([name,href]) => <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined} onClick={() => setExpanded(false)}>{name}</Link>);
  return <header className="site-header" id="top"><div className="container-wide header-row"><Brand/><nav className="nav" aria-label="Main navigation">{nav}</nav><div className="header-actions"><button className="icon-button cart-trigger" type="button" onClick={open} aria-label={`Open bag, ${count} ${count === 1 ? 'item' : 'items'}`}><ShoppingBag size={17}/><span aria-hidden="true">{count}</span></button><Link className="button button-primary header-order" href="/order">Order online <ArrowUpRight size={15}/></Link><button className="icon-button mobile-toggle" type="button" aria-label={expanded ? 'Close navigation' : 'Open navigation'} aria-expanded={expanded} aria-controls="mobile-nav" onClick={() => setExpanded(!expanded)}>{expanded ? <X size={21}/> : <Menu size={21}/>}</button></div></div><nav className="container-wide mobile-nav" aria-label="Mobile navigation" id="mobile-nav" hidden={!expanded}>{nav}<Link href="/order" onClick={() => setExpanded(false)}>Order online</Link></nav></header>;
}
