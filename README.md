# Forno Adyar: wood-fired pizzeria site (Day 11)

A page for a fictional pizzeria in Adyar, Chennai, built with Vite + React, React Three Fiber, **Rapier physics**, Motion, GSAP + Lenis. The page is prerendered at build time, so search engines and AI crawlers read the full text without running JavaScript.

## Run it

```bash
npm install
npm run dev        # story: http://localhost:5173  ·  pizza site: http://localhost:5173/order/
npm run build      # dist/ = prerendered index.html + robots.txt + sitemap.xml + llms.txt
npm run preview
```

Set your real domain before a production build:

```bash
VITE_SITE_URL=https://your-domain.com npm run build
```

## What's on the page

- **Build your pizza on the peel**: a top-down, orthographic view of a wooden peel with the pizza on it.
  - **Tap** a topping in the tray to scatter a handful. The pieces drop and settle with physics.
  - **Drag** a topping onto the pizza to drop a pinch exactly where you let go. This works with a finger too.
  - **Tap a piece** on the pizza to pick it off.
  - Choose 8″, 10″ or 12″; the pizza grows or shrinks and the toppings ride along.
  - A live ticket shows the bill. Piling on more than a normal amount of a topping counts as "extra".
  - **Bake it**: the cheese melts together and browns, the crust darkens, toppings char a little, and steam rises (shader). Then **Order this pizza**.
- **House pizzas** menu card, with veg and non-veg marks and dotted price leaders. **Put it on the peel** loads that pizza's toppings into the builder at its menu price. Change anything and it is priced as build-your-own.
- **Find us**: address, a map link, a call button, and a weekly hours table. Today's row is highlighted and an open/closed label uses Chennai time.
- FAQ, footer, and **dark/light theme** (light = basil paper and tomato, dark = oven night and ember).
- If WebGL fails, a flat pizza shows instead and the rest of the page still works.

## Techniques new on this day

| Technique | Where |
| --- | --- |
| Orthographic top-down camera fitted to the viewport; screen-to-table raycast for drops from HTML | `TopDown` in `src/three/Scene.jsx` |
| Drag from an HTML tray into 3D (pointer capture, ghost chip, drop test against the pizza) | `src/components/Tray.jsx` |
| Physics toppings with per-shape colliders and CCD; a pizza "bowl" of rim colliders that resizes | `Scene.jsx` |
| Cheese shader: fbm blobs on sauce that melt together and brown as it bakes | `cheeseMaterial` in `Scene.jsx` |
| Steam: domain-warped noise on stacked instanced layers rising toward the camera | `Steam` in `Scene.jsx` |

## Scroll story: the home page (`/`)

The site opens on the scroll story (`index.html`). The pizza builder, menu, hours and FAQ are at `/order/` (`order/index.html`, prerendered there). `vercel.json` redirects the old `/story.html` address to `/`.

An evening at Forno Adyar told in ten scroll steps, in one continuous three.js scene (no image or model files: every texture is drawn on a canvas at load).

1. Arrival: the customer walks up and pushes the door open
2. Finding a table
3. Taking a seat (and drawing the chair in)
4. Reading the menu
5. Placing the order with the server on her tablet
6. Token 27 appears on the order board
7. The chef presses and stretches the dough
8. Sauce, fior di latte, basil, onto the peel
9. Into the wood-fired oven, turned once, retrieved
10. Sliced on the pass, bell rung: token 27 moves to *Ready to serve*

**Realistic people:** drop Mixamo characters into `public/characters/` (see the README there) and they replace the mannequins: the story retargets its poses onto the Mixamo skeleton in `src/story/avatars.js`, with an optional mocap walk cycle.

Every frame is a pure function of the scroll position, so scrolling up plays the story backwards. Add `?u=4.5` to the home page URL to jump to a moment (u runs from 0 to 10).

| Part | File |
| --- | --- |
| Scene steps and captions | `src/story/scenes.js` |
| Timeline, camera rail, scroll smoothing | `src/story/main.js` |
| Jointed people and the pose/walk system | `src/story/human.js` |
| Mixamo loading and retargeting | `src/story/avatars.js` |
| Street, dining room, counter, oven, kitchen | `src/story/world.js` |
| Pizza stages (ball → stretched → sauced → baked → sliced) | `src/story/pizza.js` |
| Order board and tablet screens | `src/story/screens.js` |
| Procedural textures | `src/story/textures.js` |

## SEO / AEO / GEO

| Item | Where |
| --- | --- |
| Prerendered HTML (menu, prices, address, hours, FAQ) | `scripts/prerender.mjs` |
| Title, description, canonical, Open Graph, Twitter, OG image | `scripts/prerender.mjs`, `public/og.png` |
| JSON-LD: Restaurant (address, geo, openingHoursSpecification, priceRange, servesCuisine, delivery area), Menu with MenuSections and MenuItems (offers, VegetarianDiet), WebSite, WebPage, FAQPage | `scripts/prerender.mjs` |
| `robots.txt` (AI crawlers allowed), `sitemap.xml`, `/llms.txt` | generated at build |
| Answer-first FAQ, `<address>`, hours as a table, "last updated" date | components |
| Every fact in one file | `src/lib/content.js` |

Forno Adyar is a fictional restaurant; the address, phone number and prices are demo content.
