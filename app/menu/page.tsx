import type { Metadata } from 'next';
import { MenuBrowser } from '@/components/menu-browser';
import { PageHead } from '@/components/site';

export const metadata: Metadata = { title: 'Thai Menu', description: 'Browse the Siamese Basil Thai menu: appetizers, noodles, curries, desserts and more in Norcross, Georgia.' };
export default function MenuPage() {
  return <><PageHead label="Menu / Siamese Basil" title="The menu." detail="Browse the dishes, choose your options, and build a pickup order."/><MenuBrowser/></>;
}
