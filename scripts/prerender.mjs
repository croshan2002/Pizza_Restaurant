// Build-time prerender: turns the client-rendered Vite app into real HTML that search engines
// and AI crawlers (which don't run JavaScript) can read, and writes robots.txt, sitemap.xml and llms.txt.
// Runs after `vite build` and `vite build --ssr`. All facts come from src/lib/content.js.
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const dist = path.join(root, 'dist')
const { render } = await import(pathToFileURL(path.join(root, 'dist-ssr/entry-server.js')).href)
const { SITE_URL, PLACE, HOURS, SIZES, TOPPINGS, MENU, FAQ, LAST_UPDATED } = await import(
  pathToFileURL(path.join(root, 'src/lib/content.js')).href
)

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
const title = `${PLACE.name}: wood-fired pizza in Adyar, Chennai | Menu, hours, delivery`
const description = `Wood-fired Neapolitan-style pizza in Adyar, Chennai. House pizzas ₹349–₹549 or build your own from ₹299. Open Tuesday to Sunday, delivery within ${PLACE.deliveryKm} km. Call ${PLACE.phoneDisplay}.`
// the pizza site lives at /order/; the scroll story is the home page
const PAGE = `${SITE_URL}/order/`
const ogImage = `${SITE_URL}/og.png`
const biz = { '@id': `${SITE_URL}/#restaurant` }
const offer = (price) => ({ '@type': 'Offer', price, priceCurrency: 'INR' })
const veg = (v) => (v ? 'https://schema.org/VegetarianDiet' : undefined)

const jsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Restaurant',
      '@id': `${SITE_URL}/#restaurant`,
      name: PLACE.name,
      legalName: PLACE.legalName,
      description: PLACE.summary,
      url: SITE_URL,
      image: [ogImage],
      logo: `${SITE_URL}/icon.svg`,
      telephone: PLACE.phone,
      email: PLACE.email,
      priceRange: PLACE.priceRange,
      servesCuisine: PLACE.cuisine,
      acceptsReservations: 'True',
      hasMenu: { '@id': `${PAGE}#menu` },
      address: {
        '@type': 'PostalAddress',
        streetAddress: PLACE.street,
        addressLocality: PLACE.city,
        addressRegion: PLACE.region,
        postalCode: PLACE.postcode,
        addressCountry: PLACE.country,
      },
      geo: { '@type': 'GeoCoordinates', latitude: PLACE.geo.lat, longitude: PLACE.geo.lng },
      openingHoursSpecification: HOURS.filter((h) => h.open).map((h) => ({
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: `https://schema.org/${h.day}`,
        opens: h.open,
        closes: h.close,
      })),
      areaServed: { '@type': 'GeoCircle', geoMidpoint: { '@type': 'GeoCoordinates', latitude: PLACE.geo.lat, longitude: PLACE.geo.lng }, geoRadius: PLACE.deliveryKm * 1000 },
    },
    { '@type': 'WebSite', '@id': `${SITE_URL}/#website`, url: SITE_URL, name: PLACE.name, publisher: biz, inLanguage: 'en-IN' },
    {
      '@type': 'WebPage',
      '@id': `${PAGE}#webpage`,
      url: PAGE,
      name: title,
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: biz,
      dateModified: LAST_UPDATED,
      inLanguage: 'en-IN',
    },
    {
      '@type': 'Menu',
      '@id': `${PAGE}#menu`,
      name: `${PLACE.name} menu`,
      inLanguage: 'en-IN',
      hasMenuSection: [
        {
          '@type': 'MenuSection',
          name: 'House pizzas (12 inch)',
          hasMenuItem: MENU.map((m) => ({ '@type': 'MenuItem', name: m.name, description: m.text, offers: offer(m.price), suitableForDiet: veg(m.veg) })),
        },
        {
          '@type': 'MenuSection',
          name: 'Build your own: bases',
          hasMenuItem: SIZES.map((s) => ({ '@type': 'MenuItem', name: `${s.inches}-inch cheese pizza base (${s.name})`, offers: offer(s.price), suitableForDiet: veg(true) })),
        },
        {
          '@type': 'MenuSection',
          name: 'Build your own: toppings',
          hasMenuItem: TOPPINGS.map((t) => ({ '@type': 'MenuItem', name: t.name, offers: offer(t.price), suitableForDiet: veg(t.veg) })),
        },
      ],
    },
    {
      '@type': 'FAQPage',
      '@id': `${PAGE}#faq`,
      mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ],
}

