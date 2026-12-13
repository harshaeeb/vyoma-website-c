import { MAX_QTY, PRODUCTS } from '../../src/catalog.mjs';
import { isOpen, json } from '../../lib/shop.js';
import { readStock } from '../../lib/stock.js';

// What the pages need to know: is checkout open, and how many can one order take?
// The count is capped so the real stock level isn't public.
export async function onRequestGet({ env }) {
  if (!isOpen(env)) return json({ open: false });
  const stock = await readStock(env.DB);
  return json({ open: true, limits: Object.fromEntries(PRODUCTS.map((p) => [p.sku, Math.min(stock[p.sku] ?? 0, MAX_QTY)])) });
}
