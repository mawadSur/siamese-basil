import type { Metadata } from 'next';
import { FoodImage } from '@/components/food-image';
import { PageHead, SectionLabel, TextLink } from '@/components/site';

export const metadata: Metadata = { title: 'Our Story', description: 'Chatchai and Jirawan founded Siamese Basil in the fall of 1996. Meet the family-owned Thai restaurant in Norcross, Georgia.' };
export default function Story() {
  return <><PageHead label="Our story / Since 1996" title="A family kitchen." detail="Siamese Basil is a family-owned Thai restaurant in Norcross, Georgia."/><section className="story-page container-wide" aria-labelledby="timeline-title"><div><SectionLabel>From the beginning</SectionLabel><h2 id="timeline-title">Then &amp; now.</h2><ol className="timeline"><li><p className="eyebrow">Fall 1996</p><h3>The beginning</h3><p>Chatchai and Jirawan founded Siamese Basil in the fall of 1996.</p></li><li><p className="eyebrow">Today</p><h3>Authentic Thai food</h3><p>The restaurant’s About page describes its focus on authentic Thai food and hospitality.</p></li></ol><TextLink href="/visit">Plan your visit</TextLink></div><FoodImage name="story"/></section></>;
}
