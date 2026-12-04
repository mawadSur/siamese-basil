# Content to confirm before launch

Everything on the site today comes from two sources: the restaurant's own
pages at <https://sb.thepos.online/> (scraped into `data/`) and the facts
supplied in the brief. Nothing else was invented — no reviews, awards,
press, testimonials, chef biography, origin story, ingredient sourcing, or
dish descriptions.

Where a fact was missing, the page says less rather than guessing. That is
why there is no "PLACEHOLDER COPY — pending owner approval" marker in the
codebase: no expanded narrative was written. The items below are the gaps
that choice leaves, each one a decision for the owners.

## 1. Menu descriptions — 54 of 54 items have none

`data/menu.json` carries real names, categories, prices, option groups and
spice levels for all 54 items, because the source site publishes those.
It publishes **no dish descriptions**, so the `description` field is empty
on every item and the menu cards render the name and price alone.

- **Needed:** one or two sentences per dish, from the kitchen.
- **Where it lands:** `data/menu.json` → `items[].description`. The menu
  cards, the search index and the item dialog already read the field and
  render it the moment it is filled; no code change is required.
- **Priority:** highest. It is the largest single quality gap on the site.

## 2. Dietary and allergen information

- Only **1 of 54** items carries a `vegetarian: true` flag — Veggie
  Delight, the sole item in the source site's Vegetarian category. The
  menu's "Listed vegetarian only" filter is therefore worded as *listed*:
  it filters what the restaurant has published, not what is actually
  vegetarian.
- This understates the kitchen badly. **20 items offer a tofu protein
  option** (Emerald Curry, Pad See Ew, Drunken Noodles and others), and
  some of those are presumably vegetarian as ordered. I did not flag any of
  them, because fish sauce and shrimp paste are routine in Thai curry
  pastes and that is a judgement only the kitchen can make.
- **42 of 54** items offer a spice-level choice; the remaining 12 do not.
- There is **no allergen data at all** (peanut, shellfish, fish sauce,
  gluten). A restaurant site that takes orders should carry it. The order
  form accepts a free-text note, which is not a substitute.
- **Needed:** confirmed vegetarian/vegan flags and an allergen policy.

## 3. Sales tax — the 6% figure is a placeholder

`lib/catalog.ts` sets `estimatedTaxBps = 600` (6.00%) and the order summary
labels the line "Estimated tax". This is a demo number, not Gwinnett
County's confirmed combined rate for prepared food.

- **Needed:** the actual rate the POS charges, or removal of the estimate
  so tax is shown only at the real checkout.
- **Must be resolved before any real payment is enabled.**

## 4. Photography — every image is a labeled illustration

There are no photographs on the site. The five images in
`public/images/placeholders/` are original illustrations I rendered
locally, each carrying a visible "Placeholder illustration" credit. None of
them depicts the real restaurant, the real kitchen, the real dishes, or any
real person, and none is presented as doing so.

`IMAGE_MANIFEST.md` lists all five, with the dimensions and composition
each replacement photo should match, plus nine further shots that need an
owner photo session — including the chef portrait, the dining room, and the
exterior with the real sign.

- **Needed:** a photo shoot. Remove the placeholder credit only once a real,
  approved photo is in place.

## 5. Story page — two entries, both sourced

`/story` carries a two-entry timeline: the 1996 founding by Chatchai and
Jirawan, and a present-day entry that is explicitly attributed ("The
restaurant's About page describes its focus on authentic Thai food and
hospitality") rather than asserted in the restaurant's own voice.

Nothing is known beyond that. The following would each need the owners to
tell it, and none of it may be written without them:

- What the family cooked first, and what the restaurant was like in 1996.
- Who runs the kitchen today, and the second generation's role.
- Where recipes or ingredients come from.
- Any milestone between 1996 and now.

## 6. Ordering — no orders reach the restaurant

The ordering flow is complete and validated end to end, but it is a
demonstration:

- With `STRIPE_SECRET_KEY` empty, a submitted order is validated, assigned
  an `SB-…` reference and logged. The confirmation page says so plainly:
  *"This request was not sent to the restaurant, and no payment was taken.
  To place a real order, call (770) 242-4015."*
- With an `sk_test_` key set, it routes to Stripe Checkout in test mode.
  Live keys are rejected by the server.
- No email or message is ever sent, to anyone.

**Needed before launch:** a decision on how orders actually reach the
kitchen — POS integration, email, or a printer — implemented behind the
`OrderAdapter` seam in `lib/server/`, plus real payment credentials, a
confirmed tax rate, and a refund/cancellation policy. Until then the
disclosure must stay.

## 7. Smaller items

- **Pickup lead time** is set to 30 minutes (`pickupLeadMinutes` in
  `lib/restaurant.ts`). Confirm what the kitchen actually needs.
- **Holiday hours** are not modelled. The "Open now" indicator follows the
  weekly schedule only and will be wrong on a holiday closure.
- **Delivery** is not mentioned anywhere, because the brief did not say
  whether it is offered. If it is, the site currently under-sells it.
- **Social links** — none are in the footer, as none were supplied.
- **`siamesebasil.com`** is listed in the brief alongside the POS site.
  Confirm which domain this build is meant to replace, and set
  `NEXT_PUBLIC_SITE_URL` accordingly — it feeds the canonical URLs, the
  sitemap, the Open Graph tags and the JSON-LD.
