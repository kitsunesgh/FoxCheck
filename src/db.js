import fs from 'node:fs';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const DEFAULT_DB_PATH = path.resolve(process.cwd(), 'data', 'foxcheck.sqlite');

export function openDatabase(dbPath = process.env.FOXCHECK_DB_PATH || DEFAULT_DB_PATH) {
  if (dbPath !== ':memory:') {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
  }
  const db = new DatabaseSync(dbPath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');

  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS players (
      username TEXT PRIMARY KEY,
      avatar TEXT,
      title TEXT,
      country TEXT,
      stats_json TEXT,
      last_synced_at INTEGER
    );

    CREATE TABLE IF NOT EXISTS games (
      id TEXT PRIMARY KEY,
      username TEXT NOT NULL,
      url TEXT,
      pgn TEXT NOT NULL,
      white_username TEXT,
      black_username TEXT,
      white_rating INTEGER,
      black_rating INTEGER,
      player_color TEXT,
      player_rating INTEGER,
      opponent_rating INTEGER,
      opponent_username TEXT,
      result TEXT,
      termination TEXT,
      time_class TEXT,
      time_control TEXT,
      end_time INTEGER,
      eco TEXT,
      eco_url TEXT,
      opening_name TEXT,
      move_count INTEGER,
      chesscom_accuracy REAL,
      analyzed INTEGER DEFAULT 0,
      player_accuracy REAL,
      player_acpl REAL,
      estimated_elo INTEGER,
      opening_elo INTEGER,
      middlegame_elo INTEGER,
      endgame_elo INTEGER,
      counts_json TEXT,
      moves_json TEXT,
      ai_summary_json TEXT,
      analyzed_at INTEGER
    );

    CREATE INDEX IF NOT EXISTS idx_games_username_endtime ON games(username, end_time DESC);
    CREATE INDEX IF NOT EXISTS idx_games_opening ON games(opening_name);

    CREATE TABLE IF NOT EXISTS reflections (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      game_id TEXT NOT NULL UNIQUE,
      perceived_mistake TEXT,
      missed_things TEXT,
      mood_tag TEXT,
      created_at INTEGER,
      updated_at INTEGER,
      FOREIGN KEY (game_id) REFERENCES games(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS activity_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      message TEXT NOT NULL,
      meta_json TEXT,
      created_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS variant_notes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      opening_name TEXT NOT NULL,
      eco TEXT,
      color TEXT,
      pgn_line TEXT NOT NULL,
      notes TEXT,
      mastered INTEGER DEFAULT 0,
      created_at INTEGER NOT NULL
    );
  `);

  return db;
}

export function getSetting(db, key, fallback = null) {
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

export function setSetting(db, key, value) {
  db.prepare(`
    INSERT INTO settings (key, value) VALUES (?, ?)
    ON CONFLICT(key) DO UPDATE SET value = excluded.value
  `).run(key, value === null || value === undefined ? '' : String(value));
}

export function getAllSettings(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const out = {};
  for (const r of rows) {
    out[r.key] = r.value;
  }
  return out;
}

export function logActivity(db, eventType, message, meta = null) {
  db.prepare(`
    INSERT INTO activity_logs (event_type, message, meta_json, created_at)
    VALUES (?, ?, ?, ?)
  `).run(eventType, message, meta ? JSON.stringify(meta) : null, Date.now());
}
