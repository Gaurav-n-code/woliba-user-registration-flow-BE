'use strict';

/**
 * Lightweight HMAC-SHA256 signed tokens for authenticated user sessions.
 * Produces JWT-shaped tokens (header.payload.signature) without an external library.
 */

const crypto = require('crypto');
const { JWT_SECRET } = require('../config');

function b64url(buf) {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, '');
}

/** Sign a payload object and return a compact token string. */
function sign(payload) {
  const header = b64url(Buffer.from(JSON.stringify({ typ: 'JWT', alg: 'HS256' })));
  const body = b64url(Buffer.from(JSON.stringify({ ...payload, iat: Math.floor(Date.now() / 1000) })));
  const sig = b64url(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
  return `${header}.${body}.${sig}`;
}

/** Verify and decode a token. Returns payload or null on failure. */
function verify(token) {
  try {
    const [header, body, sig] = token.split('.');
    if (!header || !body || !sig) return null;
    const expected = b64url(crypto.createHmac('sha256', JWT_SECRET).update(`${header}.${body}`).digest());
    if (sig !== expected) return null;
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch (_) {
    return null;
  }
}

module.exports = { sign, verify };
