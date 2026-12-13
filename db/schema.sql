-- Stock and checkout holds. Safe to run again: it never resets existing counts.
-- The CHECK makes overselling impossible: a checkout that would take stock below
-- zero fails, and the whole batch rolls back.
CREATE TABLE IF NOT EXISTS stock (
  sku       TEXT PRIMARY KEY,
  available INTEGER NOT NULL DEFAULT 0 CHECK (available >= 0)
);
CREATE TABLE IF NOT EXISTS holds (
  id         TEXT PRIMARY KEY,
  status     TEXT NOT NULL CHECK (status IN ('held', 'paid', 'released')),
  session_id TEXT,
  client_key TEXT,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS holds_by_client ON holds (client_key, status, created_at);
CREATE TABLE IF NOT EXISTS hold_items (
  hold_id TEXT NOT NULL REFERENCES holds (id),
  sku     TEXT NOT NULL REFERENCES stock (sku),
  qty     INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (hold_id, sku)
);
INSERT OR IGNORE INTO stock (sku, available) VALUES
  ('five-pack', 0), ('starter-kit', 0), ('refill', 0),
  ('single-sandalwood', 0), ('single-rudraksha', 0), ('single-loban', 0),
  ('single-flora', 0), ('single-bliss', 0);
