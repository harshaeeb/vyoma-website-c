// Builds the static site into public/. Run: node build.mjs   (no packages needed)
// node build.mjs --check  fails if public/ doesn't match the source files.
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { FRAGRANCES, MAX_QTY, PRODUCTS, SETS, SHIPPING, SHOP_OPEN, SITE, money } from './src/catalog.mjs';
import { POLICIES, UPDATED } from './src/policies.mjs';

const ROOT = dirname(fileURLToPath(import.meta.url));
const CHECK = process.argv.includes('--check');
const OUT = CHECK ? mkdtempSync(join(tmpdir(), 'vyoma-')) : join(ROOT, 'public');
const src = (p) => readFileSync(join(ROOT, 'src', p), 'utf8').replaceAll('\r\n', '\n');
const put = (p, text) => { const f = join(OUT, p); mkdirSync(dirname(f), { recursive: true }); writeFileSync(f, text); };
const esc = (s) => String(s).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const version = (text) => createHash('sha256').update(text).digest('hex').slice(0, 10);
const urlOf = (p) => `/products/${p.slug}`;
const abs = (path) => SITE.url + path;

const css = src('styles.css');
const js = src('shop.client.js').replace('__CONFIG__', () => JSON.stringify({
  products: Object.fromEntries(PRODUCTS.map((p) => [p.sku, { title: p.title, price: p.price, url: urlOf(p), image: `/assets/photos/${p.image}-400.webp` }])),
  shipping: SHIPPING, maxQty: MAX_QTY, email: SITE.email,
}));
if (js.includes('__CONFIG__')) throw new Error('shop.client.js must mention __CONFIG__ exactly once');

const flat = money(SHIPPING.flat), freeFrom = money(SHIPPING.freeFrom);
const setPrice = (slug) => money(SETS.find((s) => s.slug === slug).price);
const each = (p) => `${money(Math.round(p.price / p.boxes))} a box`;

// ── Shared pieces ──
const img = (name, alt, w, h, sizes, eager = false) =>
  `<img src="/assets/photos/${name}.webp" srcset="/assets/photos/${name}-400.webp 400w, /assets/photos/${name}.webp ${w}w" sizes="${sizes}" alt="${esc(alt)}" width="${w}" height="${h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;

const addButton = (p, style = 'crimson', full = true) =>
  `<button type="button" class="btn btn--${style}${full ? ' btn--full' : ''}" data-add="${p.sku}"><span data-label>Add to cart</span><span class="sr-only">: ${esc(p.title)}</span></button>`;

const setCard = (p) => `<article class="card">
        ${p.badge ? `<span class="badge">${p.badge}</span>` : ''}
        <a class="card__img" href="${urlOf(p)}" tabindex="-1" aria-hidden="true">${img(p.image, p.alt, p.w, p.h, '(max-width: 1000px) 560px, 380px')}</a>
        <div class="card__in">
          <h3 class="h3 card__name"><a href="${urlOf(p)}">${p.name}</a></h3>
          <p class="card__desc">${p.short}</p>
          <div class="card__buy">
            <p class="price">${money(p.price)}</p>
            <p class="price__unit">${p.boxes} boxes, ${each(p)}</p>
            ${addButton(p)}
          </div>
        </div>
      </article>`;

const plate = (p) => `<article class="plate">
        <a class="arch" href="${urlOf(p)}" tabindex="-1" aria-hidden="true">${img(p.image, p.alt, p.w, p.h, '220px')}</a>
        <h3 class="plate__name"><a href="${urlOf(p)}">${p.name}</a></h3>
        <p class="plate__desc">${p.short}</p>
        <div class="plate__buy">
          <p class="plate__price">${money(p.price)}</p>
          ${addButton(p, 'ghost')}
        </div>
      </article>`;

const sets = (list = SETS) => `<div class="sets">\n      ${list.map(setCard).join('\n      ')}\n    </div>`;
const plates = (list = FRAGRANCES) => `<div class="plates">\n      ${list.map(plate).join('\n      ')}\n    </div>`;

const FACTS = `<section class="section section--tight">
  <div class="container facts">
    <div><h2 class="h3">${flat} US shipping</h2><p>Free on orders of ${freeFrom} or more. Most orders ship within 1–2 business days. <a class="text-link" href="/policies/shipping-policy">Shipping policy</a></p></div>
    <div><h2 class="h3">14-day returns</h2><p>Changed your mind? Return unopened boxes within 14 days of delivery. <a class="text-link" href="/policies/refund-policy">Refund policy</a></p></div>
    <div><h2 class="h3">Secure payment</h2><p>You pay on Stripe’s encrypted checkout page. We never see your full card number.</p></div>
  </div>
