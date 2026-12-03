import type { Metadata } from 'next';
import { ArrowUpRight, Mail, MapPin, Phone } from 'lucide-react';
import { PageHead, SectionLabel } from '@/components/site';
import { Hours, OpenStatus } from '@/components/visit-details';
import { restaurant } from '@/lib/restaurant';

export const metadata: Metadata = { title: 'Visit & Contact', description: 'Find Siamese Basil in Norcross, Georgia. Get directions, opening hours and contact information.' };
export default function Visit() {
  return <><PageHead label="Visit / Norcross, Georgia" title="Come find us." detail="Hours, directions and contact information for Siamese Basil."/><section className="visit-page container-wide" aria-labelledby="visit-heading"><div><SectionLabel>Find us</SectionLabel><h2 id="visit-heading">Siamese Basil</h2><address>{restaurant.street}<br/>{restaurant.city}</address><div className="visit-details"><a href={restaurant.tel}><Phone size={17}/>&nbsp; {restaurant.phone}</a><a href={`mailto:${restaurant.email}`}><Mail size={17}/>&nbsp; {restaurant.email}</a></div><a className="button button-primary" href={restaurant.directions}>Get directions <ArrowUpRight size={17}/></a></div><div><SectionLabel>Opening hours</SectionLabel><OpenStatus/><Hours/><a className="text-link" href={restaurant.map}><MapPin size={17}/> Find us on Google Maps <ArrowUpRight size={16}/></a></div></section></>;
}
