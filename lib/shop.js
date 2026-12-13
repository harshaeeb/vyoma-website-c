import { SHOP_OPEN, MAX_QTY, bySku } from '../src/catalog.mjs';

// Open only when the switch is on AND everything needed to take an order exists.
// The SHOP_OPEN variable is set for preview deployments only (wrangler.jsonc), so
// checkout can be tested with Stripe test keys before launch.
export const isOpen = (env) =>
  (SHOP_OPEN || env.SHOP_OPEN === 'true') && Boolean(env.STRIPE_SECRET_KEY && env.STRIPE_WEBHOOK_SECRET && env.DB);

export const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// Takes only product codes and quantities from the browser. Prices never come from it.
export function parseItems(input) {
  if (!Array.isArray(input) || input.length === 0 || input.length > Object.keys(bySku).length) return null;
  const items = [];
  for (const raw of input) {
    const sku = raw?.sku, qty = raw?.qty;
    if (typeof sku !== 'string' || !Object.hasOwn(bySku, sku)) return null;
    if (!Number.isInteger(qty) || qty < 1 || qty > MAX_QTY) return null;
    if (items.some((i) => i.sku === sku)) return null;
    items.push({ sku, qty });
  }
  return items;
}