</section>`;

const CARE = `<section class="section section--crimson">
  <div class="container split">
    <div>
      <h2 class="h2">Burn with care</h2>
      <p class="lede" style="margin-top:1rem">Incense is fire and smoke. Treat it with the same care as a candle.</p>
    </div>
    <ul class="ticks">
      <li>Use a heat-resistant holder on a non-flammable surface, in a well-ventilated room.</li>
      <li>Light the tip, gently blow out the flame, and let the ember smolder.</li>
      <li>Stay with it while it burns. Keep it away from children, pets and anything flammable.</li>
      <li>Put it out fully before you leave the room or go to sleep.</li>
      <li>If you have asthma or another breathing condition, ventilate well or skip it.</li>
    </ul>
  </div>
</section>`;

const NAV = [['/shop', 'Shop all'], ['/shop#sets', 'Sets'], ['/shop#fragrances', 'Fragrances'], ['/about', 'About'], ['/contact', 'Contact']];
const announce = SHOP_OPEN
  ? `Free US shipping on orders of ${freeFrom} or more`
  : `Online checkout opens soon. ${flat} US shipping, free from ${freeFrom}`;

const breadcrumbs = (trail) => ({
  '@context': 'https://schema.org', '@type': 'BreadcrumbList',
  itemListElement: [['Home', '/'], ...trail].map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: abs(path) })),
});
const ORG = { '@type': 'Organization', name: SITE.name, url: abs('/'), logo: abs('/assets/apple-touch-icon.png') };

function page({ path, title, description, schema, main, index = true, image = '/assets/og.jpg' }) {
  const full = `${title} | Vyoma`;
  if (full.length > 60) throw new Error(`Title over 60 characters: ${full}`);
  if (description.length < 70 || description.length > 160) throw new Error(`Description is ${description.length} characters: ${path}`);
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(full)}</title>
<meta name="description" content="${esc(description)}">
${index ? `<link rel="canonical" href="${abs(path)}">` : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#4A0000">
<meta property="og:type" content="website">
<meta property="og:site_name" content="${SITE.name}">
<meta property="og:title" content="${esc(full)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${abs(path)}">
<meta property="og:image" content="${abs(image)}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<link rel="preload" href="/assets/fonts/lora.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/assets/fonts/jost.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/styles.css?v=${version(css)}">
<script src="/shop.js?v=${version(js)}" defer></script>
${[schema].flat().filter(Boolean).map((s) => `<script type="application/ld+json">${JSON.stringify(s).replaceAll('<', '\\u003c')}</script>`).join('\n')}
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<p class="announce">${announce}</p>
<header class="nav">
  <div class="container nav__in">
    <a class="nav__logo" href="/"><img src="/assets/logo-circle.webp" alt="" width="44" height="44">Vyoma</a>
    <nav aria-label="Main">
      <ul class="nav__links" id="menu">
        ${NAV.map(([href, label]) => `<li><a href="${href}"${href === path ? ' aria-current="page"' : ''}>${label}</a></li>`).join('\n        ')}
      </ul>
    </nav>
    <a class="nav__cart" href="/cart" data-cart-link>Cart <span class="nav__count" data-cart-count>0</span></a>
    <button type="button" class="nav__menu" data-menu aria-label="Menu" aria-controls="menu" aria-expanded="false"><span></span></button>
  </div>
</header>
<main id="main">
${main}
</main>
<footer class="footer">
  <div class="container">
    <div class="footer__grid">
      <div>
        <img class="footer__logo" src="/assets/logo-header.webp" alt="Vyoma" width="298" height="88" loading="lazy">
        <p>Ancient wisdom, modern rituals.</p>
        <p>Incense handcrafted in India, shipped across the US from Dallas–Fort Worth.</p>
      </div>
      <div>
        <p class="footer__title">Sets</p>
        <ul>${SETS.map((p) => `<li><a href="${urlOf(p)}">${p.name}</a></li>`).join('')}</ul>
      </div>
      <div>
        <p class="footer__title">Fragrances</p>
        <ul>${FRAGRANCES.map((p) => `<li><a href="${urlOf(p)}">${p.name}</a></li>`).join('')}</ul>
      </div>
      <div>
        <p class="footer__title">Help</p>
        <ul><li><a href="/about">About Vyoma</a></li><li><a href="/contact">Contact and FAQ</a></li>${POLICIES.map((p) => `<li><a href="/policies/${p.slug}">${p.name}</a></li>`).join('')}<li><a href="/wellness">Vyoma app waitlist</a></li></ul>
      </div>
    </div>
    <p class="footer__end">© 2026 ${SITE.seller}, Dallas, Texas. <a href="mailto:${SITE.email}">${SITE.email}</a></p>
  </div>
</footer>
</body>
</html>
`;
}

