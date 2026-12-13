import { SHIPPING, SITE, bySku, shippingFor } from '../../src/catalog.mjs';
import { isOpen, json, parseItems } from '../../lib/shop.js';
import { hmac, stripe } from '../../lib/stripe.js';
import { OutOfStock, activeHolds, attachSession, findHold, holdStock, readStock, releaseHold, releaseOrphans } from '../../lib/stock.js';

const SESSION_SECONDS = 31 * 60; // Stripe's minimum is 30 minutes
const MAX_ACTIVE = 5; // unpaid checkouts one visitor can hold stock with at once
const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

// The customer went back and is checking out again: close the old Stripe page first
// so its stock returns. If it was already paid, Stripe refuses and the hold stays.
async function closePrevious(env, id) {
  const hold = await findHold(env.DB, id);
  if (hold?.status !== 'held' || !hold.session_id) return;
  try {
    await stripe(env.STRIPE_SECRET_KEY, `checkout/sessions/${hold.session_id}/expire`);
  } catch {
    return;
  }
  await releaseHold(env.DB, id);
}

export function sessionParams({ items, origin, holdId, nowSeconds }) {
  const subtotal = items.reduce((sum, { sku, qty }) => sum + bySku[sku].price * qty, 0);
  const shipping = shippingFor(subtotal);
  return {
    mode: 'payment',
    payment_method_types: ['card'], // includes Apple Pay and Google Pay
    client_reference_id: holdId,
    metadata: { shop: 'vyoma', hold_id: holdId },
    line_items: items.map(({ sku, qty }) => ({
      quantity: qty,
      price_data: {
        currency: 'usd',
        unit_amount: bySku[sku].price,
        tax_behavior: 'exclusive',
        product_data: {
          name: bySku[sku].title,
          images: [`${SITE.url}/assets/photos/${bySku[sku].image}.webp`],
          tax_code: 'txcd_99999999', // general tangible goods
          metadata: { sku },
        },
      },
    })),
    automatic_tax: { enabled: true },
    shipping_address_collection: { allowed_countries: ['US'] },
    shipping_options: [{
      shipping_rate_data: {
        type: 'fixed_amount',
        display_name: shipping === 0 ? 'Free standard US shipping' : SHIPPING.label,
        fixed_amount: { amount: shipping, currency: 'usd' },
        tax_behavior: 'exclusive',
        tax_code: 'txcd_92010001', // shipping
      },
    }],
    expires_at: nowSeconds + SESSION_SECONDS,
    success_url: `${origin}/thank-you?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${origin}/cart`,
  };
}

export async function onRequestPost({ request, env }) {
  const origin = new URL(request.url).origin;
  if (request.headers.get('Origin') !== origin) return json({ error: 'forbidden' }, 403);
  if (!isOpen(env)) return json({ error: 'closed' }, 503);

  const body = await request.json().catch(() => null);
  const items = parseItems(body?.items);
  if (!items) return json({ error: 'invalid_cart' }, 400);

  const db = env.DB;
  if (typeof body.previous === 'string' && UUID.test(body.previous)) await closePrevious(env, body.previous);
  await releaseOrphans(db);

  // A keyed hash, so visitors' IP addresses aren't stored.
  const clientKey = await hmac(env.STRIPE_WEBHOOK_SECRET, request.headers.get('CF-Connecting-IP') ?? 'unknown');
  if (await activeHolds(db, clientKey, SESSION_SECONDS) >= MAX_ACTIVE) return json({ error: 'too_many' }, 429);

  const holdId = crypto.randomUUID();
  try {
    await holdStock(db, { id: holdId, items, clientKey });
  } catch (e) {
    if (!(e instanceof OutOfStock)) throw e;
    const stock = await readStock(db);
    return json({ error: 'out_of_stock', skus: items.filter((i) => (stock[i.sku] ?? 0) < i.qty).map((i) => i.sku) }, 409);
  }

  try {
    const params = sessionParams({ items, origin, holdId, nowSeconds: Math.floor(Date.now() / 1000) });
    const session = await stripe(env.STRIPE_SECRET_KEY, 'checkout/sessions', params, holdId);
    await attachSession(db, holdId, session.id);
    return json({ url: session.url, hold: holdId });
  } catch (e) {
    console.error('checkout failed', e.message);
    await releaseHold(db, holdId);
    return json({ error: 'unavailable' }, 502);
  }
}
