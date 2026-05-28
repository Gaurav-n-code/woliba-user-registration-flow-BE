'use strict';

/**
 * AES-256-CBC symmetric encryption / decryption.
 * Used for opaque registration tokens (per API spec: "Token encryption using AES").
 */

const crypto = require('crypto');
const { AES_SECRET } = require('../config');

const ALGO = 'aes-256-cbc';
const IV_LEN = 16; // bytes

/**
 * Encrypt a plaintext string → base64 token.
 * Format: base64( hex(iv) + ":" + hex(ciphertext) )
 */
function encrypt(plaintext) {
  const iv = crypto.randomBytes(IV_LEN);
  const key = Buffer.from(AES_SECRET, 'utf8');
  const cipher = crypto.createCipheriv(ALGO, key, iv);
  let enc = cipher.update(plaintext, 'utf8', 'hex');
  enc += cipher.final('hex');
  return Buffer.from(iv.toString('hex') + ':' + enc).toString('base64');
}

/**
 * Decrypt a base64 token → original plaintext, or null on failure.
 */
function decrypt(token) {
  try {
    const raw = Buffer.from(token, 'base64').toString('utf8');
    const colonIdx = raw.indexOf(':');
    if (colonIdx === -1) return null;
    const iv = Buffer.from(raw.slice(0, colonIdx), 'hex');
    const encHex = raw.slice(colonIdx + 1);
    const key = Buffer.from(AES_SECRET, 'utf8');
    const decipher = crypto.createDecipheriv(ALGO, key, iv);
    let dec = decipher.update(encHex, 'hex', 'utf8');
    dec += decipher.final('utf8');
    return dec;
  } catch (_) {
    return null;
  }
}

module.exports = { encrypt, decrypt };