const pages = [];
const add = (p) => pages.push({ index: true, file: p.path === '/' ? 'index.html' : p.path.endsWith('/') ? `${p.path.slice(1)}index.html` : `${p.path.slice(1)}.html`, ...p });

// ── Home ──
add({
  path: '/', title: 'Indian Incense Sticks in Five Fragrances',
  description: `Shop Vyoma incense sticks, handcrafted in India in five signature fragrances. Sets from ${setPrice('five-pack')}, single boxes ${money(FRAGRANCES[0].price)}. Free US shipping from ${freeFrom}.`,
  schema: [{ '@context': 'https://schema.org', ...ORG, email: SITE.email }, { '@context': 'https://schema.org', '@type': 'WebSite', name: SITE.name, url: abs('/') }],
  main: `<section class="hero">
  <div class="container hero__grid">
    <div>
      <h1>Ancient wisdom, <em>modern rituals.</em></h1>
      <p class="lede">Incense in five signature fragrances, handcrafted in India. Try all five in one set, or stock up on the one you love.</p>
      <div class="btn-row"><a class="btn btn--gold" href="/shop">Shop incense</a><a class="btn btn--ghost" href="/products/five-pack">Try all five for ${setPrice('five-pack')}</a></div>
    </div>
    <div class="arch hero__arch">${img('hero', 'A slender incense stick burning in a small brass holder on crimson silk, smoke curling upward', 640, 800, '(max-width: 820px) 230px, 400px', true)}</div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="head"><h2 class="h2">Start with a set</h2><p class="lede">Every set holds all five fragrances, 13 sticks to a box.</p></div>
    ${sets()}
  </div>
</section>
<section class="section section--blush">
  <div class="container">
    <div class="head"><h2 class="h2">Or choose your fragrance</h2><p class="lede">Single boxes of 13 sticks, ${money(FRAGRANCES[0].price)} each.</p></div>
    ${plates()}
  </div>
</section>
${FACTS}
${CARE}`,
});

// ── Shop ──
add({
  path: '/shop', title: 'Shop Incense Sticks: Sets and Single Boxes',
  description: `All Vyoma incense: the 5-Pack, 10-Pack Starter Kit, 10-Pack Refill, and single boxes of Sandalwood, Rudraksha, Loban, Flora and Bliss.`,
  schema: [breadcrumbs([['Shop', '/shop']]), {
    '@context': 'https://schema.org', '@type': 'ItemList', name: 'Vyoma incense',
    itemListElement: PRODUCTS.map((p, i) => ({ '@type': 'ListItem', position: i + 1, name: p.title, url: abs(urlOf(p)) })),
  }],
  main: `<section class="page-head"><div class="container"><h1>Shop incense</h1><p class="lede">Five fragrances, handcrafted in India. 13 sticks in every box.</p></div></section>
<section class="section section--tight" id="sets">
  <div class="container">
    <div class="head"><h2 class="h2">Sets</h2></div>
    ${sets()}
  </div>
</section>
<section class="section section--blush" id="fragrances">
  <div class="container">
    <div class="head"><h2 class="h2">Single fragrances</h2><p class="lede">One box of 13 sticks, ${money(FRAGRANCES[0].price)}.</p></div>
    ${plates()}
  </div>
</section>
${FACTS}`,
});

