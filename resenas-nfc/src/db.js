'use strict';
const { DatabaseSync } = require('node:sqlite');
const fs = require('fs');
const path = require('path');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS users (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  email       TEXT NOT NULL UNIQUE,
  name        TEXT,
  pass_hash   TEXT NOT NULL,
  is_admin    INTEGER NOT NULL DEFAULT 0,
  sess_ver    INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS businesses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id          INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name             TEXT NOT NULL,
  google_place_id  TEXT,
  review_url       TEXT,
  logo_url         TEXT,
  accent           TEXT NOT NULL DEFAULT '#1a73e8',
  timezone         TEXT NOT NULL DEFAULT 'Europe/Madrid',
  feedback_enabled INTEGER NOT NULL DEFAULT 1,
  notify_webhook   TEXT,
  baseline_reviews INTEGER,
  created_at       INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS batches (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  note       TEXT,
  product    TEXT NOT NULL DEFAULT 'card',
  size       INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);

-- Cada pegatina física = un "tag" con un código único grabado en el chip NFC y en el QR.
CREATE TABLE IF NOT EXISTS tags (
  code        TEXT PRIMARY KEY,
  pin         TEXT NOT NULL,
  batch_id    INTEGER REFERENCES batches(id),
  user_id     INTEGER REFERENCES users(id) ON DELETE SET NULL,
  business_id INTEGER REFERENCES businesses(id) ON DELETE SET NULL,
  label       TEXT,
  mode        TEXT NOT NULL DEFAULT 'review',   -- review | landing | url
  target_url  TEXT,
  active      INTEGER NOT NULL DEFAULT 1,
  created_at  INTEGER NOT NULL,
  claimed_at  INTEGER
);
CREATE INDEX IF NOT EXISTS tags_business ON tags(business_id);

-- Botones extra de la mini-web del negocio (Instagram, carta, WiFi, TripAdvisor...).
CREATE TABLE IF NOT EXISTS links (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  label       TEXT NOT NULL,
  url         TEXT NOT NULL,
  position    INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS scans (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL,
  business_id INTEGER,
  ts          INTEGER NOT NULL,
  source      TEXT NOT NULL,     -- nfc | qr | poster | link
  device      TEXT,
  os          TEXT,
  browser     TEXT,
  lang        TEXT,
  country     TEXT,
  visitor     TEXT               -- hash diario anónimo (sin IP almacenada)
);
CREATE INDEX IF NOT EXISTS scans_biz_ts ON scans(business_id, ts);
CREATE INDEX IF NOT EXISTS scans_code_ts ON scans(code, ts);

CREATE TABLE IF NOT EXISTS clicks (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  code        TEXT NOT NULL,
  business_id INTEGER,
  kind        TEXT NOT NULL,     -- review | link:<id>
  ts          INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS clicks_biz_ts ON clicks(business_id, ts);

CREATE TABLE IF NOT EXISTS feedback (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  code        TEXT,
  message     TEXT NOT NULL,
  contact     TEXT,
  lang        TEXT,
  ts          INTEGER NOT NULL
);
`;

function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  db.exec(SCHEMA);
  return db;
}

module.exports = { openDb };
