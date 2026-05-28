'use strict';

module.exports = {
  PORT: process.env.PORT || 4000,

  // AES-256-CBC secret — must be exactly 32 chars
  AES_SECRET: (process.env.AES_SECRET || 'woliba-aes-32-char-secret-key!!!').slice(0, 32).padEnd(32, '!'),

  // HMAC secret for auth tokens
  JWT_SECRET: process.env.JWT_SECRET || 'woliba-jwt-secret-key-change-me',

  // OTP validity window in milliseconds (10 minutes)
  OTP_TTL_MS: 10 * 60 * 1000,

  // CloudFront base URL for interest images
  CLOUDFRONT_BASE: 'https://d38xnw03cl4zf4.cloudfront.net',
};