// ── Product pages ──
const fivePack = SETS[0];
const fiveSingles = FRAGRANCES.reduce((sum, f) => sum + f.price, 0);
for (const p of PRODUCTS) {
  const single = p.kind === 'single';
  const description = single
    ? `${p.name} incense sticks, handcrafted in India. ${p.notes} 13 sticks per box, ${money(p.price)}.`
    : `${p.short} ${p.boxes * 13} incense sticks, handcrafted in India, for ${money(p.price)}. Ships across the US.`;
  add({
    path: urlOf(p), title: single ? `${p.name} Incense Sticks, 13 per Box` : `${p.title}: Indian Incense Set`, description,
    schema: [breadcrumbs([['Shop', '/shop'], [p.title, urlOf(p)]]), {
      '@context': 'https://schema.org', '@type': 'Product', name: p.title, sku: p.sku, description,
      image: abs(`/assets/photos/${p.image}.webp`), brand: { '@type': 'Brand', name: 'Vyoma' },
      offers: {
        '@type': 'Offer', url: abs(urlOf(p)), priceCurrency: 'USD', price: (p.price / 100).toFixed(2), itemCondition: 'https://schema.org/NewCondition',
        ...(SHOP_OPEN && { availability: 'https://schema.org/InStock' }),
      },
    }],
    main: `<div class="container">
  <nav class="crumbs" aria-label="Breadcrumb"><ol><li><a class="text-link" href="/">Home</a></li><li><a class="text-link" href="/shop">Shop</a></li><li aria-current="page">${p.title}</li></ol></nav>
  <div class="product">
    <div>
      <div class="product__photo${single ? ' arch' : ''}">${img(p.image, p.alt, p.w, p.h, single ? '(max-width: 820px) 270px, 420px' : '(max-width: 820px) 100vw, 560px', true)}</div>
    </div>
    <div>
      <h1>${p.title}</h1>
      ${single ? `<p class="product__mood">${p.mood}</p>` : ''}
      <p class="price">${money(p.price)}</p>
      <p class="price__unit">${single ? 'One box, 13 sticks' : `${p.boxes} boxes, ${each(p)}`}</p>
      <p class="product__desc">${single ? p.notes : p.short}</p>
      ${single ? '' : `<ul class="ticks">${p.contents.map((c) => `<li>${c}</li>`).join('')}</ul>`}
      <div class="buy">
        <div><label for="qty">Quantity</label><select class="qty" id="qty" data-qty-for="${p.sku}">${Array.from({ length: MAX_QTY }, (_, i) => `<option>${i + 1}</option>`).join('')}</select></div>
        ${addButton(p, 'gold', false)}
      </div>
      <p class="status" role="status" data-add-status></p>
      <p class="fine buy__note">${flat} US shipping, free from ${freeFrom}. Return unopened boxes within 14 days.${p.slug === 'starter-kit' ? ' Your holder may look different from the one pictured.' : ' Photo shows the fragrance, not the packaging.'}</p>
      ${single ? `<dl class="notes"><div><dt>Best for</dt><dd>${p.best}</dd></div><div><dt>Heritage</dt><dd>${p.heritage}</dd></div><div><dt>In a line</dt><dd>“${p.quote}”</dd></div></dl>
      ${fiveSingles > fivePack.price ? `<p class="buy__note body">Can’t choose? <a class="text-link" href="${urlOf(fivePack)}">The 5-Pack</a> has one box of each fragrance for ${money(fivePack.price)}, ${money(fiveSingles - fivePack.price)} less than buying them singly.</p>` : ''}` : ''}
    </div>
  </div>
</div>
<section class="section section--blush">
  <div class="container">
    <div class="head"><h2 class="h2">${single ? 'Sets with all five fragrances' : 'The five fragrances inside'}</h2></div>
    ${single ? sets() : plates()}
  </div>
</section>
${CARE}`,
  });
}

