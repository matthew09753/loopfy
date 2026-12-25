import crypto from 'node:crypto';
import { getDemoUserId, getPublicUser, queryOne, runSql } from './db.js';

export const SESSION_COOKIE = 'sonora_session';

export function parseCookies(cookieHeader) {
  const map = {};
  if (!cookieHeader) return map;
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    map[key] = decodeURIComponent(val);
  }
  return map;
}

export function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 24 * 14).toISOString(); // 14 hari
  runSql('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', [
    token,
    userId,
    expiresAt,
  ]);
  return { token, expiresAt };
}

export function deleteSession(token) {
  if (!token) return;
  runSql('DELETE FROM sessions WHERE token = ?', [token]);
}

export function setSessionCookie(res, token) {
  const maxAge = 60 * 60 * 24 * 14;
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${maxAge}`
  );
}

export function clearSessionCookie(res) {
  res.setHeader(
    'Set-Cookie',
    `${SESSION_COOKIE}=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0`
  );
}

export function attachAuth(req, _res, next) {
  const cookies = parseCookies(req.headers.cookie);
  const authHeader = req.headers.authorization;
  let token = cookies[SESSION_COOKIE] || null;
  if (!token && authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.slice(7).trim();
  }

  req.sessionToken = token;
  req.user = null;

  if (token) {
    const session = queryOne(
      `SELECT s.token, s.expires_at, u.*
       FROM sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token = ?`,
      [token]
    );
    if (session && new Date(session.expires_at).getTime() > Date.now()) {
      req.user = getPublicUser(session);
    } else if (session) {
      deleteSession(token);
    }
  }

  // Fallback demo user agar pengguna bisa langsung mencoba fitur penuh tanpa hambatan
  req.effectiveUserId = req.user ? req.user.id : getDemoUserId();
  req.isDemoFallback = !req.user;
  next();
}
