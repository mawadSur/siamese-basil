# Image manifest

## Menu photography

**53 of 54 catalog entries have a matched photograph**, served locally from 51 WebP files in `public/images/menu/`. The menu and the three featured dishes on the homepage use the same `DishPhoto` component and Next.js image optimization. `data/menu-photos.json` records each catalog ID, exact source URL, local path, and intrinsic dimensions.

The source URLs are the product-specific images on the [restaurant’s official menu](https://sb.thepos.online/shop), as recorded in `data/scrape/shop--*.html`. Images were matched by product ID and visually checked, then encoded as WebP with Sharp (quality 82, no upscaling). Two size pairs use byte-identical originals and share local files: **Tom Yum Soup (Cup/Pot)** (213/214) and **Coconut Soup (Cup/Pot)** (211/212). The manifest retains each entry’s own source URL. The photos are not presented as portion-size guarantees.

**Only placeholder: Lipton Sweet Tea** (200). The [official product listing](https://sb.thepos.online/shop/lipton-sweet-tea-200) and detail image show a jar marked “diet” and “lemon”; that does not verify the item as listed. The card instead shows a decorative plate and the visible caption **Photo placeholder · No verified photo**.

## Story photography

`public/images/story/chatchai.webp` (512 × 640) is cropped from the [official homepage’s “Our Chef” image](https://sb.thepos.online/web/image/383-6bfef069/Screenshot_114.png), a 1903 × 674 PNG that labels the subject “Chatchai” and “Master Chef.” The crop removes the embedded copy and preserves the portrait at its original resolution. The Story page credits Siamese Basil and identifies Chatchai as a co-founder, as documented on the [official About page](https://sb.thepos.online/about-us). The image does not verify a current kitchen role.

## Active original illustrations

These are not photographs of the restaurant, its food, or its staff. The hero and prep illustrations show the visible credit **Placeholder illustration**.

| File under `public/images/placeholders/` | Dimensions | Composition and direction for replacement photography |
| --- | ---: | --- |
| `hero.webp` | 1440 × 1080 | Overhead charcoal slate with cut lime at lower left, red chilies along the right and lower edges, and Thai basil at lower right. Light from the upper left. Keep the middle and upper center quiet for the separate knife SVG. |
| `story.webp` | 1120 × 840 | Overhead prep still life with lemongrass, shallots, lime, herbs, and a mortar. Use a comparable prep view from the real kitchen. |

**Hero crop:** Preserve 4:3 so the edge ingredients and overlay remain aligned. At the native crop, the quiet overlay area is roughly **30–72% across, 25–62% down**, measured from the top-left. Keep the knife and copy separate from the photo.

The older `pad-thai.webp`, `green-curry.webp`, `mango-rice.webp`, and `chef-portrait.svg` illustrations remain in the placeholder directory but are no longer rendered. They are not a source of facts about the menu or staff.

## Owner photography still needed

These are proposed filenames for a future photo shoot, not files in this delivery. Don’t reference them from the app until they exist.

| Proposed filename | Ratio | Shot direction |
| --- | :---: | --- |
| `chef-portrait.webp` | 4:5 | Owner-approved environmental portrait in the real kitchen; warm side light and room around the head and shoulders. |
| `kitchen-action.webp` | 4:3 | Actual prep in progress, from an oblique overhead angle. Focus on hands and ingredients, with consent from anyone identifiable. |
| `visit-interior.webp` | 4:3 | The real dining room from a corner, with tables and warm lighting. |
| `visit-exterior.webp` | 3:2 | The entrance with the real sign and suite visible to help arriving diners. |
| `ingredient-lime.webp`, `ingredient-mango.webp`, `ingredient-chili.webp`, `ingredient-lemongrass.webp`, `ingredient-coconut.webp` | 4:3 each | Individual overhead close-ups, with space on both sides of the intended cut. If animating separate halves, photograph them from the same locked camera position. |