// ── Cart and thank-you (kept out of search) ──
add({
  path: '/cart', index: false, title: 'Your Cart', description: 'Review the Vyoma incense in your cart, change quantities, and see shipping before you check out securely with Stripe.',
  main: `<section class="page-head"><div class="container"><h1>Your cart</h1></div></section>
<section class="section section--tight">
  <div class="container">
    <div data-cart-empty>
      <p class="lede">Your cart is empty.</p>
      <div class="btn-row"><a class="btn btn--crimson" href="/shop">Shop incense</a></div>
    </div>
    <div class="cart" data-cart hidden>
      <div><h2 class="sr-only">Items</h2><ul class="cart__list" data-cart-lines></ul></div>
      <div class="summary">
        <h2 class="h3">Summary</h2>
        <dl>
          <div><dt>Subtotal</dt><dd data-subtotal></dd></div>
          <div><dt>US shipping</dt><dd data-shipping></dd></div>
          <div class="summary__total"><dt>Total before tax</dt><dd data-total></dd></div>
        </dl>
        <button type="button" class="btn btn--gold btn--full" data-checkout disabled>Opening soon</button>
        <p class="status" role="status" data-cart-status></p>
        <p class="summary__free" data-free-gap></p>
        <p class="fine" data-closed-note>Online checkout isn’t open yet. Your cart will stay saved in this browser.</p>
        <p class="fine" data-open-note hidden>You’ll pay on Stripe’s secure page. Sales tax is added there if it applies. We ship within the US only.</p>
      </div>
    </div>
    <noscript><p class="lede">The cart needs JavaScript. Please turn it on in your browser, or email <a class="text-link" href="mailto:${SITE.email}">${SITE.email}</a>.</p></noscript>
  </div>
</section>`,
});

add({
  path: '/thank-you', index: false, title: 'Thank You', description: 'Thank you for ordering from Vyoma. Your receipt is on its way by email, and we will send tracking when your order ships.',
  main: `<section class="section" data-thank-you>
  <div class="container container--narrow">
    <h1>Thank you for your order</h1>
    <p class="lede" style="margin-top:1.4rem">We’ll email you a receipt now and a tracking number when your order ships. Most orders leave within 1–2 business days.</p>
    <p class="body" style="margin-top:1rem">Something wrong? <a class="text-link" href="/contact">Send us a message</a> and include the email address you used at checkout.</p>
    <div class="btn-row"><a class="btn btn--crimson" href="/shop">Keep shopping</a></div>
  </div>
</section>`,
});

