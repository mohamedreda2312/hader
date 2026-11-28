const crypto = require('crypto');

const COOKIE_NAME = 'hader_admin_session';
const SESSION_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours

function getSessionSecret() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.trim().length < 16) {
    return null;
  }
  return secret;
}

function constantTimeCompare(a, b) {
  const hashA = crypto.createHash('sha256').update(String(a)).digest();
  const hashB = crypto.createHash('sha256').update(String(b)).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function signToken(payloadBase64, secret) {
  return crypto
    .createHmac('sha256', secret)
    .update(payloadBase64)
    .digest('base64url');
}

function createSessionToken(secret) {
  const payload = {
    role: 'admin',
    exp: Date.now() + SESSION_TTL_MS
  };
  const payloadBase64 = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const signature = signToken(payloadBase64, secret);
  return `${payloadBase64}.${signature}`;
}

function verifySessionToken(token) {
  if (!token || typeof token !== 'string') {
    return false;
  }

  const secret = getSessionSecret();
  if (!secret) {
    return false;
  }

  const parts = token.split('.');
  if (parts.length !== 2) {
    return false;
  }

  const [payloadBase64, providedSig] = parts;
  if (!payloadBase64 || !providedSig) {
    return false;
  }

  const expectedSig = signToken(payloadBase64, secret);
  const providedBuf = Buffer.from(providedSig, 'utf8');
  const expectedBuf = Buffer.from(expectedSig, 'utf8');

  if (providedBuf.length !== expectedBuf.length) {
    return false;
  }

  if (!crypto.timingSafeEqual(providedBuf, expectedBuf)) {
    return false;
  }

  try {
    const payload = JSON.parse(Buffer.from(payloadBase64, 'base64url').toString('utf8'));
    return payload.role === 'admin' && typeof payload.exp === 'number' && payload.exp > Date.now();
  } catch {
    return false;
  }
}

function isAuthenticatedAdmin(req) {
  const token = req.cookies ? req.cookies[COOKIE_NAME] : null;
  return verifySessionToken(token);
}

function requireAdminApi(req, res, next) {
  if (!isAuthenticatedAdmin(req)) {
    return res.status(401).json({
      error: 'غير مصرح لك بالوصول. يرجى تسجيل الدخول كأدمن أولًا.'
    });
  }
  return next();
}

function getCookieOptions(req) {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim();
  const isSecure = req.secure || forwardedProto === 'https';
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: Boolean(isSecure),
    maxAge: SESSION_TTL_MS,
    path: '/'
  };
}

module.exports = {
  COOKIE_NAME,
  constantTimeCompare,
  createSessionToken,
  getCookieOptions,
  getSessionSecret,
  isAuthenticatedAdmin,
  requireAdminApi
};
