'use strict';

/**
 * Wellness / Wellbeing routes
 *
 * GET /v1/viewWellnessInterest
 * GET /v1/get-wellbeing-pillars/:language_id?
 */

const express = require('express');
const router = express.Router();

const wellnessInterests = require('../data/wellnessInterests');
const wellbeingPillars  = require('../data/wellbeingPillars');

/* ══════════════════════════════════════════════════════════════════
   6. GET /viewWellnessInterest
══════════════════════════════════════════════════════════════════ */
router.get('/viewWellnessInterest', (req, res) => {
  try {
    return res.status(200).json({
      status: true,
      data: wellnessInterests,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, error: 'Something went wrong' });
  }
});

/* ══════════════════════════════════════════════════════════════════
   5. GET /get-wellbeing-pillars/:language_id?
══════════════════════════════════════════════════════════════════ */
router.get('/get-wellbeing-pillars/:language_id?', (req, res) => {
  try {
    // language_id is accepted but ignored in the mock (only English available)
    const { language_id } = req.params;

    if (language_id !== undefined) {
      const id = Number(language_id);
      if (isNaN(id) || id < 1) {
        return res.status(400).json({ status: false, error: 'Invalid language_id.' });
      }
    }

    return res.status(200).json({
      status: true,
      data: wellbeingPillars,
    });
  } catch (err) {
    console.error(err);
    return res.status(500).json({ status: false, error: 'Something went wrong' });
  }
});

module.exports = router;
