# Content to confirm before launch

The restaurant’s own pages at <https://sb.thepos.online/> (scraped into `data/`) and the owner brief are the primary sources. The Story page also credits independent reporting where used. Where facts are missing or conflict, the site does not guess.

## 1. Menu descriptions — 54 of 54 items have none

`data/menu.json` carries real names, categories, prices, option groups and
spice levels for all 54 items, because the source site publishes those.
It publishes **no dish descriptions**, so the `description` field is empty
on every item and the menu cards render the name and price alone.

- **Needed:** one or two sentences per dish, from the kitchen.
- **Where it lands:** `data/menu.json` → `[].description`. The menu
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

## 4. Photography — one menu item and the chef portrait lack a verified photo

- **Menu:** 53 of 54 entries use locally optimized photos from the restaurant’s official menu. **Lipton Sweet Tea** is the only menu placeholder: the source image is labeled “diet” and “lemon.” Supply a photo of the item actually served.
- **Chef:** The Story page uses a labeled chef’s-hat illustration, not a portrait of a person. No eligible chef photograph was verified on the official site or its [declared Facebook profile](https://www.facebook.com/profile.php?id=100068359423733) (the profile’s posts were not publicly retrievable during research). No third-party family photo was used.
- **Homepage:** The hero and prep still life remain labeled illustrations. See `IMAGE_MANIFEST.md` for provenance and the remaining shot list. Remove placeholder credits only after approved replacements are in place.

## 5. Story page — sources and owner review

- [Official About page](https://sb.thepos.online/about-us): credits Chatchai and Jirawan with founding Siamese Basil in fall 1996 and describes its focus on Thai food and hospitality.
- [Sophia Qureshi, 285 South (2022)](https://285south.substack.com/p/we-wouldnt-be-who-we-are-without-22-02-24): reports that the owners’ daughter described their mother as the restaurant’s cook, that their mother previously cooked at a Thai restaurant in Jacksonville, and that a May 6, 2021 plaza fire was followed by a late October takeout reopening. The [family’s fundraiser](https://www.gofundme.com/f/help-siamese-basil-recover-from-fire) corroborates the fire date. Neither source supplied an eligible official chef portrait.
- The article mentions an earlier sale discussion and gives differing tenure estimates. Those details are not published as an opening date or acquisition timeline; the site attributes fall 1996 to the official About page.
- **Please review the expanded timeline** (marked `PLACEHOLDER COPY — pending owner approval` in code and in development). Confirm the founders’ surnames, exact opening/acquisition timeline, the current chef’s name and role, current ownership and kitchen roles, and any training, Thai hometown/region or other milestones the family wants to share. Supply an officially published or owner-approved chef portrait.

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
