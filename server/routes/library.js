import express from 'express';
import { queryAll, queryOne, runSql } from '../db.js';

const router = express.Router();

const TRACK_SELECT = `
  SELECT t.*, a.name AS artist_name, a.avatar_url AS artist_avatar, a.verified AS artist_verified,
         al.title AS album_title, al.release_year AS album_year, al.accent_color AS album_accent
  FROM tracks t
  JOIN artists a ON a.id = t.artist_id
  LEFT JOIN albums al ON al.id = t.album_id
`;

function enrichTracks(tracks, userId) {
  if (!tracks.length) return [];
  const likedRows = queryAll('SELECT track_id FROM liked_tracks WHERE user_id = ?', [userId]);
  const likedSet = new Set(likedRows.map((r) => Number(r.track_id)));
  return tracks.map((t) => ({
    ...t,
    id: Number(t.id),
    album_id: t.album_id ? Number(t.album_id) : null,
    artist_id: Number(t.artist_id),
    duration_sec: Number(t.duration_sec),
    play_count: Number(t.play_count),
    is_liked: likedSet.has(Number(t.id)),
  }));
}

// Sidebar Library summary
router.get('/library', (req, res) => {
  const userId = req.effectiveUserId;

  const playlists = queryAll(
    `SELECT p.*, u.display_name AS owner_name,
            (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id) AS track_count
     FROM playlists p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = ? OR p.is_featured = 1
     ORDER BY (p.user_id = ?) DESC, p.updated_at DESC`,
    [userId, userId]
  );

  const likedCountRow = queryOne(
    'SELECT COUNT(*) AS cnt FROM liked_tracks WHERE user_id = ?',
    [userId]
  );

  const followedArtists = queryAll(
    `SELECT a.*, fa.followed_at
     FROM followed_artists fa
     JOIN artists a ON a.id = fa.artist_id
     WHERE fa.user_id = ?
     ORDER BY fa.followed_at DESC`,
    [userId]
  );

  const albums = queryAll(
    `SELECT al.*, a.name AS artist_name,
            (SELECT COUNT(*) FROM tracks t WHERE t.album_id = al.id) AS track_count
     FROM albums al
     JOIN artists a ON a.id = al.artist_id
     ORDER BY al.id ASC`
  );

  res.json({
    liked_count: Number(likedCountRow?.cnt || 0),
    playlists,
    followed_artists: followedArtists,
    albums,
  });
});

// Liked tracks
router.get('/likes', (req, res) => {
  const userId = req.effectiveUserId;
  const rows = queryAll(
    `${TRACK_SELECT}
     JOIN liked_tracks lt ON lt.track_id = t.id
     WHERE lt.user_id = ?
     ORDER BY lt.liked_at DESC`,
    [userId]
  );
  res.json({ tracks: enrichTracks(rows, userId) });
});

router.post('/tracks/:id/like', (req, res) => {
  const userId = req.effectiveUserId;
  const trackId = Number(req.params.id);
  const track = queryOne('SELECT id FROM tracks WHERE id = ?', [trackId]);
  if (!track) return res.status(404).json({ error: 'Lagu tidak ditemukan.' });

  runSql(
    'INSERT OR IGNORE INTO liked_tracks (user_id, track_id) VALUES (?, ?)',
    [userId, trackId]
  );
  const cnt = queryOne('SELECT COUNT(*) AS cnt FROM liked_tracks WHERE user_id = ?', [userId]);
  res.json({ liked: true, liked_count: Number(cnt?.cnt || 0) });
});

router.delete('/tracks/:id/like', (req, res) => {
  const userId = req.effectiveUserId;
  const trackId = Number(req.params.id);
  runSql('DELETE FROM liked_tracks WHERE user_id = ? AND track_id = ?', [userId, trackId]);
  const cnt = queryOne('SELECT COUNT(*) AS cnt FROM liked_tracks WHERE user_id = ?', [userId]);
  res.json({ liked: false, liked_count: Number(cnt?.cnt || 0) });
});

// Follow artist
router.post('/artists/:id/follow', (req, res) => {
  const userId = req.effectiveUserId;
  const artistId = Number(req.params.id);
  const artist = queryOne('SELECT id FROM artists WHERE id = ?', [artistId]);
  if (!artist) return res.status(404).json({ error: 'Artis tidak ditemukan.' });
  runSql('INSERT OR IGNORE INTO followed_artists (user_id, artist_id) VALUES (?, ?)', [
    userId,
    artistId,
  ]);
  res.json({ followed: true });
});

router.delete('/artists/:id/follow', (req, res) => {
  const userId = req.effectiveUserId;
  const artistId = Number(req.params.id);
  runSql('DELETE FROM followed_artists WHERE user_id = ? AND artist_id = ?', [userId, artistId]);
  res.json({ followed: false });
});

// History
router.get('/history', (req, res) => {
  const userId = req.effectiveUserId;
  const rows = queryAll(
    `SELECT t.*, a.name AS artist_name, a.avatar_url AS artist_avatar, a.verified AS artist_verified,
            al.title AS album_title, al.release_year AS album_year, al.accent_color AS album_accent,
            ph.played_at, ph.id AS history_id
     FROM play_history ph
     JOIN tracks t ON t.id = ph.track_id
     JOIN artists a ON a.id = t.artist_id
     LEFT JOIN albums al ON al.id = t.album_id
     WHERE ph.user_id = ?
     ORDER BY ph.played_at DESC
     LIMIT 30`,
    [userId]
  );
  res.json({ tracks: enrichTracks(rows, userId) });
});

