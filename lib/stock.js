// Stock is taken when a customer starts paying ("held"), kept if they pay, and
// given back if Stripe reports the checkout expired.
const now = () => Math.floor(Date.now() / 1000);

export class OutOfStock extends Error {}

export async function readStock(db) {
  const { results } = await db.prepare('SELECT sku, available FROM stock').all();
  return Object.fromEntries(results.map((r) => [r.sku, r.available]));
}

export async function holdStock(db, { id, items, clientKey }) {
  try {
    await db.batch([
      db.prepare("INSERT INTO holds (id, status, client_key, created_at) VALUES (?, 'held', ?, ?)").bind(id, clientKey, now()),
      ...items.flatMap(({ sku, qty }) => [
        db.prepare('INSERT INTO hold_items (hold_id, sku, qty) VALUES (?, ?, ?)').bind(id, sku, qty),
        db.prepare('UPDATE stock SET available = available - ? WHERE sku = ?').bind(qty, sku),
      ]),
    ]);
  } catch (e) {
    if (/constraint failed/i.test(`${e?.message} ${e?.cause?.message}`)) throw new OutOfStock();
    throw e;
  }
}

export const attachSession = (db, id, sessionId) =>
  db.prepare('UPDATE holds SET session_id = ? WHERE id = ?').bind(sessionId, id).run();

// Both are safe to call twice: only a hold that is still 'held' changes.
export async function releaseHold(db, id) {
  await db.batch([
    db.prepare(`UPDATE stock SET available = available + (
        SELECT i.qty FROM hold_items i JOIN holds h ON h.id = i.hold_id
        WHERE h.id = ? AND h.status = 'held' AND i.sku = stock.sku)
      WHERE sku IN (
        SELECT i.sku FROM hold_items i JOIN holds h ON h.id = i.hold_id
        WHERE h.id = ? AND h.status = 'held')`).bind(id, id),
    db.prepare("UPDATE holds SET status = 'released' WHERE id = ? AND status = 'held'").bind(id),
  ]);
}

export async function markPaid(db, id) {
  await db.prepare("UPDATE holds SET status = 'paid' WHERE id = ? AND status = 'held'").bind(id).run();
  const row = await db.prepare('SELECT status FROM holds WHERE id = ?').bind(id).first();
  return row?.status === 'paid';
}

export const findHold = (db, id) => db.prepare('SELECT id, status, session_id FROM holds WHERE id = ?').bind(id).first();

export async function activeHolds(db, clientKey, withinSeconds) {
  const row = await db.prepare("SELECT COUNT(*) AS n FROM holds WHERE client_key = ? AND status = 'held' AND created_at > ?")
    .bind(clientKey, now() - withinSeconds).first();
  return row.n;
}

// Holds whose Stripe session was never created (for example, the request died midway).
export async function releaseOrphans(db) {
  const { results } = await db.prepare("SELECT id FROM holds WHERE status = 'held' AND session_id IS NULL AND created_at < ? LIMIT 10")
    .bind(now() - 3600).all();
  for (const { id } of results) await releaseHold(db, id);
}
