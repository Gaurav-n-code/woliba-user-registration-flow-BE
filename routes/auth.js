'use strict';

/**
 * Auth / Registration routes
 *
 * POST /v1/verify-by-company-name-and-password
 * POST /v1/save-user-details-and-send-otp
 * POST /v1/verify-otp-for-user-registration
 * POST /v1/send-otp-for-user-registration
 * POST /v1/user-registration
 */

const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');

const companies = require('../data/companies');
const { encrypt, decrypt } = require('../utils/crypto');
const {
  generateOTP, storeOTP, getRecord,
  markVerified, markUsed, isExpired, sendOTPEmail,
} = require('../utils/otp');
const { sign } = require('../utils/tokenAuth');

/* ── In-memory stores ───────────────────────────────────────────── */

/** Pending registrations (before OTP verified): email → {fname, lname, company_id} */
const pendingUsers = new Map();

/** Fully registered users: email → complete user record */
const registeredUsers = new Map();

/** Auto-incrementing UID counter */
let uidCounter = 10000;
function nextUID() { return ++uidCounter; }

/* ── Helpers ────────────────────────────────────────────────────── */

function missing(body, fields) {
  return fields.filter((f) => body[f] === undefined || body[f] === null || body[f] === '');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email));
}

function isValidPhone(phone) {
  return /^\+?[0-9\s\-]{7,15}$/.test(String(phone));
}

/* ══════════════════════════════════════════════════════════════════
   1. POST /verify-by-company-name-and-password
══════════════════════════════════════════════════════════════════ */
router.post('/verify-by-company-name-and-password', (req, res) => {
  const { company_name, password } = req.body;

  const absent = missing(req.body, ['company_name', 'password']);
  if (absent.length) {
    return res.status(400).json({
      status: 'failed',
      error: `Missing required fields: ${absent.join(', ')}`,
    });
  }

  const company = companies.find(
    (c) =>
      c.company_name.toLowerCase() === String(company_name).toLowerCase() &&
      c.password === password,
  );

  if (!company) {
    return res.status(401).json({
      status: 'failed',
      error: 'Invalid company name or password.',
    });
  }

  // Return only the public company record (omit the password)
  const { password: _omit, ...publicRecord } = company;
  return res.status(200).json({
    status: 'success',
    data: [publicRecord],
  });
});

/* ══════════════════════════════════════════════════════════════════
   2. POST /save-user-details-and-send-otp
══════════════════════════════════════════════════════════════════ */
router.post('/save-user-details-and-send-otp', (req, res) => {
  const { company_id, mail, fname, lname } = req.body;

  // Validate required fields
  const absent = missing(req.body, ['company_id', 'mail', 'fname', 'lname']);
  if (absent.length) {
    return res.status(400).json({
      status: 'failed',
      error: `Missing required fields: ${absent.join(', ')}`,
    });
  }

  if (!isValidEmail(mail)) {
    return res.status(400).json({ status: 'failed', error: 'Invalid email address.' });
  }

  // Validate company exists
  const company = companies.find((c) => c.id === Number(company_id));
  if (!company) {
    return res.status(400).json({ status: 'failed', error: 'Invalid company_id.' });
  }

  // Check not already fully registered
  if (registeredUsers.has(mail.toLowerCase())) {
    return res.status(400).json({ status: 'failed', error: 'Email already registered.', code: -102 });
  }

  // Save pending user details
  pendingUsers.set(mail.toLowerCase(), { fname, lname, company_id: Number(company_id) });

  // Generate OTP and AES token
  const sessionId = uuidv4();
  const tokenPayload = `${mail.toLowerCase()}:${sessionId}`;
  const token = encrypt(tokenPayload);
  const otp = generateOTP();

  storeOTP(token, mail.toLowerCase(), otp);

  // "Send" email (console.log in mock)
  const sent = sendOTPEmail(mail, otp);
  if (!sent) {
    return res.status(500).json({ status: 'failed', error: 'Failed to send OTP.', code: -430 });
  }

  return res.status(200).json({
    status: 'success',
    data: {
      message: 'OTP sent successfully! Please check your email for OTP.',
      token,
    },
  });
});

/* ══════════════════════════════════════════════════════════════════
   3. POST /verify-otp-for-user-registration
══════════════════════════════════════════════════════════════════ */
router.post('/verify-otp-for-user-registration', (req, res) => {
  const { otp, token } = req.body;

  const absent = missing(req.body, ['otp', 'token']);
  if (absent.length) {
    return res.status(400).json({
      status: 'failed',
      error: `Missing required fields: ${absent.join(', ')}`,
    });
  }

  const record = getRecord(token);

  if (!record) {
    return res.status(400).json({ status: false, error: 'Invalid or expired session.', code: -431 });
  }

  if (isExpired(record)) {
    return res.status(400).json({ status: false, error: 'OTP has expired.', code: -420 });
  }

  if (record.used) {
    return res.status(400).json({ status: false, error: 'This OTP has already been used.', code: -419 });
  }

  if (record.otp !== String(otp)) {
    return res.status(400).json({ status: false, error: 'Invalid OTP.', code: -419 });
  }

  markVerified(token);

  return res.status(200).json({
    status: true,
    data: 'OTP verified successfully!',
  });
});

