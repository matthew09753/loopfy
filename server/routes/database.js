import express from 'express';
import fs from 'node:fs';
import { DB_PATH, queryAll, queryOne, SCHEMA_PATH } from '../db.js';

const router = express.Router();

const SAFE_TABLES = new Set([
  'users',
  'artists',
  'albums',
  'tracks',
  'playlists',
  'playlist_tracks',
  'liked_tracks',
  'play_history',
  'followed_artists',
  'sessions',
]);

router.get('/db/overview', (_req, res) => {
  const tableRows = queryAll(
    "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name"
  );

  const tables = tableRows.map((row) => {
    const name = row.name;
    const cnt = queryOne(`SELECT COUNT(*) AS cnt FROM "${name}"`);
    const columns = queryAll(`PRAGMA table_info("${name}")`).map((c) => ({
      name: c.name,
      type: c.type,
      notnull: Boolean(c.notnull),
      pk: Boolean(c.pk),
    }));
    return { name, row_count: Number(cnt?.cnt || 0), columns };
  });

  const fileSizeBytes = fs.existsSync(DB_PATH) ? fs.statSync(DB_PATH).size : 0;
  const schemaSql = fs.existsSync(SCHEMA_PATH) ? fs.readFileSync(SCHEMA_PATH, 'utf-8') : '';

  res.json({
    engine: 'SQLite 3 (sql.js WASM)',
    db_path: DB_PATH,
    file_size_bytes: fileSizeBytes,
    table_count: tables.length,
    tables,
    schema_sql: schemaSql,
  });
});

router.get('/db/table/:name', (req, res) => {
  const name = String(req.params.name || '').trim();
  if (!SAFE_TABLES.has(name)) {
    return res.status(400).json({ error: 'Nama tabel tidak valid.' });
  }

  const columns = queryAll(`PRAGMA table_info("${name}")`).map((c) => c.name);
  // Jangan tampilkan password_hash atau token sesi secara penuh demi keamanan
  const rows = queryAll(`SELECT * FROM "${name}" LIMIT 100`).map((row) => {
    const copy = { ...row };
    if (name === 'users' && copy.password_hash) {
      copy.password_hash = '[scrypt-hash-tersimpan]';
    }
    if (name === 'sessions' && copy.token) {
      copy.token = `${String(copy.token).slice(0, 10)}...`;
    }
    return copy;
  });

  res.json({ name, columns, rows });
});

export default router;
