const jwt = require('jsonwebtoken');
const { randomUUID } = require('node:crypto');

function secret(name) {
  const value = process.env[name];
  if (!value || value.length < 32) throw new Error(name + ' must contain at least 32 characters');
  return value;
}
function validateAuthConfig() {
  if (secret('ACCESS_TOKEN_SECRET') === secret('REFRESH_TOKEN_SECRET')) {
    throw new Error('Access and refresh secrets must be different');
  }
  if (process.env.COOKIE_SAME_SITE === 'none' && process.env.NODE_ENV !== 'production') {
    throw new Error('SameSite=None requires HTTPS production cookies');
  }
}
function generateTokens(user) {
  return {
    accessToken: jwt.sign({ id: user.user_id, email: user.email, name: user.user_name, kind: 'access' },
      secret('ACCESS_TOKEN_SECRET'), { algorithm: 'HS256', expiresIn: '15m', jwtid: randomUUID() }),
    refreshToken: jwt.sign({ id: user.user_id, kind: 'refresh' },
      secret('REFRESH_TOKEN_SECRET'), { algorithm: 'HS256', expiresIn: '7d', jwtid: randomUUID() }),
  };
}
function verifyToken(token, kind) {
  const decoded = jwt.verify(token, secret(kind === 'access' ? 'ACCESS_TOKEN_SECRET' : 'REFRESH_TOKEN_SECRET'), { algorithms: ['HS256'] });
  if (decoded.kind !== kind || !Number.isSafeInteger(Number(decoded.id)) || Number(decoded.id) < 1) {
    throw new Error('Invalid token');
  }
  return decoded;
}
function cookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === 'production',
    sameSite: process.env.COOKIE_SAME_SITE === 'none' ? 'none' : 'lax', path: '/api/auth' };
}
module.exports = { validateAuthConfig, generateTokens, verifyToken, cookieOptions };
