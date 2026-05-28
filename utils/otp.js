'use strict';

/**
 * In-memory OTP store.
 * Key:   registration token (encrypted email string)
 * Value: { otp, email, expiresAt, verified, used }
 *
 * NOTE: This is intentionally ephemeral — data is lost on server restart.
 *       Replace with Redis / DB for production.
 */

const { OTP_TTL_MS } = require('../config');

/** @type {Map<string, {otp: string, email: string, expiresAt: number, verified: boolean, used: boolean}>} */
const store = new Map();

/** Generate a cryptographically random 6-digit OTP string. */
function generateOTP() {
  const crypto = require('crypto');
  return String(crypto.randomInt(100000, 999999));
}

/**
 * Store an OTP record keyed by token.
 * Overwrites any previous record for the same token (re-send flow).
 */
function storeOTP(token, email, otp) {
  store.set(token, {
    otp,
    email,
    expiresAt: Date.now() + OTP_TTL_MS,
    verified: false,
    used: false,
  });
}

/** Retrieve the OTP record for a token, or null if not found. */
function getRecord(token) {
  return store.get(token) || null;
}

/** Mark a token's OTP as verified (OTP was correct). */
function markVerified(token) {
  const rec = store.get(token);
  if (rec) { rec.verified = true; store.set(token, rec); }
}

/** Mark a token as consumed (registration completed). */
function markUsed(token) {
  const rec = store.get(token);
  if (rec) { rec.used = true; store.set(token, rec); }
}

/** Returns true if the OTP record's TTL has elapsed. */
function isExpired(rec) {
  return Date.now() > rec.expiresAt;
}

/**
 * Simulate sending OTP email (logs to console in mock mode).
 * Replace the body with a real mail transport in production.
 */
function sendOTPEmail(email, otp) {
  console.log('\n┌─────────────────────────────────────┐');
  console.log(`│  [MOCK EMAIL] To: ${email}`);
  console.log(`│  Subject: Your Woliba OTP`);
  console.log(`│  OTP Code: ${otp}  (valid 10 min)`);
  console.log('└─────────────────────────────────────┘\n');
  return true; // simulate success
}

module.exports = { generateOTP, storeOTP, getRecord, markVerified, markUsed, isExpired, sendOTPEmail };
