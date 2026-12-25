import express from 'express';
import { getPublicUser, hashPassword, queryOne, runSql, verifyPassword } from '../db.js';
import {
  clearSessionCookie,
  createSession,
  deleteSession,
  setSessionCookie,
} from '../middleware.js';

const router = express.Router();

router.get('/me', (req, res) => {
  if (req.user) {
    return res.json({ authenticated: true, user: req.user, is_demo: false });
  }
  const demo = queryOne("SELECT * FROM users WHERE email = 'demo@sonora.app' LIMIT 1");
  return res.json({
    authenticated: false,
    user: getPublicUser(demo),
    is_demo: true,
  });
});

router.post('/register', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const displayName = String(req.body?.display_name || '').trim();
    const rawUsername = String(req.body?.username || email.split('@')[0] || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9_.-]/g, '');

    if (!email || !email.includes('@')) {
      return res.status(400).json({ error: 'Format email tidak valid.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ error: 'Password minimal 6 karakter.' });
    }
    if (!displayName) {
      return res.status(400).json({ error: 'Nama tampilan wajib diisi.' });
    }
    const existingEmail = queryOne('SELECT id FROM users WHERE email = ?', [email]);
    if (existingEmail) {
      return res.status(409).json({ error: 'Email sudah terdaftar.' });
    }

    let username = rawUsername || `user${Date.now()}`;
    const existingUser = queryOne('SELECT id FROM users WHERE username = ?', [username]);
    if (existingUser) {
      username = `${username}_${Math.floor(Math.random() * 900 + 100)}`;
    }

    const avatarNum = (Math.floor(Math.random() * 6) % 6) + 1;
    const passwordHash = hashPassword(password);
    const result = runSql(
      `INSERT INTO users (username, email, password_hash, display_name, avatar_url, role)
       VALUES (?, ?, ?, ?, ?, 'user')`,
      [username, email, passwordHash, displayName, `/media/covers/artist-${avatarNum}.svg`]
    );

    const newUser = queryOne('SELECT * FROM users WHERE id = ?', [result.lastInsertRowid]);
    const { token } = createSession(newUser.id);
    setSessionCookie(res, token);

    // Buat playlist sambutan otomatis untuk pengguna baru
    runSql(
      `INSERT INTO playlists (user_id, name, description, cover_url, accent_color, is_public)
       VALUES (?, ?, ?, ?, ?, 1)`,
      [
        newUser.id,
        'Playlist Pertamaku',
        'Kumpulan lagu favorit pilihanmu di Sonora.',
        '/media/covers/playlist-4.svg',
        '#1d4ed8',
      ]
    );

    return res.status(201).json({
      authenticated: true,
      user: getPublicUser(newUser),
      token,
    });
  } catch (err) {
    console.error('Register error:', err);
    return res.status(500).json({ error: 'Gagal mendaftarkan akun.' });
  }
});

router.post('/login', (req, res) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      return res.status(400).json({ error: 'Email dan password wajib diisi.' });
    }

    const user = queryOne('SELECT * FROM users WHERE email = ? OR username = ?', [email, email]);
    if (!user || !verifyPassword(password, user.password_hash)) {
      return res.status(401).json({ error: 'Email atau password salah.' });
    }

    const { token } = createSession(user.id);
    setSessionCookie(res, token);

    return res.json({
      authenticated: true,
      user: getPublicUser(user),
      token,
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Gagal masuk ke akun.' });
  }
});

router.post('/logout', (req, res) => {
  deleteSession(req.sessionToken);
  clearSessionCookie(res);
  return res.json({ ok: true });
});

export default router;
