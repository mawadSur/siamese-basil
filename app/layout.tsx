import type { ReactNode } from 'react';
import '@fontsource-variable/dm-sans';
import '@fontsource-variable/fraunces';
import '@fontsource-variable/fraunces/wght-italic.css';
import './globals.css';
import './commerce.css';
import { CartProvider } from '@/components/cart';
import { SiteHeader } from '@/components/site-header';
import { SiteFooter } from '@/components/site';

export default function RootLayout({ children }: { children: ReactNode }) {
  return <html lang="en"><body><CartProvider><a className="skip-main" href="#main-content">Skip to content</a><SiteHeader/><main id="main-content" tabIndex={-1}>{children}</main><SiteFooter/></CartProvider></body></html>;
}
