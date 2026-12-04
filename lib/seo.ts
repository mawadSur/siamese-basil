import { hours, restaurant } from './restaurant';

/** Canonical origin for metadata. Set NEXT_PUBLIC_SITE_URL locally; falls back to the restaurant's own domain. */
export const siteUrl = (() => {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  try { if (raw) return new URL(raw).origin; } catch { /* fall through to the default below */ }
  return 'https://siamesebasil.com';
})();

const minutes = (value: number) => `${String(Math.floor(value / 60)).padStart(2, '0')}:${String(value % 60).padStart(2, '0')}`;

/** schema.org Restaurant built only from facts published by the restaurant. */
export function restaurantSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Restaurant',
    '@id': `${siteUrl}/#restaurant`,
    name: restaurant.name,
    description: 'Family-owned Thai restaurant in Norcross, Georgia, serving authentic Thai food since the fall of 1996.',
    url: siteUrl,
    telephone: '+1-770-242-4015',
    email: restaurant.email,
    servesCuisine: 'Thai',
    foundingDate: '1996',
    image: `${siteUrl}/og.png`,
    hasMenu: `${siteUrl}/menu`,
    address: {
      '@type': 'PostalAddress',
      streetAddress: '6034 S Norcross Tucker Rd, Ste G',
      addressLocality: 'Norcross',
      addressRegion: 'GA',
      postalCode: '30093',
      addressCountry: 'US',
    },
    openingHoursSpecification: hours.flatMap(({ days, windows }) => windows.map(([start, end]) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: days.map((day) => `https://schema.org/${day}`),
      opens: minutes(start),
      closes: minutes(end),
    }))),
    sameAs: [restaurant.source],
  };
}
