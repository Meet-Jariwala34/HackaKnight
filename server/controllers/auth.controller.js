const bcrypt = require('bcryptjs');
const db = require('../config/db');
const { generateTokens, verifyToken, cookieOptions } = require('../config/auth');

function publicUser(user) {
  return { userId: user.user_id, name: user.user_name, email: user.email,
    currentSkills: user.current_skills || [], targetedSkills: user.targeted_skills || [],
    resumeId: user.resume_id, linkedIn: user.linkedin, github: user.github };
}
function sendSession(res, user, tokens, status) {
  res.clearCookie('refreshToken', { ...cookieOptions(), path: '/' });
  res.cookie('refreshToken', tokens.refreshToken, { ...cookieOptions(), maxAge: 7 * 86400000 });
  res.set('Cache-Control', 'no-store').status(status).json({ accessToken: tokens.accessToken, user: publicUser(user) });
}
exports.signup = async (req, res) => {
  const { name, email, password, address, contactNo, linkedIn, github } = req.body || {};
  if (typeof name !== 'string' || !name.trim() || name.length > 100 ||
      typeof email !== 'string' || email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) ||
      typeof password !== 'string' || password.length < 8 || Buffer.byteLength(password) > 72) {
    return res.status(400).json({ error: 'Valid name, email and password (8–72 bytes) required.' });
  }
  if ([address, contactNo, linkedIn, github].some(v => v != null && (typeof v !== 'string' || v.length > 500))) {
    return res.status(400).json({ error: 'Invalid profile fields.' });
  }
  let client;
  try {
    const hashed = await bcrypt.hash(password, 12);
    client = await db.pool.connect();
    await client.query('BEGIN');
    // Original schema uses manually allocated IDs; serialize allocation without altering tables.
    await client.query('LOCK TABLE User_table IN SHARE ROW EXCLUSIVE MODE');
    const normalizedEmail = email.trim().toLowerCase();
    const existing = await client.query('SELECT user_id FROM User_table WHERE LOWER(email) = $1', [normalizedEmail]);
    if (existing.rows.length) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'User with this email already exists.' });
    }
    const id = await client.query('SELECT COALESCE(MAX(user_id), 0) + 1 AS next_id FROM User_table');
    const { rows: [user] } = await client.query(
      'INSERT INTO User_table (user_id,user_name,email,password,address,contact_no,current_skills,targeted_skills,linkedin,github) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING user_id,user_name,email,current_skills,targeted_skills',
      [id.rows[0].next_id, name.trim(), normalizedEmail, hashed, address || null, contactNo || null, [], [], linkedIn || null, github || null]);
    const tokens = generateTokens(user);
    await client.query('UPDATE User_table SET refresh_token = $1 WHERE user_id = $2', [tokens.refreshToken, user.user_id]);
    await client.query('COMMIT');
    return sendSession(res, user, tokens, 201);
  } catch (error) {
    if (client) await client.query('ROLLBACK').catch(() => {});
    return res.status(503).json({ error: 'Registration service temporarily unavailable.' });
  } finally { client?.release(); }
};
exports.login = async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || email.length > 254 || !email.trim() || typeof password !== 'string' || Buffer.byteLength(password) > 72)
    return res.status(400).json({ error: 'Email and password required.' });
  try {
    const { rows } = await db.query('SELECT * FROM User_table WHERE LOWER(email) = $1', [email.trim().toLowerCase()]);
    const user = rows[0];
    if (rows.length !== 1 || !user || !await bcrypt.compare(password, user.password || ''))
      return res.status(401).json({ error: 'Invalid email or password.' });
    const tokens = generateTokens(user);
    await db.query('UPDATE User_table SET refresh_token = $1 WHERE user_id = $2', [tokens.refreshToken, user.user_id]);
    return sendSession(res, user, tokens, 200);
  } catch { return res.status(503).json({ error: 'Authentication service temporarily unavailable.' }); }
};
exports.refreshToken = async (req, res) => {
  const token = req.cookies.refreshToken;
  let decoded;
  try { decoded = verifyToken(token, 'refresh'); }
  catch { return res.status(401).json({ error: 'Invalid or expired session.' }); }
  try {
    const { rows: [user] } = await db.query('SELECT * FROM User_table WHERE user_id = $1 AND refresh_token = $2', [decoded.id, token]);
    if (!user) return res.status(401).json({ error: 'Invalid or expired session.' });
    const tokens = generateTokens(user);
    const result = await db.query('UPDATE User_table SET refresh_token = $1 WHERE user_id = $2 AND refresh_token = $3', [tokens.refreshToken, user.user_id, token]);
    if (!result.rowCount) return res.status(401).json({ error: 'Session already rotated.' });
    return sendSession(res, user, tokens, 200);
  } catch { return res.status(503).json({ error: 'Authentication service unavailable.' }); }
};
exports.me = (req, res) => res.set('Cache-Control', 'no-store').json({ user: publicUser(req.user) });
exports.logout = async (req, res) => {
  const token = req.cookies.refreshToken;
  try {
    if (token) {
      let decoded;
      try { decoded = verifyToken(token, 'refresh'); } catch { /* expired cookie */ }
      if (decoded) await db.query('UPDATE User_table SET refresh_token = NULL WHERE user_id = $1 AND refresh_token = $2', [decoded.id, token]);
    }
    res.clearCookie('refreshToken', cookieOptions());
    // Also remove the original root-path cookie from previous releases.
    res.clearCookie('refreshToken', { ...cookieOptions(), path: '/' });
    return res.json({ message: 'Logged out.' });
  } catch { return res.status(503).json({ error: 'Could not revoke session; retry logout.' }); }
};
