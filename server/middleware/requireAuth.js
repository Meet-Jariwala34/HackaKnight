const { verifyToken } = require('../config/auth');
const db = require('../config/db');

module.exports = async function requireAuth(req, res, next) {
  const match = /^Bearer ([^\s]+)$/i.exec(req.get('authorization') || '');
  if (!match) return res.status(401).json({ error: 'Authentication required.' });
  let claim;
  try { claim = verifyToken(match[1], 'access'); }
  catch { return res.status(401).json({ error: 'Invalid or expired access token.' }); }
  try {
    const result = await db.query('SELECT user_id, user_name, email, current_skills, targeted_skills, resume_id, linkedin, github, refresh_token FROM User_table WHERE user_id = $1', [claim.id]);
    const user = result.rows[0];
    if (!user || !user.refresh_token) return res.status(401).json({ error: 'Session ended.' });
    req.user = user;
    next();
  } catch { return res.status(503).json({ error: 'Authentication service unavailable.' }); }
};
