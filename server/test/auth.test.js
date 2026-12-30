const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const auth = require('../config/auth');
process.env.ACCESS_TOKEN_SECRET = 'test-only-access-key-'.repeat(3);
process.env.REFRESH_TOKEN_SECRET = 'test-only-refresh-key-'.repeat(3);
const user = { user_id: 42, user_name: 'Test', email: 'test@example.invalid' };
test('tokens are typed and independently signed', () => {
  const tokens = auth.generateTokens(user);
  assert.equal(auth.verifyToken(tokens.accessToken, 'access').id, 42);
  assert.equal(auth.verifyToken(tokens.refreshToken, 'refresh').id, 42);
  assert.throws(() => auth.verifyToken(tokens.refreshToken, 'access'));
  assert.throws(() => auth.verifyToken(tokens.accessToken, 'refresh'));
});
test('tokens rotate uniquely even in the same second', () => {
  assert.notEqual(auth.generateTokens(user).refreshToken, auth.generateTokens(user).refreshToken);
});
test('expired and tampered tokens are rejected', () => {
  const expired = jwt.sign({id: 42, kind:'access'}, process.env.ACCESS_TOKEN_SECRET, {expiresIn: -1});
  assert.throws(() => auth.verifyToken(expired, 'access'));
  assert.throws(() => auth.verifyToken(auth.generateTokens(user).accessToken + 'x', 'access'));
});
test('configuration fails closed without a strong independent secret', () => {
  const original = process.env.ACCESS_TOKEN_SECRET;
  try {
    process.env.ACCESS_TOKEN_SECRET = 'weak';
    assert.throws(auth.validateAuthConfig);
    process.env.ACCESS_TOKEN_SECRET = process.env.REFRESH_TOKEN_SECRET;
    assert.throws(auth.validateAuthConfig);
  } finally { process.env.ACCESS_TOKEN_SECRET = original; }
  assert.doesNotThrow(auth.validateAuthConfig);
});
test('cookie flags support local and HTTPS deployment', () => {
  const before = process.env.NODE_ENV, same = process.env.COOKIE_SAME_SITE;
  try {
    process.env.NODE_ENV = 'production'; process.env.COOKIE_SAME_SITE = 'none';
    assert.deepEqual(auth.cookieOptions(), {httpOnly:true, secure:true, sameSite:'none', path:'/api/auth'});
    process.env.NODE_ENV = 'development'; delete process.env.COOKIE_SAME_SITE;
    assert.equal(auth.cookieOptions().secure, false);
    assert.equal(auth.cookieOptions().sameSite, 'lax');
  } finally { if(before === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV=before; if(same===undefined)delete process.env.COOKIE_SAME_SITE;else process.env.COOKIE_SAME_SITE=same; }
});
