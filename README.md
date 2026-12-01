# Forno Adyar: wood-fired pizzeria site (Day 11)

A page for a fictional pizzeria in Adyar, Chennai, built with Vite + React, React Three Fiber, **Rapier physics**, Motion, GSAP + Lenis. The page is prerendered at build time, so search engines and AI crawlers read the full text without running JavaScript.

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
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
