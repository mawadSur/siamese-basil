# Siamese Basil

A website for Siamese Basil, a family-owned Thai restaurant at 6034 S
Norcross Tucker Rd, Ste G, Norcross, GA 30093 — (770) 242-4015.

Next.js (App Router) · TypeScript · Tailwind v4 · GSAP ScrollTrigger.

The homepage is a stack of six chapters. ScrollTrigger scrubs a hand-drawn
SVG knife across each pinned chapter; two clipped halves part to reveal
what's underneath, with a small ingredient cut as an accent. The visual
duplicate is inert and hidden from assistive technology. With reduced
motion, no JavaScript, or too little viewport space, the same chapters
read in normal document order with static dividers.

## Before you read further

**No order placed on this site reaches the restaurant, and no payment is
ever taken.** The ordering flow is complete and validated end to end, but
it is a demonstration; the confirmation page says so and gives the phone
number. Live Stripe keys are rejected by the server. See
[CONTENT_TODO.md](CONTENT_TODO.md) §6 for what real ordering would need.

The menu shows verified photos from the restaurant’s official menu for 53
of 54 entries. The Story page uses Chatchai’s portrait from the official
homepage. Lipton Sweet Tea and the homepage hero and prep illustrations
remain labeled placeholders. See [IMAGE_MANIFEST.md](IMAGE_MANIFEST.md)
for sources and remaining shots.

## Running it

```bash
npm install
npm run dev          # http://localhost:3000
```

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server (Turbopack) |
| `npm run build` | Production build |
| `npm start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm test` | Node test runner — order validation, integer-cent totals, pickup slots, Stripe test-mode guards |
| `npm run scrape` | Re-fetch the source site into `data/scrape/` |

### On WSL, verify against `next start`, not `next dev`

This project lives on `/mnt/c`, where the Windows filesystem does not
deliver reliable inotify events. Turbopack therefore misses file changes
and the dev server silently serves stale output — which will waste an hour
of your life if you don't know it. For anything you intend to believe:

```bash
npm run build && npx next start --hostname 127.0.0.1 -p 3000
```

If a page looks wrong after an edit, check for a stale server still bound
to port 3000 (`pgrep -af next-server`) before you debug the code. Moving
the project onto the Linux filesystem (`~/`) makes `npm run dev` behave
normally.

## Environment variables

Copy `.env.example` to `.env.local`. Both variables are optional for local
development.

| Variable | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | **Test keys only.** Leave empty to use the logged order-request fallback. The server rejects any key that is not `sk_test_`, and rejects a session that comes back with `livemode !== false`. |
| `NEXT_PUBLIC_SITE_URL` | Canonical origin. Feeds canonical URLs, the sitemap, Open Graph tags and the JSON-LD. HTTP is allowed only on localhost. |

With no Stripe key set, submitting an order validates it against the real
catalog, prices it server-side, assigns an `SB-…` reference and logs a
structured record. Order notes are never logged or persisted.

## Updating the menu

`data/menu.json` is the single source of truth for every dish, price,
option group and spice level on the site. It is typed and validated —
prices are integer cents, never floats, and the server re-prices every
order from this file rather than trusting the browser.

1. `npm run scrape` re-fetches <https://sb.thepos.online/> into
   `data/scrape/` (raw) and normalizes it into `data/menu.json` (typed).
2. Or edit `data/menu.json` directly. `npm test` will catch a malformed
   entry; `npm run build` will catch a type error.

Dish `description` fields are empty for all 54 items because the source
site publishes none. The UI already renders the field — filling it in is
the single biggest content win available. See
[CONTENT_TODO.md](CONTENT_TODO.md) §1.

Hours, address, phone and the pickup lead time live in
`lib/restaurant.ts`. Pickup slots are generated from the real opening
hours in `America/New_York`, so the picker cannot offer a closed time.

## Swapping in real photographs

For a menu item, place a correctly matched WebP in `public/images/menu/`
then add or update its catalog ID in `data/menu-photos.json` with the
source URL, local path, and intrinsic dimensions. The menu and homepage
use the same mapping; leaving an ID out renders a labeled placeholder.

For the homepage hero and prep images, follow the crop and dimensions in
[IMAGE_MANIFEST.md](IMAGE_MANIFEST.md), then update the imports and alt text
in `components/food-image.tsx`. The chef portrait is set separately in
`app/story/page.tsx`. Remove a placeholder credit only when an approved
photo is in place.

## Quality gates

```bash
npm run lint && npm test && npm run build
node scripts/verify.mjs   # needs a server on :3000
node scripts/a11y.mjs     # needs a server on :3000
```

`scripts/verify.mjs` and `scripts/a11y.mjs` are local QA drivers (they use
Playwright and axe-core installed under gitignored `.local/browser/`).
Run them against `next start`. The browser pass checks the knife effect,
no-JavaScript and reduced-motion fallbacks, menu filtering and photo
coverage, and the test-only pickup flow. It also re-renders `public/og.png`
from `scripts/og-card.html`. The axe-core pass covers the pages at both
widths, the cart drawer, and the item dialog. If Chromium is already
running with local remote debugging, set `QA_CHROME_CDP` to its local
endpoint to reuse it instead of launching a new browser.

The mobile Lighthouse gate for `/` is at least 90 for performance and
100 each for accessibility, best practices, and SEO.

## Deploying

**This project has not been deployed, and nothing has been pushed to any
remote.** It is Vercel-ready: set `NEXT_PUBLIC_SITE_URL` to the real
origin, and leave `STRIPE_SECRET_KEY` unset unless you intend a test-mode
demonstration. Resolve [CONTENT_TODO.md](CONTENT_TODO.md) — particularly
the placeholder tax rate, the missing dish descriptions and the real
ordering path — before this is shown to customers.

## Layout

```
app/              routes, API, global CSS, sitemap and robots
components/       knife story, cart, checkout, menu browser, shell
lib/              catalog, restaurant facts, SEO; lib/server/ is server-only
data/             menu.json, menu-photos.json, about.json, and the raw scrape
scripts/          scrape, QA drivers, Open Graph card source
tests/            order validation, totals, pickup slots, Stripe guards
```
