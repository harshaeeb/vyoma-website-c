// Run: node --test
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { PRODUCTS, SHOP_OPEN, money, shippingFor } from '../src/catalog.mjs';
import { onRequestGet as shop } from '../functions/api/shop.js';
import { onRequestPost as checkout, sessionParams } from '../functions/api/checkout.js';
import { onRequestPost as webhook } from '../functions/api/stripe-webhook.js';
import { encodeForm, hmac, verifyWebhook } from '../lib/stripe.js';
import { parseItems } from '../lib/shop.js';
import { readStock } from '../lib/stock.js';

const ORIGIN = 'https://shop.test';
const schema = readFileSync(new URL('../db/schema.sql', import.meta.url), 'utf8');

// Minimal D1 stand-in on real SQLite: same SQL, same constraints, batch = transaction.
function d1(stock = {}) {
  const raw = new DatabaseSync(':memory:');
  raw.exec('PRAGMA foreign_keys = ON;' + schema);
  for (const [sku, n] of Object.entries(stock)) raw.prepare('UPDATE stock SET available = ? WHERE sku = ?').run(n, sku);
  const prepare = (sql, args = []) => ({
    bind: (...a) => prepare(sql, a),
    all: async () => ({ results: raw.prepare(sql).all(...args) }),
    first: async () => raw.prepare(sql).get(...args) ?? null,
    run: async () => raw.prepare(sql).run(...args),
    sync: () => raw.prepare(sql).run(...args),
  });
  return {
    prepare: (sql) => prepare(sql),
    batch: async (list) => {
      raw.exec('BEGIN');
      try { list.forEach((s) => s.sync()); raw.exec('COMMIT'); } catch (e) { raw.exec('ROLLBACK'); throw e; }
    },
  };
}

const envWith = (stock) => ({ DB: d1(stock), SHOP_OPEN: 'true', STRIPE_SECRET_KEY: 'sk_test_x', STRIPE_WEBHOOK_SECRET: 'whsec_x' });
const post = (env, body, headers = {}) => checkout({
  env, request: new Request(`${ORIGIN}/api/checkout`, { method: 'POST', headers: { Origin: ORIGIN, ...headers }, body: JSON.stringify(body) }),
});

function fakeStripe(t, { failCreate = false, failExpire = false } = {}) {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    calls.push({ url, params: new URLSearchParams(init.body) });
    const bad = url.endsWith('/expire') ? failExpire : failCreate;
    return bad ? Response.json({ error: { message: 'nope' } }, { status: 400 }) : Response.json({ id: `cs_${calls.length}`, url: 'https://checkout.stripe.com/pay' });
  });
  return calls;
}

async function sendEvent(env, type, holdId, { secret = 'whsec_x', shopName = 'vyoma' } = {}) {
  const payload = JSON.stringify({ type, data: { object: { id: 'cs_1', metadata: { shop: shopName, hold_id: holdId } } } });
  const t = Math.floor(Date.now() / 1000);
  return webhook({ env, request: new Request(`${ORIGIN}/api/stripe-webhook`, { method: 'POST', body: payload, headers: { 'Stripe-Signature': `t=${t},v1=${await hmac(secret, `${t}.${payload}`)}` } }) });
}

test('every product has a stock row, a whole-cent price and its images', async () => {
  const stock = await readStock(d1());
  assert.deepEqual(Object.keys(stock).sort(), PRODUCTS.map((p) => p.sku).sort());
  for (const p of PRODUCTS) {
    assert.ok(Number.isInteger(p.price) && p.price >= 50, p.sku);
    for (const s of ['', '-400']) readFileSync(new URL(`../src/static/assets/photos/${p.image}${s}.webp`, import.meta.url));
  }
  assert.equal(money(250), '$2.50');
  assert.equal(money(1000), '$10');
});

test('shipping is $5.95 below $50 and free from $50', () => {
  assert.equal(shippingFor(4999), 595);
  assert.equal(shippingFor(5000), 0);
});

test('a bad cart is rejected', () => {
  for (const bad of [null, [], 'x', [{ sku: 'nope', qty: 1 }], [{ sku: '__proto__', qty: 1 }], [{ sku: 'refill', qty: 0 }],
    [{ sku: 'refill', qty: 1.5 }], [{ sku: 'refill', qty: '2' }], [{ sku: 'refill', qty: 13 }], [{ sku: 'refill', qty: 1 }, { sku: 'refill', qty: 1 }]]) {
    assert.equal(parseItems(bad), null, JSON.stringify(bad));
  }
  assert.deepEqual(parseItems([{ sku: 'refill', qty: 2, price: 1 }]), [{ sku: 'refill', qty: 2 }]);
});

test('closed without the switch, or without keys', async () => {
  const env = envWith({ refill: 5 });
  assert.equal((await (await shop({ env })).json()).open, true);
  for (const missing of ['STRIPE_SECRET_KEY', 'STRIPE_WEBHOOK_SECRET', 'DB']) {
    assert.deepEqual(await (await shop({ env: { ...env, [missing]: undefined } })).json(), { open: false });
  }
  if (!SHOP_OPEN) {
    const res = await post({ ...env, SHOP_OPEN: undefined }, { items: [{ sku: 'refill', qty: 1 }] });
    assert.equal(res.status, 503);
  }
});

test('the public stock figure is capped', async () => {
  const { limits } = await (await shop({ env: envWith({ refill: 900, 'five-pack': 3 }) })).json();
  assert.equal(limits.refill, 12);
  assert.equal(limits['five-pack'], 3);
  assert.equal(limits['starter-kit'], 0);
});