/* ══════════════════════════════════════════════════════════════════
   8. POST /send-otp-for-user-registration  (re-send / standalone flow)
══════════════════════════════════════════════════════════════════ */
router.post('/send-otp-for-user-registration', (req, res) => {
  const { email } = req.body;

  if (!email) {
    return res.status(400).json({ status: false, error: 'email is required.' });
  }

  if (!isValidEmail(email)) {
    return res.status(400).json({ status: false, error: 'Invalid email address.' });
  }

  if (registeredUsers.has(email.toLowerCase())) {
    return res.status(400).json({ status: false, error: 'Email already registered.', code: -102 });
  }

  // Generate OTP and a JWT-shaped token (distinct from AES token above)
  const sessionId = uuidv4();
  const tokenPayload = { email: email.toLowerCase(), sessionId };
  const token = sign(tokenPayload);
  const otp = generateOTP();

  storeOTP(token, email.toLowerCase(), otp);
  sendOTPEmail(email, otp);

  return res.status(200).json({
    status: true,
    data: {
      message: 'OTP sent successfully! Please check your email for OTP.',
      token,
    },
  });
});

/* ══════════════════════════════════════════════════════════════════
   7. POST /user-registration
══════════════════════════════════════════════════════════════════ */
router.post('/user-registration', (req, res) => {
  const {
    fname, lname, password, time_zone, token,
    areas_of_interest, wellbeing_pillars,
    accepted_privacy_policy, birthday, phone_number,
    user_type = 0,
    // optional fields
    gender, profile_image, language_id, smoke,
    exercise_day_per_week, average_sleep_per_night,
    average_water_intake, pain_experience,
    prescription_intake, physical_exam_frequency,
  } = req.body;

  /* ── Required-field validation ── */
  const requiredFields = ['fname', 'lname', 'password', 'time_zone', 'token',
    'areas_of_interest', 'wellbeing_pillars', 'accepted_privacy_policy',
    'birthday', 'phone_number'];

  const absent = missing(req.body, requiredFields);
  if (absent.length) {
    return res.status(400).json({
      status: 'failed',
      error: `Missing required fields: ${absent.join(', ')}`,
    });
  }

  // Privacy policy must be accepted
  if (accepted_privacy_policy !== true) {
    return res.status(400).json({ status: 'failed', error: 'You must accept the privacy policy.' });
  }

  // Password length
  if (String(password).length < 6) {
    return res.status(400).json({ status: 'failed', error: 'Password must be at least 6 characters.' });
  }

  // Birthday format: Y-m-d
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(birthday))) {
    return res.status(400).json({ status: 'failed', error: 'Birthday must be in YYYY-MM-DD format.' });
  }

  // Phone validation
  if (!isValidPhone(phone_number)) {
    return res.status(400).json({ status: 'failed', error: 'Invalid phone_number.' });
  }

  // areas_of_interest must be array
  if (!Array.isArray(areas_of_interest) || areas_of_interest.length === 0) {
    return res.status(400).json({ status: 'failed', error: 'areas_of_interest must be a non-empty array.' });
  }

  // wellbeing_pillars must be exactly 3
  if (!Array.isArray(wellbeing_pillars) || wellbeing_pillars.length !== 3) {
    return res.status(400).json({ status: 'failed', error: 'wellbeing_pillars must contain exactly 3 IDs.' });
  }

  /* ── Token verification ── */
  const otpRecord = getRecord(token);

  if (!otpRecord) {
    return res.status(400).json({ status: 'failed', error: 'Invalid or expired session.', code: -431 });
  }

  if (isExpired(otpRecord)) {
    return res.status(400).json({ status: 'failed', error: 'Session expired. Please verify your OTP again.', code: -431 });
  }

  if (!otpRecord.verified) {
    return res.status(400).json({ status: 'failed', error: 'OTP not verified. Please verify your OTP first.', code: -419 });
  }

  if (otpRecord.used) {
    return res.status(400).json({ status: 'failed', error: 'Registration token already used.', code: -419 });
  }

  const email = otpRecord.email;

  // Final duplicate check
  if (registeredUsers.has(email)) {
    return res.status(400).json({ status: 'failed', error: 'Email already registered.', code: -102 });
  }

  /* ── Create user record ── */
  const uid = nextUID();
  const companyId = pendingUsers.get(email)?.company_id || 1;
  const companyObj = companies.find((c) => c.id === companyId);
  const companyName = companyObj ? companyObj.company_name : 'Woliba';

  const userName = `${fname}.${lname}_${uid}`;

  const user = {
    uid,
    fname,
    lname,
    email,
    user_name: userName,
    company_id: companyId,
    company_name: companyName,
    is_email_verified: 1,
    phone_number,
    birthday,
    time_zone,
    gender: gender || null,
    language_id: language_id || 1,
    user_type: Number(user_type),
    areas_of_interest,
    wellbeing_pillars,
    smoke: smoke || null,
    exercise_day_per_week: exercise_day_per_week || null,
    average_sleep_per_night: average_sleep_per_night || null,
    average_water_intake: average_water_intake || null,
    pain_experience: pain_experience || null,
    prescription_intake: prescription_intake || null,
    physical_exam_frequency: physical_exam_frequency || null,
    created_at: new Date().toISOString(),
  };

  registeredUsers.set(email, user);
  markUsed(token);

  // Issue auth token
  const authToken = sign({ uid, email, company_id: companyId });

  console.log(`\n✅ New user registered: ${fname} ${lname} <${email}> (uid: ${uid})\n`);

  return res.status(200).json({
    status: 'success',
    data: {
      token: authToken,
      user: {
        uid,
        fname,
        lname,
        email,
        user_name: userName,
        company_id: companyId,
        is_email_verified: 1,
      },
    },
  });
});

module.exports = router;
