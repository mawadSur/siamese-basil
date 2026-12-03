import Link from 'next/link';
import { ArrowDown, ArrowRight, ArrowUpRight } from 'lucide-react';
import { Knife } from '@/components/brand';
import { FoodImage, type FoodImageName } from '@/components/food-image';
import { IngredientCut, KnifeStory } from '@/components/knife-story';
import { SectionLabel, TextLink } from '@/components/site';
import { Hours, OpenStatus } from '@/components/visit-details';
import { byId, money } from '@/lib/catalog';
import { restaurant } from '@/lib/restaurant';

const featured: { id: string; image: FoodImageName }[] = [{id:'242',image:'padThai'},{id:'221',image:'curry'},{id:'261',image:'mango'}];
const preview = ['254','243','232','253'];

export default function Home() {
  return <KnifeStory>
    <section className="hero container-wide" aria-labelledby="hero-title">
      <div><SectionLabel>Norcross, Georgia · Est. 1996</SectionLabel><h1 id="hero-title"><span>Siamese</span><span className="italic">Basil.</span></h1><p className="lede">Authentic Thai food, from a family-owned kitchen in Norcross.</p><div className="hero-actions"><Link className="button button-primary" href="/order">Order pickup <ArrowUpRight size={17}/></Link><Link className="button button-secondary" href="/menu">Explore the menu <ArrowRight size={17}/></Link></div></div>
      <div className="hero-art"><span aria-hidden="true" className="hero-index">FIG. 01 — THE BLADE</span><FoodImage name="hero" heroLabel="The Knife · An ingredient study"/><Knife className="hero-knife"/></div>
    </section>
    <div className="hero-note container-wide"><span>Scroll to follow the knife</span><a href="#menu-preview">Skip animation / Jump to menu <ArrowDown size={15}/></a></div>
    <IngredientCut index={0}/>
    <section className="story-block container-wide" aria-labelledby="story-title"><FoodImage name="story"/><div><SectionLabel number="01">Our Story</SectionLabel><h2 id="story-title">From our <em className="italic">family.</em></h2><p className="lede">In the fall of 1996, Chatchai and Jirawan founded Siamese Basil. Today, it’s a family-owned Thai restaurant in Norcross, Georgia.</p><TextLink href="/story">Read our story</TextLink></div></section>
    <IngredientCut index={1}/>
    <section className="container-wide" aria-labelledby="signature-title"><div className="chapter-top"><div><SectionLabel number="02">Signature Dishes</SectionLabel><h2 id="signature-title">From the <em className="italic">menu.</em></h2></div><TextLink href="/menu">See the whole menu</TextLink></div><div className="signature-grid">{featured.map(({id,image}) => { const dish = byId(id); return dish && <article key={id} className="dish-card"><FoodImage name={image}/><div className="dish-copy"><h3>{dish.name}</h3><div className="dish-meta"><span>{dish.category}</span><strong>{money(dish.defaultPriceCents)}</strong></div></div></article>; })}</div></section>
    <IngredientCut index={2}/>
    <section id="menu-preview" tabIndex={-1} className="preview container-wide" aria-labelledby="preview-title"><div><SectionLabel number="03">Menu Preview</SectionLabel><h2 id="preview-title">What sounds <em className="italic">good?</em></h2><p className="lede">Start with spring rolls, find your favorite noodles, or explore the curries.</p><TextLink href="/menu">Browse the menu</TextLink></div><ul className="preview-list">{preview.map((id) => { const dish = byId(id); return dish && <li className="preview-row" key={id}><span>{dish.name}</span><span className="price">{money(dish.defaultPriceCents)}</span></li>; })}</ul></section>
    <IngredientCut index={3}/>
    <section className="order-callout container-wide" aria-labelledby="order-title"><SectionLabel number="04">Order Online</SectionLabel><h2 id="order-title">Thai to <em className="italic">take home.</em></h2><p className="lede">Choose your dishes, then pick a time to collect them in Norcross.</p><Link className="button button-primary" href="/order">Start a pickup order <ArrowUpRight size={17}/></Link></section>
    <IngredientCut index={4}/>
    <section className="visit-home container-wide" aria-labelledby="visit-title"><div><SectionLabel number="05">Visit</SectionLabel><h2 id="visit-title">See you in <em className="italic">Norcross.</em></h2><address>{restaurant.street}<br/>{restaurant.city}</address><TextLink href="/visit">Hours &amp; directions</TextLink></div><div><OpenStatus/><Hours/></div></section>
  </KnifeStory>;
}
