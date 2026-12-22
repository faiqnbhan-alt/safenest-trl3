import "server-only";
import { createHash } from "node:crypto";
import { mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { DatabaseSync } from "node:sqlite";

/**
 * Local SQLite store. It never holds message text: only scores, topics and hand-off choices,
 * linked to a hash of the random on-device token.
 */
const SCHEMA = `
  PRAGMA journal_mode = WAL;
  PRAGMA secure_delete = ON;
  CREATE TABLE IF NOT EXISTS scores (
    id INTEGER PRIMARY KEY, owner TEXT NOT NULL, day TEXT NOT NULL, mood TEXT NOT NULL,
    topics TEXT NOT NULL, risk REAL NOT NULL, confidence REAL NOT NULL, crisis INTEGER NOT NULL
  );
  CREATE INDEX IF NOT EXISTS scores_owner ON scores (owner, day);
  CREATE TABLE IF NOT EXISTS handoffs (
    id INTEGER PRIMARY KEY, owner TEXT NOT NULL, at INTEGER NOT NULL,
    decision TEXT NOT NULL CHECK (decision IN ('accepted', 'declined')), case_code TEXT
  );
  CREATE INDEX IF NOT EXISTS handoffs_owner ON handoffs (owner, at);
  CREATE TABLE IF NOT EXISTS live_usage (id INTEGER PRIMARY KEY CHECK (id = 1), calls INTEGER NOT NULL);
  INSERT OR IGNORE INTO live_usage (id, calls) VALUES (1, 0);
`;

const cache = globalThis as unknown as { safenestDb?: DatabaseSync };

export function openDb(path: string): DatabaseSync {
  if (path !== ":memory:") mkdirSync(dirname(resolve(path)), { recursive: true });
  // Waits briefly when another process is writing. Without this, a busy file loses the score at once.
  const db = new DatabaseSync(path, { timeout: 2000 });
  db.exec(SCHEMA);
  return db;
}

export const getDb = () => (cache.safenestDb ??= openDb(process.env.SAFENEST_DB || "data/safenest.db"));

export const ownerOf = (token: string) => createHash("sha256").update(token).digest("hex");