const head = `
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${PAGE}" />
    <meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
    <meta property="og:type" content="website" />
    <meta property="og:site_name" content="${esc(PLACE.name)}" />
    <meta property="og:url" content="${PAGE}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${ogImage}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="A wood-fired pizza on a peel at Forno Adyar" />
    <meta property="og:locale" content="en_IN" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${ogImage}" />
    <link rel="alternate" type="text/plain" href="${SITE_URL}/llms.txt" title="Summary for AI assistants" />
    <script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, '\\u003c')}</script>`

const template = fs.readFileSync(path.join(dist, 'order/index.html'), 'utf8')
if (!template.includes('<!--app-->') || !template.includes('<!--head-->')) throw new Error('index.html is missing the <!--app--> or <!--head--> marker')
const html = template.replace('<!--head-->', head).replace('<!--app-->', render())
fs.writeFileSync(path.join(dist, 'order/index.html'), html)

const bots = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'Bingbot', 'CCBot']
fs.writeFileSync(
  path.join(dist, 'robots.txt'),
  `User-agent: *\nAllow: /\n\n${bots.map((b) => `User-agent: ${b}\nAllow: /`).join('\n\n')}\n\nSitemap: ${SITE_URL}/sitemap.xml\n`
)

fs.writeFileSync(
  path.join(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${SITE_URL}/</loc><lastmod>${LAST_UPDATED}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>${PAGE}</loc><lastmod>${LAST_UPDATED}</lastmod><changefreq>monthly</changefreq><priority>0.9</priority></url>
  <url><loc>${SITE_URL}/llms.txt</loc><lastmod>${LAST_UPDATED}</lastmod><priority>0.3</priority></url>
</urlset>
`
)

const fmt = (t) => {
  const [h, m] = t.split(':').map(Number)
  return `${h % 12 || 12}${m ? ':' + String(m).padStart(2, '0') : ''} ${h >= 12 ? 'pm' : 'am'}`
}
fs.writeFileSync(
  path.join(dist, 'llms.txt'),
  `# ${PLACE.name}

> ${PLACE.summary}

Address: ${PLACE.street}, ${PLACE.city} ${PLACE.postcode}, ${PLACE.region}, India
Phone: ${PLACE.phoneDisplay}
Delivery: within ${PLACE.deliveryKm} km, free above ₹600
Seats: ${PLACE.seats}
Last updated: ${LAST_UPDATED}

## Opening hours

${HOURS.map((h) => `- ${h.day}: ${h.open ? `${fmt(h.open)} to ${fmt(h.close)}` : 'closed'}`).join('\n')}

## House pizzas (12 inch)

${MENU.map((m) => `- ${m.name} (${m.veg ? 'veg' : 'non-veg'}), ₹${m.price}: ${m.text}`).join('\n')}

## Build your own

Bases: ${SIZES.map((s) => `${s.inches} inch ₹${s.price}`).join(', ')}.
Toppings: ${TOPPINGS.map((t) => `${t.name} ₹${t.price}${t.veg ? '' : ' (non-veg)'}`).join(', ')}.

## Frequently asked questions

${FAQ.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Links

- [Scroll story: an evening at the restaurant](${SITE_URL}/)
- [Pizza builder and order page](${PAGE})
- [Menu](${PAGE}#menu)
- [Address and hours](${PAGE}#visit)
- [FAQ](${PAGE}#faq)
`
)

fs.rmSync(path.join(root, 'dist-ssr'), { recursive: true, force: true })
console.log(`Prerendered dist/order/index.html (${(html.length / 1024).toFixed(1)} kB), robots.txt, sitemap.xml, llms.txt for ${SITE_URL}`)
