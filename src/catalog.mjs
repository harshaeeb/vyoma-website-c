// The one file to edit for products, prices, shipping and the checkout switch.
// After any change run `node build.mjs`, then commit. The checkout function reads
// this same file, so the price shown and the price charged always match.

// MASTER SWITCH. false = products and prices show, checkout says "Opening soon".
// Before setting true, finish GO_LIVE.md (Stripe keys, webhook, tax, stock).
export const SHOP_OPEN = false;

export const SITE = {
  url: 'https://vyoma-website-1tp.pages.dev', // change when the custom domain is live
  name: 'Vyoma Incense',
  seller: 'Vyoma Fragrances LLC',
  email: 'hello@vyomaincense.com',
  formEndpoint: 'https://formspree.io/f/maqrjwyo',
};

// All money is in US cents.
export const SHIPPING = { flat: 595, freeFrom: 5000, label: 'Standard US shipping' };
export const MAX_QTY = 12; // most units of one product in a single order

export const FRAGRANCES = [
  {
    sku: 'single-sandalwood', slug: 'sandalwood', name: 'Sandalwood', mood: 'Grounding and presence',
    quote: 'Where silence smells like God.',
    notes: 'Warm, creamy and deeply woody, like sunlight on old temple doors.',
    best: 'Meditation, yoga spaces, mindful mornings',
    heritage: 'The most revered fragrance in Indian spiritual practice',
    short: 'Warm, creamy and deeply woody.',
    alt: 'Sandalwood logs and golden shavings with incense sticks on crimson linen',
  },
  {
    sku: 'single-rudraksha', slug: 'rudraksha', name: 'Rudraksha', mood: 'Devotion and protection',
    quote: 'Born from the tears of Shiva.',
    notes: 'Earthy and resinous, with a mystical depth and subtle smoky notes.',
    best: 'Prayer rooms, mandir setups, evening puja',
    heritage: 'Named for the sacred seed of Lord Shiva',
    short: 'Earthy, resinous and softly smoky.',
    alt: 'A rudraksha bead mala with a saffron tassel on crimson silk',
  },
  {
    sku: 'single-loban', slug: 'loban', name: 'Loban', mood: 'Cleansing and transformation',
    quote: 'Ancient smoke. Modern soul.',
    notes: 'Resinous and penetrating; balsamic, grounding, lightly floral.',
    best: 'Diwali, havan, clearing the day before a quiet evening',
    heritage: 'Indian frankincense, burned in sacred spaces for centuries',
    short: 'Balsamic frankincense, lightly floral.',
    alt: 'Amber frankincense resin in a hammered brass bowl, glowing in warm light',
  },
  {
    sku: 'single-flora', slug: 'flora', name: 'Flora', mood: 'Joy and uplifting energy',
    quote: 'Every petal, a prayer.',
    notes: 'A botanical bouquet of jasmine, rose and marigold on a woody base.',
    best: 'Living rooms, gifting, everyday uplift',
    heritage: 'India’s sacred floral offerings',
    short: 'Jasmine, rose and marigold on wood.',
    alt: 'Marigolds, jasmine and rose petals on crimson silk beside incense sticks',
  },
  {
    sku: 'single-bliss', slug: 'bliss', name: 'Bliss', mood: 'Harmony and transcendence',
    quote: 'Breathe in. Let go. Be.',
    notes: 'Layered jasmine and spice, light musk and botanical sweetness.',
    best: 'Evening wind-down, self-care rituals',
    heritage: 'A modern blend in the Vedic tradition',
    short: 'Jasmine and spice with light musk.',
    alt: 'A quiet bedroom at dusk, incense smoke rising beside the bed',
  },
].map((f) => ({ ...f, kind: 'single', price: 250, boxes: 1, title: `${f.name} Incense`, image: f.slug, w: 603, h: 800 }));

export const SETS = [
  {
    sku: 'five-pack', slug: 'five-pack', kind: 'set', name: 'The 5-Pack', title: 'The 5-Pack', price: 1000, boxes: 5,
    image: 'five-pack', w: 800, h: 603,
    alt: 'Five bundles of incense sticks, each beside its botanical: sandalwood, rudraksha, frankincense, marigold and jasmine',
    short: 'One box of each fragrance. The simplest way to try all five.',
    contents: ['Five fragrance boxes, one of each scent', '13 sticks per box, 65 sticks in all', 'Ingredients and burning directions on every box'],
  },
  {
    sku: 'starter-kit', slug: 'starter-kit', kind: 'set', name: 'The 10-Pack Starter Kit', title: 'The 10-Pack Starter Kit', price: 2100, boxes: 10,
    badge: 'Includes a holder',
    image: 'starter-kit', w: 800, h: 603,
    alt: 'A small brass incense holder with a burning stick, a bundle of sticks and a ritual card',
    short: 'Two boxes of each fragrance, an incense holder and a ritual page.',
    contents: ['Ten fragrance boxes, two of each scent', '13 sticks per box, 130 sticks in all', 'A small incense holder, 1.5 inches square', 'A ritual page that walks you through an evening ritual'],
  },
  {
    sku: 'refill', slug: 'refill', kind: 'set', name: 'The 10-Pack Refill', title: 'The 10-Pack Refill', price: 1600, boxes: 10,
    image: 'botanicals', w: 640, h: 800,
    alt: 'Five brass bowls of sandalwood, rudraksha beads, frankincense resin, marigold and jasmine on crimson silk',
    short: 'Two boxes of each fragrance, for when you already have a holder.',
    contents: ['Ten fragrance boxes, two of each scent', '13 sticks per box, 130 sticks in all', 'No holder or ritual page included'],
  },
];

export const PRODUCTS = [...SETS, ...FRAGRANCES];
export const bySku = Object.fromEntries(PRODUCTS.map((p) => [p.sku, p]));

export const money = (cents) => (cents % 100 === 0 ? `$${cents / 100}` : `$${(cents / 100).toFixed(2)}`);
export const shippingFor = (subtotal) => (subtotal >= SHIPPING.freeFrom ? 0 : SHIPPING.flat);
