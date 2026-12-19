// Өгөгдлийн сангийн холболт, схем
const Database = require('better-sqlite3');
const path = require('path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  phone         TEXT,
  role          TEXT NOT NULL DEFAULT 'customer' CHECK (role IN ('customer','technician','admin')),
  account_type  TEXT NOT NULL DEFAULT 'individual' CHECK (account_type IN ('individual','organization')),
  org_name      TEXT,
  address       TEXT,
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS service_requests (
  id             INTEGER PRIMARY KEY AUTOINCREMENT,
  customer_id    INTEGER NOT NULL REFERENCES users(id),
  device_type    TEXT NOT NULL,
  brand          TEXT,
  issue_category TEXT NOT NULL CHECK (issue_category IN ('hardware','software','network','virus','data','other')),
  description    TEXT NOT NULL,
  service_mode   TEXT NOT NULL CHECK (service_mode IN ('onsite','dropoff','courier')),
  urgency        TEXT NOT NULL DEFAULT 'medium' CHECK (urgency IN ('low','medium','high','critical')),
  status         TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','quoted','accepted','scheduled','in_progress','completed','declined','cancelled')),
  technician_id  INTEGER REFERENCES users(id),
  appointment_at TEXT,
  priority_score INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at   TEXT
);

CREATE TABLE IF NOT EXISTS quotes (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id  INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  labour_cost INTEGER NOT NULL CHECK (labour_cost >= 0),
  parts_cost  INTEGER NOT NULL DEFAULT 0 CHECK (parts_cost >= 0),
  total       INTEGER NOT NULL,
  note        TEXT,
  status      TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','accepted','declined')),
  created_at  TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS parts (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  sku          TEXT NOT NULL UNIQUE,
  name         TEXT NOT NULL,
  category     TEXT NOT NULL,
  quantity     INTEGER NOT NULL DEFAULT 0 CHECK (quantity >= 0),
  min_quantity INTEGER NOT NULL DEFAULT 2 CHECK (min_quantity >= 0),
  unit_price   INTEGER NOT NULL DEFAULT 0 CHECK (unit_price >= 0),
  location     TEXT,
  updated_at   TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS request_parts (
  request_id INTEGER NOT NULL REFERENCES service_requests(id) ON DELETE CASCADE,
  part_id    INTEGER NOT NULL REFERENCES parts(id),
  qty        INTEGER NOT NULL CHECK (qty > 0),
  PRIMARY KEY (request_id, part_id)
);

CREATE TABLE IF NOT EXISTS kb_articles (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  title      TEXT NOT NULL,
  category   TEXT NOT NULL CHECK (category IN ('hardware','software','network')),
  symptoms   TEXT NOT NULL,
  steps      TEXT NOT NULL,
  difficulty TEXT NOT NULL DEFAULT 'easy' CHECK (difficulty IN ('easy','medium','hard')),
  views      INTEGER NOT NULL DEFAULT 0,
  helpful_yes INTEGER NOT NULL DEFAULT 0,
  helpful_no  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS diagnostic_nodes (
  id         INTEGER PRIMARY KEY,
  question   TEXT,
  yes_id     INTEGER REFERENCES diagnostic_nodes(id),
  no_id      INTEGER REFERENCES diagnostic_nodes(id),
  article_id INTEGER REFERENCES kb_articles(id),
  advice     TEXT
);

CREATE INDEX IF NOT EXISTS idx_req_customer ON service_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_req_status   ON service_requests(status);
CREATE INDEX IF NOT EXISTS idx_req_appt     ON service_requests(appointment_at);
`;

function open(file) {
  const db = new Database(file || process.env.DB_FILE || path.join(__dirname, '..', 'data', 'dern.db'));
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');
  db.exec(SCHEMA);
  // v2 шилжилт: хуучин өгөгдлийн санд шинэ багана нэмэх
  const cols = db.prepare('PRAGMA table_info(kb_articles)').all().map((c) => c.name);
  if (!cols.includes('helpful_yes')) db.exec('ALTER TABLE kb_articles ADD COLUMN helpful_yes INTEGER NOT NULL DEFAULT 0; ALTER TABLE kb_articles ADD COLUMN helpful_no INTEGER NOT NULL DEFAULT 0;');
  return db;
}

module.exports = { open, SCHEMA };
