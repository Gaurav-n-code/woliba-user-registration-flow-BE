'use strict';

const express = require('express');
const cors    = require('cors');
const { PORT } = require('./config');

const authRoutes     = require('./routes/auth');
const wellnessRoutes = require('./routes/wellness');

const app = express();

/* ── CORS ───────────────────────────────────────────────────────── */
app.use(cors({
  origin: '*',
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'Accept', 'Origin', 'Referer'],
}));

/* ── Body parser (10 MB — allows base64 profile images) ─────────── */
app.use(express.json({ limit: '10mb' }));

/* ── Request logger ─────────────────────────────────────────────── */
app.use((req, _res, next) => {
  const ts = new Date().toISOString().replace('T', ' ').slice(0, 19);
  console.log(`[${ts}] ${req.method} ${req.url}`);
  next();
});

/* ── Routes ─────────────────────────────────────────────────────── */
app.use('/v1', authRoutes);
app.use('/v1', wellnessRoutes);

/* ── Health check ───────────────────────────────────────────────── */
app.get('/health', (_req, res) => res.json({ status: 'ok', service: 'woliba-mock-backend' }));

/* ── 404 handler ────────────────────────────────────────────────── */
app.use((_req, res) => {
  res.status(404).json({ status: false, error: 'Endpoint not found.' });
});

/* ── Global error handler ───────────────────────────────────────── */
// eslint-disable-next-line no-unused-vars
app.use((err, _req, res, _next) => {
  console.error('Unhandled error:', err);
  res.status(500).json({ status: false, error: 'Something went wrong', code: -500 });
});

/* ── Start ──────────────────────────────────────────────────────── */
app.listen(PORT, () => {
  console.log('\n🚀 Woliba Mock Backend');
  console.log(`   URL  : http://localhost:${PORT}`);
  console.log(`   Base : http://localhost:${PORT}/v1\n`);
  console.log('   Endpoints:');
  console.log('   POST /v1/verify-by-company-name-and-password');
  console.log('   POST /v1/save-user-details-and-send-otp');
  console.log('   POST /v1/verify-otp-for-user-registration');
  console.log('   POST /v1/send-otp-for-user-registration');
  console.log('   POST /v1/user-registration');
  console.log('   GET  /v1/viewWellnessInterest');
  console.log('   GET  /v1/get-wellbeing-pillars/:language_id?');
  console.log('   GET  /health\n');
});
