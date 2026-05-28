'use strict';

/**
 * End-to-end test of the full registration flow.
 * Run with: node test/flow.test.js
 */

const http = require('http');

const BASE = 'http://localhost:4000/v1';
let passCount = 0;
let failCount = 0;

function post(path, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const url = new URL(BASE + path);
    const options = {
      hostname: url.hostname,
      port: url.port,
      path: url.pathname,
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) },
    };
    const req = http.request(options, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    });
    req.on('error', reject);
    req.write(data);
    req.end();
  });
}

function get(path) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE + path);
    http.get({ hostname: url.hostname, port: url.port, path: url.pathname }, (res) => {
      let raw = '';
      res.on('data', (c) => { raw += c; });
      res.on('end', () => resolve({ status: res.statusCode, body: JSON.parse(raw) }));
    }).on('error', reject);
  });
}

function assert(label, condition, detail = '') {
  if (condition) {
    console.log(`  ✅ ${label}`);
    passCount++;
  } else {
    console.log(`  ❌ ${label}${detail ? ' — ' + detail : ''}`);
    failCount++;
  }
}

// Patch otp store so we can read the OTP back in tests
const otpUtils = require('../utils/otp');
const originalStore = otpUtils.storeOTP;
let lastOTP = null;
otpUtils.storeOTP = (token, email, otp) => {
  lastOTP = otp;
  return originalStore(token, email, otp);
};

async function run() {
  // Start the server inline (requires the server process not already running)
  require('../server'); // starts listening
  await new Promise((r) => setTimeout(r, 300)); // brief settle

  console.log('\n══════════════════════════════════════');
  console.log('  Woliba Mock API — E2E Flow Tests');
  console.log('══════════════════════════════════════\n');

  /* ── 1. Verify Company ────────────────────────────────────── */
  console.log('1. verify-by-company-name-and-password');
  {
    const ok = await post('/verify-by-company-name-and-password', { company_name: 'woliba', password: 'Woliba@123!' });
    assert('200 + success', ok.status === 200 && ok.body.status === 'success');
    assert('Returns company array', Array.isArray(ok.body.data) && ok.body.data.length > 0);
    assert('No password in response', ok.body.data[0].password === undefined);

    const bad = await post('/verify-by-company-name-and-password', { company_name: 'woliba', password: 'wrong' });
    assert('401 on bad credentials', bad.status === 401);
  }

  /* ── 2. Save user + Send OTP ──────────────────────────────── */
  console.log('\n2. save-user-details-and-send-otp');
  let token;
  {
    const r = await post('/save-user-details-and-send-otp', {
      company_id: 1, mail: 'john.doe@woliba.io', fname: 'John', lname: 'Doe',
    });
    assert('200 + success', r.status === 200 && r.body.status === 'success');
    assert('Returns token', typeof r.body.data?.token === 'string' && r.body.data.token.length > 0);
    token = r.body.data.token;

    const missing = await post('/save-user-details-and-send-otp', { company_id: 1 });
    assert('400 on missing fields', missing.status === 400);

    const badEmail = await post('/save-user-details-and-send-otp', {
      company_id: 1, mail: 'not-an-email', fname: 'A', lname: 'B',
    });
    assert('400 on invalid email', badEmail.status === 400);
  }

  const otp = lastOTP;
  console.log(`   OTP for test: ${otp}`);

  /* ── 3. Verify OTP ────────────────────────────────────────── */
  console.log('\n3. verify-otp-for-user-registration');
  {
    const wrong = await post('/verify-otp-for-user-registration', { otp: '000000', token });
    assert('Rejects wrong OTP (-419)', wrong.status === 400 && wrong.body.code === -419);

    const ok = await post('/verify-otp-for-user-registration', { otp, token });
    assert('200 + verified', ok.status === 200 && ok.body.status === true);
    assert('Success message', ok.body.data === 'OTP verified successfully!');
  }

  /* ── 7. Complete Registration ─────────────────────────────── */
  console.log('\n4. user-registration');
  {
    const partial = await post('/user-registration', { fname: 'John', token });
    assert('400 on missing fields', partial.status === 400);

    const badPillars = await post('/user-registration', {
      fname: 'John', lname: 'Doe', password: 'secure123',
      time_zone: 'America/New_York', token,
      areas_of_interest: [1, 2], wellbeing_pillars: [1, 2], // only 2
      accepted_privacy_policy: true, birthday: '1990-01-15', phone_number: '+1234567890',
    });
    assert('400 when wellbeing_pillars ≠ 3', badPillars.status === 400);

    const ok = await post('/user-registration', {
      fname: 'John', lname: 'Doe', password: 'secure123',
      time_zone: 'America/New_York', token,
      areas_of_interest: [1, 2, 3], wellbeing_pillars: [1, 2, 3],
      accepted_privacy_policy: true, birthday: '1990-01-15', phone_number: '+1234567890',
      user_type: 0, gender: 'Male', language_id: 1,
    });
    assert('200 + success', ok.status === 200 && ok.body.status === 'success');
    assert('Returns auth token', typeof ok.body.data?.token === 'string');
    assert('Returns user object', ok.body.data?.user?.uid > 0);
    assert('Email set correctly', ok.body.data?.user?.email === 'john.doe@woliba.io');

    const dup = await post('/user-registration', {
      fname: 'John', lname: 'Doe', password: 'secure123',
      time_zone: 'America/New_York', token,
      areas_of_interest: [1], wellbeing_pillars: [1, 2, 3],
      accepted_privacy_policy: true, birthday: '1990-01-15', phone_number: '+1234567890',
    });
    assert('Token marked used after registration', dup.status === 400);
  }

  /* ── 5. Wellbeing Pillars ─────────────────────────────────── */
  console.log('\n5. get-wellbeing-pillars');
  {
    const r = await get('/get-wellbeing-pillars/1');
    assert('200 + true', r.status === 200 && r.body.status === true);
    assert('Returns array of pillars', Array.isArray(r.body.data) && r.body.data.length >= 3);
    assert('Pillars have required fields', r.body.data[0].id && r.body.data[0].pillar_title);
  }

  /* ── 6. Wellness Interests ────────────────────────────────── */
  console.log('\n6. viewWellnessInterest');
  {
    const r = await get('/viewWellnessInterest');
    assert('200 + true', r.status === 200 && r.body.status === true);
    assert('49 interests returned', r.body.data.length === 49);
    assert('Has all required fields', r.body.data[0].interest_type && r.body.data[0].background_color);
    const types = [...new Set(r.body.data.map((i) => i.interest_type))];
    assert('All 8 categories present', types.length === 8, `got ${types.length}`);
  }

  /* ── 8. Send OTP (standalone) ─────────────────────────────── */
  console.log('\n7. send-otp-for-user-registration');
  {
    const r = await post('/send-otp-for-user-registration', { email: 'new@test.com' });
    assert('200 + true', r.status === 200 && r.body.status === true);
    assert('Returns JWT-shaped token', r.body.data?.token?.split('.').length === 3);

    const bad = await post('/send-otp-for-user-registration', { email: 'bad-email' });
    assert('400 on invalid email', bad.status === 400);
  }

  /* ── Summary ──────────────────────────────────────────────── */
  console.log('\n══════════════════════════════════════');
  console.log(`  Results: ${passCount} passed, ${failCount} failed`);
  console.log('══════════════════════════════════════\n');
  process.exit(failCount > 0 ? 1 : 0);
}

run().catch((err) => { console.error(err); process.exit(1); });
