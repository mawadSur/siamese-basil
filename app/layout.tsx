import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import localFont from 'next/font/local';
import './globals.css';
import './commerce.css';
import { CartProvider } from '@/components/cart';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site';
import { restaurantSchema, siteUrl } from '@/lib/seo';

const dmSans = localFont({
  src: '../node_modules/@fontsource-variable/dm-sans/files/dm-sans-latin-wght-normal.woff2',
  variable: '--font-dm', weight: '100 1000',
});
const fraunces = localFont({
  src: [
    { path: '../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-normal.woff2', weight: '100 900', style: 'normal' },
    { path: '../node_modules/@fontsource-variable/fraunces/files/fraunces-latin-wght-italic.woff2', weight: '100 900', style: 'italic' },
  ],
  variable: '--font-fraunces', adjustFontFallback: 'Times New Roman',
});

const description = 'Siamese Basil is a family-owned Thai restaurant in Norcross, Georgia, serving authentic Thai food since the fall of 1996. Browse the menu and order pickup.';

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'Siamese Basil — Authentic Thai in Norcross, GA', template: '%s · Siamese Basil' },
  description,
  applicationName: 'Siamese Basil',
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website', siteName: 'Siamese Basil', locale: 'en_US', url: siteUrl,
    title: 'Siamese Basil — Authentic Thai in Norcross, GA', description,
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'Siamese Basil — family-owned Thai kitchen in Norcross, Georgia, est. 1996.' }],
  },
  twitter: { card: 'summary_large_image', title: 'Siamese Basil — Authentic Thai in Norcross, GA', description, images: ['/og.png'] },
  icons: { icon: '/icon.svg' },
  category: 'restaurant',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en" className={`${dmSans.variable} ${fraunces.variable}`}><body>
    <CartProvider>
      <a className="skip-main" href="#main-content">Skip to content</a>
      <SiteHeader/>
      <main id="main-content" tabIndex={-1}>{children}</main>
      <SiteFooter/>
    </CartProvider>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(restaurantSchema()) }}/>
  </body></html>;
}
