// See or change stock. Needs a Cloudflare login (npx wrangler login).
//   node tools/stock.mjs                          show the live counts
//   node tools/stock.mjs set five-pack 400        set a count (after a stock take)
//   node tools/stock.mjs add five-pack 100        add a delivery or a return (negative to remove)
//   add --preview to any of these to use the test database
import { spawnSync } from 'node:child_process';
import { PRODUCTS } from '../src/catalog.mjs';

const args = process.argv.slice(2).filter((a) => a !== '--preview');
const preview = process.argv.includes('--preview');
const [action, sku, count] = args;

function run(sql) {
  const db = preview ? 'vyoma-shop-preview' : 'vyoma-shop';
  const r = spawnSync(`npx wrangler d1 execute ${db} --remote --json${preview ? ' --env preview' : ''} --command "${sql}"`, { shell: true, encoding: 'utf8' });
  if (r.status !== 0) { console.error(r.stdout, r.stderr); process.exit(1); }
  return JSON.parse(r.stdout.slice(r.stdout.indexOf('[')))[0].results;
}

if (action) {
  const n = Number(count);
  if (!['set', 'add'].includes(action) || !PRODUCTS.some((p) => p.sku === sku) || !Number.isInteger(n) || (action === 'set' && n < 0)) {
    console.error(`Usage: node tools/stock.mjs set|add <product> <whole number> [--preview]\nProducts: ${PRODUCTS.map((p) => p.sku).join(', ')}`);
    process.exit(1);
  }
  run(`UPDATE stock SET available = ${action === 'add' ? 'available + ' : ''}(${n}) WHERE sku = '${sku}'`);
}
const held = Object.fromEntries(run("SELECT i.sku, SUM(i.qty) AS n FROM hold_items i JOIN holds h ON h.id = i.hold_id WHERE h.status = 'held' GROUP BY i.sku").map((r) => [r.sku, r.n]));
console.log(`${preview ? 'TEST' : 'LIVE'} stock`);
console.table(Object.fromEntries(run('SELECT sku, available FROM stock').map((r) => [r.sku, { available: r.available, 'in open checkouts': held[r.sku] ?? 0 }])));