// ── About ──
const TRADITION = {
  sandalwood: 'Sandalwood paste and incense have been part of temple worship in India for centuries.',
  rudraksha: 'Rudraksha beads are strung into malas for prayer. Legend says they grew from the tears of Shiva.',
  loban: 'Loban is frankincense resin, burned to ready a space for prayer.',
  flora: 'Marigold, jasmine and rose are laid at altars and strung into festival garlands.',
  bliss: 'Our own modern blend, made for the quiet end of the day.',
};
const CS = [
  ['Calm', 'Scent is a signal that it’s time to slow down.'],
  ['Craft', 'Our incense is handcrafted in India, where the tradition comes from.'],
  ['Clarity', 'Every ingredient is listed on every box.'],
  ['Care', 'Every box comes with burning directions and safety advice.'],
  ['Community', 'Incense has always brought people together, in temples and at home.'],
];
add({
  path: '/about', title: 'About Us: The Story Behind Our Incense',
  description: 'Vyoma is Sanskrit for infinite space. Meet the Dallas company bringing Indian incense tradition into modern homes, and the story behind our five scents.',
  schema: [breadcrumbs([['About', '/about']]), { '@context': 'https://schema.org', '@type': 'AboutPage', name: 'About Vyoma', url: abs('/about'), mainEntity: ORG }],
  main: `<section class="hero">
  <div class="container hero__grid">
    <div>
      <h1>Ancient tradition, at home in modern life</h1>
      <div class="story">
        <p>Vyoma began with a simple question: why should incense make you choose between ancient tradition and a modern home?</p>
        <p>For centuries in India, a lit stick of incense has marked the moments that matter: the first prayer of the morning, a festival, the end of a long day. We wanted to keep that meaning, and make incense that feels at home on a nightstand in Texas as well as on an altar.</p>
        <p>So we brought together five traditional and modern Indian fragrances, with clear labels, honest directions and no mystery about what’s inside.</p>
      </div>
    </div>
    <div class="arch hero__arch">${img('botanicals', SETS.find((s) => s.image === 'botanicals').alt, 640, 800, '(max-width: 820px) 230px, 400px', true)}</div>
  </div>
</section>
<section class="section section--blush">
  <div class="container split">
    <h2 class="h2">Vyoma means infinite space</h2>
    <div class="story">
      <p>It’s a Sanskrit word for the sky, the open space that smoke rises into. We say it VYO‑mah.</p>
      <p>We chose it because that’s what a few quiet minutes can feel like: a little more space in a full day.</p>
    </div>
  </div>
</section>
<section class="section">
  <div class="container split">
    <div>
      <h2 class="h2">Why these five fragrances</h2>
      <p class="lede" style="margin-top:.9rem">Four come from Indian tradition. One is our own.</p>
      <div class="btn-row"><a class="btn btn--crimson" href="${urlOf(SETS[0])}">Try all five for ${money(SETS[0].price)}</a></div>
    </div>
    <dl class="origins">
      ${FRAGRANCES.map((f) => `<div><dt><a href="${urlOf(f)}">${f.name}</a></dt><dd>${TRADITION[f.slug]}</dd></div>`).join('\n      ')}
    </dl>
  </div>
</section>
<section class="section section--crimson">
  <div class="container">
    <div class="head"><h2 class="h2">Make it a ritual</h2><p class="lede">One stick and a few minutes are enough.</p></div>
    <ol class="steps">
      <li><h3 class="h3">Choose</h3><p>Pick the fragrance that suits your mood. Using the same one each evening helps it become a habit.</p></li>
      <li><h3 class="h3">Light</h3><p>Set the stick in a holder in a well-ventilated room. Light the tip, then gently blow out the flame.</p></li>
      <li><h3 class="h3">Pause</h3><p>Put your phone away. Sit, stretch, pray or just breathe while it burns.</p></li>
      <li><h3 class="h3">Close</h3><p>Put the stick out fully before you leave the room or go to sleep.</p></li>
    </ol>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="head"><h2 class="h2">What we stand for</h2></div>
    <dl class="values">
      ${CS.map(([word, line]) => `<div><dt>${word}</dt><dd>${line}</dd></div>`).join('\n      ')}
    </dl>
  </div>
</section>
<section class="section section--alt">
  <div class="container split">
    <h2 class="h2">A small company in Dallas</h2>
    <div class="story">
      <p>We’re based in Dallas–Fort Worth and ship across the US. We’re just getting started, so your feedback really does shape what we make next.</p>
      <p>Tell us which fragrance you love, or which one we’re missing.</p>
      <div class="btn-row"><a class="btn btn--gold" href="/shop">Shop incense</a><a class="btn btn--ghost" href="/contact">Write to us</a></div>
    </div>
  </div>
</section>`,
});

