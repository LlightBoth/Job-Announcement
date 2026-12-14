const crypto = require('crypto');
const SECRET = process.env.AUTH_TOKEN_SECRET || (process.env.NODE_ENV === 'production' ? null : 'riverjobs-local-development-secret-change-me');
function sign(payload) {
  if (!SECRET) throw new Error('AUTH_TOKEN_SECRET must be configured in production.');
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const signature = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${signature}`;
}
function verify(token) {
  if (!SECRET || typeof token !== 'string') return null;
  const [body, signature] = token.split('.');
  if (!body || !signature) return null;
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest();
  let actual;
  try { actual = Buffer.from(signature, 'base64url'); } catch { return null; }
  if (actual.length !== expected.length || !crypto.timingSafeEqual(actual, expected)) return null;
  try {
    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!payload.email || !payload.exp || payload.exp < Math.floor(Date.now()/1000)) return null;
    return payload;
  } catch { return null; }
}
function createToken(user) {
  return sign({ email: user.email, exp: Math.floor(Date.now()/1000) + 60*60*24*7 });
}
module.exports = { createToken, verify };
