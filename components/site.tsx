import Link from 'next/link';
import { ArrowDownRight, ArrowUpRight, MapPin } from 'lucide-react';
import { Brand, Knife } from './brand';
import { restaurant } from '@/lib/restaurant';

export function SectionLabel({ number, children }: { number?: string; children: React.ReactNode }) {
  return <p className="eyebrow"><span className="label-line"/>{number && <span className="section-number">{number} /</span>}{children}</p>;
}
export function PageHead({ label, title, detail }: { label: string; title: string; detail?: string }) {
  return <header className="page-head container-wide"><SectionLabel>{label}</SectionLabel><h1>{title}</h1>{detail && <p className="lede">{detail}</p>}<Knife className="heading-knife" divider/></header>;
}
export function TextLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <Link href={href} className="text-link">{children} <ArrowUpRight size={17}/></Link>;
}
export function SiteFooter() {
  return <footer className="footer"><div className="container-wide footer-grid"><div><Brand/><p>Family-owned Thai restaurant<br/>Norcross, Georgia</p></div><div><p className="eyebrow">FIND US</p><a href={restaurant.map}><MapPin size={16}/><span>{restaurant.street}<br/>{restaurant.city}</span></a></div><div><p className="eyebrow">GET IN TOUCH</p><a href={restaurant.tel}>{restaurant.phone}</a><a href={`mailto:${restaurant.email}`}>{restaurant.email}</a></div><a href="#top" className="footer-top">Back to top <ArrowDownRight size={16}/></a></div><div className="container-wide footer-bottom"><span>SIAMESE BASIL · EST. 1996</span><Link href="/menu">View menu <ArrowUpRight size={14}/></Link></div></footer>;
}