// ── Contact + FAQ ──
const faq = [
  ['How do I order?', SHOP_OPEN
    ? 'Add what you’d like to your cart, then check out. You’ll pay by card, Apple Pay or Google Pay on Stripe’s secure page.'
    : 'Add what you’d like to your cart. Online checkout opens soon, and your cart will stay saved in your browser until then.'],
  ['What does shipping cost?', `${flat} anywhere in the 50 states and Washington, D.C. Orders of ${freeFrom} or more ship free.`],
  ['How long will my order take?', 'Most orders ship within 1–2 business days, then take about 5–8 business days to arrive. We’ll email you a tracking number.'],
  ['Which set should I choose?', `The 5-Pack (${setPrice('five-pack')}) has one box of each fragrance, so it’s a good first try. The 10-Pack Starter Kit (${setPrice('starter-kit')}) has two of each plus a small holder and a ritual page. If you already have a holder, the 10-Pack Refill (${setPrice('refill')}) has the same ten boxes for less.`],
  ['Can I return something?', 'Yes. Return unopened boxes within 14 days of delivery. If anything arrives damaged or wrong, we’ll replace or refund it.'],
  ['Is incense safe to burn indoors?', 'Incense makes smoke, like a candle. Burn it in a heat-resistant holder in a well-ventilated room, and never leave it unattended or burning while you sleep. If you have asthma or another breathing condition, ventilate well or skip it.'],
];
const TRAP = '<input class="trap" type="text" name="_gotcha" tabindex="-1" autocomplete="off" aria-hidden="true">';
add({
  path: '/contact', title: 'Contact and FAQ: Orders and Shipping',
  description: 'Questions about a Vyoma incense order, shipping or returns? Send us a message and we’ll reply within one or two business days, or see common answers.',
  schema: [breadcrumbs([['Contact', '/contact']]), { '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }],
  main: `<section class="page-head"><div class="container"><h1>How can we help?</h1><p class="lede">Ask about an order, shipping, returns or a fragrance. We reply within one or two business days.</p></div></section>
<section class="section section--tight">
  <div class="container split">
    <div>
      <h2 class="h2">Send a message</h2>
      <form class="form" action="${SITE.formEndpoint}" method="post" data-form="Thank you. We’ve received your message and will reply within one or two business days.">
        <input type="hidden" name="_subject" value="Vyoma shop message">
        ${TRAP}
        <div class="form__row">
          <div><label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required></div>
          <div><label for="f-email">Email</label><input id="f-email" type="email" name="email" autocomplete="email" required></div>
        </div>
        <div><label for="f-type">What is this about?</label><select id="f-type" name="inquiry_type" required><option value="">Choose one</option><option>My order</option><option>Shipping or delivery</option><option>Return or refund</option><option>Product question</option><option>Something else</option></select></div>
        <div><label for="f-msg">Message</label><textarea id="f-msg" name="message" rows="5" required></textarea></div>
        <button type="submit" class="btn btn--crimson">Send message</button>
      </form>
      <p class="status" role="status" data-form-status></p>
      <div class="panel" style="margin-top:2rem">
        <h2 class="h3">Other ways to reach us</h2>
        <dl><div><dt>Email</dt><dd><a class="text-link" href="mailto:${SITE.email}">${SITE.email}</a></dd></div><div><dt>Based in</dt><dd>Dallas–Fort Worth, Texas</dd></div></dl>
      </div>
    </div>
    <div>
      <h2 class="h2">Common questions</h2>
      <div class="faq" style="margin-top:1rem">
        ${faq.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('\n        ')}
      </div>
    </div>
  </div>
</section>`,
});

// ── Vyoma Wellness app (footer link only) ──
add({
  path: '/wellness', title: 'Vyoma Wellness App: Join the Waitlist',
  description: 'Vyoma Wellness is a guided evening wind-down app of scent, breath and sound, in development. Join the waitlist and we’ll email you once at launch.',
  schema: breadcrumbs([['Vyoma Wellness', '/wellness']]),
  main: `<section class="hero">
  <div class="container hero__grid">
    <div>
      <h1>The nightly ritual, guided</h1>
      <p class="lede">Vyoma Wellness is an eight-minute evening wind-down of scent, breath and sound, built around your Vyoma fragrance. It’s in development for iPhone and Android.</p>
      <form class="inline-form" action="${SITE.formEndpoint}" method="post" data-form="You’re on the list. We’ll email you once, when the app launches.">
        <input type="hidden" name="_subject" value="Vyoma Wellness app waitlist"><input type="hidden" name="inquiry_type" value="Vyoma Wellness app waitlist">
        ${TRAP}
        <input type="email" name="email" placeholder="you@example.com" aria-label="Email address" autocomplete="email" required>
        <button type="submit" class="btn btn--crimson">Join the waitlist</button>
      </form>
      <p class="status" role="status" data-form-status></p>
      <p class="fine">We’ll email you once at launch. See our <a class="text-link" href="/policies/privacy-policy">privacy policy</a>.</p>
    </div>
    <div class="arch hero__arch">${img('wellness', 'An evening bedside with incense smoke rising from a brass holder beside a cup of tea', 640, 800, '(max-width: 820px) 230px, 400px', true)}</div>
  </div>
</section>
<section class="section section--crimson">
  <div class="container">
    <div class="head"><h2 class="h2">Four steps, every evening</h2></div>
    <ol class="steps">
      <li><p class="when">About 45 minutes before bed</p><h3 class="h3">Prepare</h3><p>Light one stick of tonight’s fragrance in a ventilated room.</p></li>
      <li><p class="when">Eight minutes</p><h3 class="h3">Wind down</h3><p>Follow a guided session of breath and sound.</p></li>
      <li><p class="when">Before lights out</p><h3 class="h3">Extinguish</h3><p>Make sure the incense is fully out before you sleep.</p></li>
      <li><p class="when">In the morning</p><h3 class="h3">Reflect</h3><p>Check in with one tap on how you rested.</p></li>
    </ol>
  </div>
</section>
<section class="section section--tight">
  <div class="container container--narrow">
    <p class="body">Vyoma Wellness is a relaxation and routine app. It isn’t a medical device and doesn’t diagnose, treat or cure insomnia or any other condition. If you have ongoing trouble sleeping, talk to a doctor. Never sleep with incense burning.</p>
    <div class="btn-row"><a class="btn btn--ghost" href="/shop">Shop the fragrances</a></div>
  </div>
</section>`,
});

// ── Policies ──
add({
  path: '/policies/', title: 'Shop Policies',
  description: 'Vyoma Incense shop policies in one place: shipping, refunds, privacy, terms and conditions, and accessibility.',
  schema: breadcrumbs([['Policies', '/policies/']]),
  main: `<section class="page-head"><div class="container container--narrow"><h1>Shop policies</h1></div></section>
<section class="section section--tight"><div class="container container--narrow"><ul class="policy-list">
${POLICIES.map((p) => `<li><a href="/policies/${p.slug}"><h2 class="h3">${p.name}</h2><p>${p.intro}</p></a></li>`).join('\n')}
</ul></div></section>`,
});
for (const p of POLICIES) {
  add({
    path: `/policies/${p.slug}`, title: p.title, description: p.description,
    schema: breadcrumbs([['Policies', '/policies/'], [p.name, `/policies/${p.slug}`]]),
    main: `<section class="page-head"><div class="container"><h1>${p.name}</h1><p class="lede">${p.intro}</p></div></section>
<div class="container policy">
  <nav class="policy__toc" aria-label="On this page"><ul>${p.sections.map(([id, h]) => `<li><a href="#${id}">${h}</a></li>`).join('')}<li><a href="/policies/">All policies</a></li></ul></nav>
  <div class="prose">
    <p class="fine">Effective ${UPDATED}. ${SITE.seller}, Dallas, Texas.</p>
    ${p.sections.map(([id, h, body]) => `<section id="${id}"><h2>${h}</h2>${body}</section>`).join('\n    ')}
  </div>
</div>`,
  });
}

add({
  path: '/404', index: false, title: 'Page Not Found', description: 'That page doesn’t exist or has moved. Head to the Vyoma shop to browse incense sets and single fragrance boxes.',
  main: `<section class="section"><div class="container container--narrow"><h1>We can’t find that page</h1><p class="lede" style="margin-top:1.2rem">It may have moved. The shop is a good place to start.</p><div class="btn-row"><a class="btn btn--crimson" href="/shop">Shop incense</a><a class="btn btn--ghost" href="/">Go to the home page</a></div></div></section>`,
});

// ── Write everything ──
if (!CHECK) rmSync(OUT, { recursive: true, force: true });
cpSync(join(ROOT, 'src/static'), OUT, { recursive: true });
for (const f of ['_headers', '_redirects']) put(f, src(`static/${f}`));
put('styles.css', css);
put('shop.js', js);
for (const p of pages) put(p.file, page(p));
put('robots.txt', `User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${abs('/sitemap.xml')}\n`);
put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages.filter((p) => p.index).map((p) => `  <url><loc>${abs(p.path)}</loc></url>`).join('\n')}\n</urlset>\n`);

if (CHECK) {
  const live = join(ROOT, 'public');
  const files = (d) => (existsSync(d) ? readdirSync(d, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name).slice(d.length + 1)) : []).sort();
  const norm = (f) => (/\.(html|css|js|txt|xml)$|_headers$|_redirects$/.test(f) ? (b) => b.toString('utf8').replaceAll('\r\n', '\n') : (b) => b.toString('base64'));
  const a = files(OUT), b = files(live);
  const stale = [...new Set([...a, ...b])].filter((f) => !a.includes(f) || !b.includes(f) || norm(f)(readFileSync(join(OUT, f))) !== norm(f)(readFileSync(join(live, f))));
  rmSync(OUT, { recursive: true, force: true });
  if (stale.length) { console.error('public/ is out of date. Run: node build.mjs\n' + stale.join('\n')); process.exit(1); }
  console.log('public/ is up to date');
} else {
  console.log(`Built ${pages.length} pages. Checkout switch: ${SHOP_OPEN ? 'OPEN' : 'closed'}`);
}