test('checkout charges catalog prices, holds stock and returns the Stripe URL', async (t) => {
  const calls = fakeStripe(t);
  const env = envWith({ 'five-pack': 5, 'single-flora': 4 });
  const res = await post(env, { items: [{ sku: 'five-pack', qty: 2, price: 1 }, { sku: 'single-flora', qty: 1 }] });
  assert.equal(res.status, 200);
  assert.match((await res.json()).url, /^https:\/\/checkout\.stripe\.com/);
  const p = calls[0].params;
  assert.equal(p.get('line_items[0][price_data][unit_amount]'), '1000');
  assert.equal(p.get('line_items[0][quantity]'), '2');
  assert.equal(p.get('line_items[1][price_data][unit_amount]'), '250');
  assert.equal(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '595');
  assert.equal(p.get('automatic_tax[enabled]'), 'true');
  assert.equal(p.get('shipping_address_collection[allowed_countries][0]'), 'US');
  const stock = await readStock(env.DB);
  assert.equal(stock['five-pack'], 3);
  assert.equal(stock['single-flora'], 3);
});

test('orders of $50 or more ship free', () => {
  const p = encodeForm(sessionParams({ items: [{ sku: 'five-pack', qty: 5 }], origin: ORIGIN, holdId: 'h', nowSeconds: 0 }));
  assert.equal(p.get('shipping_options[0][shipping_rate_data][fixed_amount][amount]'), '0');
});

test('overselling is blocked and nothing is taken from the other items', async (t) => {
  const calls = fakeStripe(t);
  const env = envWith({ 'five-pack': 5, refill: 1 });
  const res = await post(env, { items: [{ sku: 'five-pack', qty: 2 }, { sku: 'refill', qty: 2 }] });
  assert.equal(res.status, 409);
  assert.deepEqual((await res.json()).skus, ['refill']);
  assert.equal((await readStock(env.DB))['five-pack'], 5);
  assert.equal(calls.length, 0);
});

test('a Stripe failure gives the stock back', async (t) => {
  fakeStripe(t, { failCreate: true });
  t.mock.method(console, 'error', () => {});
  const env = envWith({ refill: 3 });
  assert.equal((await post(env, { items: [{ sku: 'refill', qty: 2 }] })).status, 502);
  assert.equal((await readStock(env.DB)).refill, 3);
});

test('paid keeps the stock, expired returns it, repeats change nothing', async (t) => {
  fakeStripe(t);
  const env = envWith({ refill: 10 });
  const buy = async () => (await (await post(env, { items: [{ sku: 'refill', qty: 2 }] })).json()).hold;
  const [paid, dropped] = [await buy(), await buy()];
  assert.equal((await readStock(env.DB)).refill, 6);
  await sendEvent(env, 'checkout.session.completed', paid);
  await sendEvent(env, 'checkout.session.expired', paid);
  await sendEvent(env, 'checkout.session.expired', dropped);
  await sendEvent(env, 'checkout.session.expired', dropped);
  assert.equal((await readStock(env.DB)).refill, 8);
});

test('going back and checking out again does not hold stock twice', async (t) => {
  fakeStripe(t);
  const env = envWith({ refill: 2 });
  const first = await (await post(env, { items: [{ sku: 'refill', qty: 2 }] })).json();
  assert.equal((await post(env, { items: [{ sku: 'refill', qty: 2 }], previous: first.hold })).status, 200);
});

test('an already paid session is not released by a new checkout', async (t) => {
  fakeStripe(t, { failExpire: true });
  const env = envWith({ refill: 2 });
  const first = await (await post(env, { items: [{ sku: 'refill', qty: 2 }] })).json();
  assert.equal((await post(env, { items: [{ sku: 'refill', qty: 2 }], previous: first.hold })).status, 409);
});

test('one visitor cannot tie up stock with endless checkouts', async (t) => {
  fakeStripe(t);
  const env = envWith({ refill: 50 });
  for (let i = 0; i < 5; i++) assert.equal((await post(env, { items: [{ sku: 'refill', qty: 1 }] })).status, 200);
  assert.equal((await post(env, { items: [{ sku: 'refill', qty: 1 }] })).status, 429);
  assert.equal((await post(env, { items: [{ sku: 'refill', qty: 1 }] }, { 'CF-Connecting-IP': '203.0.113.9' })).status, 200);
});

test('requests from other sites are refused', async () => {
  assert.equal((await post(envWith({ refill: 5 }), { items: [{ sku: 'refill', qty: 1 }] }, { Origin: 'https://evil.test' })).status, 403);
});

test('webhook: forged, stale and unrelated events do nothing', async () => {
  const env = envWith({ refill: 5 });
  assert.equal((await sendEvent(env, 'checkout.session.completed', 'h', { secret: 'wrong' })).status, 400);
  assert.deepEqual(await (await sendEvent(env, 'checkout.session.completed', 'h', { shopName: 'other' })).json(), { ignored: true });
  const sig = await hmac('s', '1000.{}');
  assert.equal(await verifyWebhook('{}', `t=1000,v1=${sig}`, 's', 5000), null);
  assert.deepEqual(await verifyWebhook('{}', `t=1000,v1=${sig}`, 's', 1010), {});
  assert.equal(await verifyWebhook('{}', null, 's'), null);
});

test('public/ matches the source files', () => {
  const r = spawnSync(process.execPath, [fileURLToPath(new URL('../build.mjs', import.meta.url)), '--check'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
});
