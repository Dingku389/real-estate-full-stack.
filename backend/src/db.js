import fs from 'node:fs'
import path from 'node:path'
import { config } from './config.js'

// SQLite comes built into Node (>= 22.13), so there is nothing native to compile or download.
// Node labels the module "experimental" and prints a one-time notice; hide just that notice.
const emit = process.emitWarning
process.emitWarning = (w, ...a) => (String(w?.message ?? w).includes('SQLite') ? undefined : emit.call(process, w, ...a))
const { DatabaseSync } = await import('node:sqlite')
process.emitWarning = emit

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true })
fs.mkdirSync(config.uploadDir, { recursive: true })

export const db = new DatabaseSync(config.dbPath)
db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

/** Runs fn inside a transaction (rolls back if it throws). */
export function transaction(fn) {
  db.exec('BEGIN')
  try { const r = fn(); db.exec('COMMIT'); return r } catch (e) { db.exec('ROLLBACK'); throw e }
}

db.exec(`
CREATE TABLE IF NOT EXISTS admin_users (
  id            TEXT PRIMARY KEY,
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS properties (
  id            TEXT PRIMARY KEY,
  slug          TEXT NOT NULL UNIQUE,
  title         TEXT NOT NULL,
  description   TEXT NOT NULL DEFAULT '',
  price         INTEGER NOT NULL CHECK (price >= 0),
  location      TEXT NOT NULL,
  property_type TEXT NOT NULL CHECK (property_type IN ('Villa','Apartment','Penthouse','Townhouse','Commercial')),
  listing_type  TEXT NOT NULL CHECK (listing_type IN ('buy','rent')),
  bedrooms      INTEGER NOT NULL DEFAULT 0 CHECK (bedrooms >= 0),
  bathrooms     INTEGER NOT NULL DEFAULT 0 CHECK (bathrooms >= 0),
  area          INTEGER NOT NULL DEFAULT 0 CHECK (area >= 0),
  images        TEXT NOT NULL DEFAULT '[]',   -- JSON array of URLs, first is the cover
  features      TEXT NOT NULL DEFAULT '[]',   -- JSON array of strings
  status        TEXT NOT NULL DEFAULT 'Available' CHECK (status IN ('Available','Under offer','Sold')),
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_properties_filters ON properties (listing_type, property_type, location, price);

CREATE TABLE IF NOT EXISTS testimonials (
  id TEXT PRIMARY KEY, quote TEXT NOT NULL, name TEXT NOT NULL, context TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS services (
  id TEXT PRIMARY KEY, title TEXT NOT NULL, description TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS areas (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, blurb TEXT NOT NULL, listings INTEGER NOT NULL DEFAULT 0, image TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS enquiries (
  id          TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  email       TEXT NOT NULL,
  phone       TEXT,
  message     TEXT NOT NULL,
  property_id TEXT,
  status      TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','handled')),
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries (created_at);

-- "Sell your property" submissions (POST /listings)
CREATE TABLE IF NOT EXISTS listing_submissions (
  id            TEXT PRIMARY KEY,
  owner_name    TEXT NOT NULL,
  email         TEXT NOT NULL,
  address       TEXT NOT NULL,
  property_type TEXT NOT NULL,
  notes         TEXT,
  created_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

CREATE TABLE IF NOT EXISTS settings (
  key   TEXT PRIMARY KEY,
  value TEXT NOT NULL            -- JSON
);
`)

export const parseJson = (s, fallback) => { try { return JSON.parse(s) } catch { return fallback } }