// Playlists CRUD
router.get('/playlists', (req, res) => {
  const userId = req.effectiveUserId;
  const playlists = queryAll(
    `SELECT p.*, u.display_name AS owner_name,
            (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id) AS track_count
     FROM playlists p
     JOIN users u ON u.id = p.user_id
     WHERE p.user_id = ? OR p.is_public = 1
     ORDER BY (p.user_id = ?) DESC, p.updated_at DESC`,
    [userId, userId]
  );
  res.json({ playlists });
});

router.get('/playlists/:id', (req, res) => {
  const userId = req.effectiveUserId;
  const id = Number(req.params.id);
  const playlist = queryOne(
    `SELECT p.*, u.display_name AS owner_name
     FROM playlists p
     JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`,
    [id]
  );
  if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan.' });

  const tracks = queryAll(
    `${TRACK_SELECT}
     JOIN playlist_tracks pt ON pt.track_id = t.id
     WHERE pt.playlist_id = ?
     ORDER BY pt.position ASC, pt.added_at ASC`,
    [id]
  );

  res.json({
    playlist: { ...playlist, is_owner: Number(playlist.user_id) === Number(userId) },
    tracks: enrichTracks(tracks, userId),
  });
});

router.post('/playlists', (req, res) => {
  const userId = req.effectiveUserId;
  const name = String(req.body?.name || '').trim() || 'Playlist Baru';
  const description = String(req.body?.description || '').trim();
  const isPublic = req.body?.is_public === false ? 0 : 1;

  const palettes = [
    { cover: '/media/covers/playlist-1.svg', color: '#1b4332' },
    { cover: '/media/covers/playlist-2.svg', color: '#581c87' },
    { cover: '/media/covers/playlist-3.svg', color: '#9a3412' },
    { cover: '/media/covers/playlist-4.svg', color: '#1d4ed8' },
  ];
  const pick = palettes[Math.floor(Math.random() * palettes.length)];

  const result = runSql(
    `INSERT INTO playlists (user_id, name, description, cover_url, accent_color, is_public, is_featured)
     VALUES (?, ?, ?, ?, ?, ?, 0)`,
    [userId, name, description, pick.cover, pick.color, isPublic]
  );

  const created = queryOne(
    `SELECT p.*, u.display_name AS owner_name, 0 AS track_count
     FROM playlists p
     JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`,
    [result.lastInsertRowid]
  );
  res.status(201).json({ playlist: created });
});

router.patch('/playlists/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT * FROM playlists WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Playlist tidak ditemukan.' });

  const name = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
  const description =
    req.body?.description !== undefined ? String(req.body.description).trim() : existing.description;
  const isPublic =
    req.body?.is_public !== undefined ? (req.body.is_public ? 1 : 0) : existing.is_public;

  if (!name) return res.status(400).json({ error: 'Nama playlist tidak boleh kosong.' });

  runSql(
    `UPDATE playlists SET name = ?, description = ?, is_public = ?, updated_at = datetime('now') WHERE id = ?`,
    [name, description, isPublic, id]
  );
  const updated = queryOne(
    `SELECT p.*, u.display_name AS owner_name,
            (SELECT COUNT(*) FROM playlist_tracks pt WHERE pt.playlist_id = p.id) AS track_count
     FROM playlists p
     JOIN users u ON u.id = p.user_id
     WHERE p.id = ?`,
    [id]
  );
  res.json({ playlist: updated });
});

router.delete('/playlists/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT id FROM playlists WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Playlist tidak ditemukan.' });
  runSql('DELETE FROM playlists WHERE id = ?', [id]);
  res.json({ ok: true });
});

router.post('/playlists/:id/tracks', (req, res) => {
  const playlistId = Number(req.params.id);
  const trackId = Number(req.body?.track_id);
  const playlist = queryOne('SELECT id FROM playlists WHERE id = ?', [playlistId]);
  if (!playlist) return res.status(404).json({ error: 'Playlist tidak ditemukan.' });
  const track = queryOne('SELECT id FROM tracks WHERE id = ?', [trackId]);
  if (!track) return res.status(404).json({ error: 'Lagu tidak ditemukan.' });

  const already = queryOne(
    'SELECT 1 AS ok FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?',
    [playlistId, trackId]
  );
  if (already) {
    return res.json({ ok: true, already_exists: true });
  }

  const maxPosRow = queryOne(
    'SELECT COALESCE(MAX(position), 0) AS m FROM playlist_tracks WHERE playlist_id = ?',
    [playlistId]
  );
  runSql(
    'INSERT INTO playlist_tracks (playlist_id, track_id, position) VALUES (?, ?, ?)',
    [playlistId, trackId, Number(maxPosRow?.m || 0) + 1]
  );
  runSql("UPDATE playlists SET updated_at = datetime('now') WHERE id = ?", [playlistId]);
  res.status(201).json({ ok: true, already_exists: false });
});

router.delete('/playlists/:id/tracks/:trackId', (req, res) => {
  const playlistId = Number(req.params.id);
  const trackId = Number(req.params.trackId);
  runSql('DELETE FROM playlist_tracks WHERE playlist_id = ? AND track_id = ?', [
    playlistId,
    trackId,
  ]);
  runSql("UPDATE playlists SET updated_at = datetime('now') WHERE id = ?", [playlistId]);
  res.json({ ok: true });
});

router.put('/playlists/:id/reorder', (req, res) => {
  const playlistId = Number(req.params.id);
  const trackIds = Array.isArray(req.body?.track_ids) ? req.body.track_ids : [];
  trackIds.forEach((tid, idx) => {
    runSql(
      'UPDATE playlist_tracks SET position = ? WHERE playlist_id = ? AND track_id = ?',
      [idx + 1, playlistId, Number(tid)]
    );
  });
  runSql("UPDATE playlists SET updated_at = datetime('now') WHERE id = ?", [playlistId]);
  res.json({ ok: true });
});

export default router;
