# Build brief: Siamese Basil — an editorial, scroll-driven restaurant website with online ordering

You are building a flagship website for **Siamese Basil**, a family-owned Thai restaurant in Norcross, GA. The goal is an unforgettable, refined, dark-and-moody editorial site where **a chef's knife is the main character** of the homepage, slicing through fruit and ingredients as the visitor scrolls, plus a real **order-food** flow.

Work in the current directory (it is the project root). Plan first, then build incrementally.

## 1. Real business facts (use ONLY these; never invent facts)
- Name: Siamese Basil — family-owned, authentic Thai restaurant
- Address: 6034 S Norcross Tucker Rd, Ste G, Norcross, GA 30093
- Phone: (770) 242-4015 (tap-to-call link `tel:+17702424015`)
- Email: sbthaifood@gmail.com
- Founded: Fall 1996 by Chatchai and Jirawan (per the About page of the current site)
- Hours: Mon–Fri lunch 11:30am–3:00pm, dinner 5:00pm–9:00pm; Sat–Sun 12:30pm–9:00pm
- Current site: https://sb.thepos.online/ (also siamesebasil.com)

### Content rules
- **Scrape the current site** (https://sb.thepos.online/ and its menu/about pages; use `curl`/Node fetch + cheerio or similar) to collect the REAL menu items, descriptions, categories, prices and About copy. Save the result as `data/menu.json` (typed, with category, name, description, price, spice level and vegetarian flags only if the source states or clearly implies them) and keep the raw scrape in `data/scrape/`.
- **Do NOT invent menu items or prices.** If something is missing, leave it out or mark it `TODO`.
- **Chef / history story:** build an elegant "Our Story" section from the facts above (founded Fall 1996 by Chatchai and Jirawan; family-owned; authentic Thai). Any expanded narrative beyond those facts (childhood, journey, quotes) must be clearly marked as **PLACEHOLDER COPY — pending owner approval** in a code comment and in a visible-in-dev-only marker, and listed in `CONTENT_TODO.md`.

## 2. Stack
- Next.js (App Router) + TypeScript + Tailwind CSS
- GSAP + ScrollTrigger for the knife story (Framer Motion allowed for UI transitions); optional Lenis smooth scroll
- Deployable to Vercel (but DO NOT deploy)
- Clean folder structure, reusable components, typed data, ESLint clean

## 3. Homepage concept — "The Knife"
- A refined chef's knife (hand-built SVG, high detail: blade gradient, bolster, handle with rivets, subtle highlight sweep) is **pinned and slides down the page** as the user scrolls — it is the thread that connects the whole homepage.
- At each section boundary the knife **slices a fruit or ingredient** — lime, mango, chili, lemongrass, coconut — with a satisfying split: the two halves part and slide/rotate away, juice droplets and particles burst (canvas or SVG particles), a faint zest/scent shimmer, subtle screen-shake or sound-free "thunk" feel via easing. The split reveals the next section.
- Sections in order: **Hero (knife enters) → Our Story → Signature Dishes → Menu preview → Order → Visit**.
- Performance: target 60fps on mobile; use transforms/opacity only, `will-change` sparingly, lazy-load heavy assets, cap particle counts on small screens.
- Accessibility: honor `prefers-reduced-motion` with a clean static fallback (no pinned animation; knife as a decorative divider). Keyboard navigable; a visible "Skip animation / Jump to menu" control.
- Copy and typography: editorial serif display type paired with a clean sans; dark charcoal/ink palette with warm gold, basil green and chili red accents. Generous whitespace, large imagery.

## 4. Imagery
- Style: refined, editorial, dark moody food photography.
- Use **clearly labeled placeholder images** (generate tasteful placeholders — gradients/illustrations/AI-style placeholders as files under `public/images/placeholders/`), each with a visible "placeholder" credit in code. **Never present AI/placeholder images as the real chef or real dishes.**
- Create `IMAGE_MANIFEST.md` listing every needed shot (each signature dish, chef portrait, kitchen action, dining interior, exterior, ingredient close-ups) with filename, aspect ratio, and shot-direction notes, so real photos can be swapped in by filename.
- Use `next/image`, responsive sizes, blur placeholders, alt text.

## 5. Pages & features
1. **Home** — the knife scroll story (above).
2. **Our Story / Chef** — timeline from 1996, family, philosophy; placeholder-marked copy where expanded.
3. **Menu** — from `data/menu.json`; category navigation, filters for spice level and vegetarian (only where data supports it), search, price display; add-to-cart buttons.
4. **Order Online** — cart drawer + page: item options (e.g., spice level, protein if the menu has it), quantities, notes, **pickup time picker** constrained to the real opening hours, order summary with tax estimate, and checkout. Implement checkout with **Stripe Checkout in TEST mode behind env vars** (`STRIPE_SECRET_KEY`, `NEXT_PUBLIC_SITE_URL`, etc., documented in `.env.example`); if keys are absent, fall back to a clean "order request" integration point (API route that validates and stores/logs the order and shows a confirmation). **No live payments, no real charges.** Leave a clear adapter interface so the restaurant's POS/online ordering can be plugged in later.
5. **Visit / Contact** — embedded map (static map image or a link; no API key required), hours with "open now" state computed in America/New_York, address, tap-to-call, email, directions link.
6. **SEO & quality** — `Restaurant` schema.org JSON-LD (address, phone, hours, cuisine, menu URL), metadata, Open Graph/Twitter images, sitemap, robots, semantic HTML, WCAG AA contrast, focus states, Lighthouse 90+ (performance, accessibility, best practices, SEO).

## 6. Process & guardrails
1. Start with a **short plan** (architecture, component list, animation approach, data flow) and save it as `PLAN.md`.
2. Initialize git in this folder and commit at each milestone (scaffold → data scrape → design system → knife hero → sections → menu → ordering → SEO/a11y → polish).
3. Run it locally with `npm run dev` and verify in the browser/at least via build (`npm run build`, `npm run lint`) and fix errors.
4. Write `README.md` (how to run, env vars, how to swap images, how to update the menu) and `CONTENT_TODO.md` (every placeholder and open question for the owner).
5. **Do NOT deploy. Do NOT push to any remote. Do NOT send emails or messages. Do NOT make real charges or use live payment keys.** Do not touch any files outside this project folder.
6. Do not fabricate reviews, awards, press, or testimonials.

Definition of done: `npm run build` passes; homepage knife story works on desktop and mobile with reduced-motion fallback; menu is populated from the real scrape; ordering flow works end to end in test/fallback mode; all placeholders documented.
