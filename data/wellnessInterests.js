'use strict';

/**
 * Mock wellness interest data.
 * Image paths are relative to the CloudFront CDN base URL:
 *   https://d38xnw03cl4zf4.cloudfront.net
 *
 * Covers all categories used in the WellnessInterests.js frontend page.
 */

function makeSlug(name) {
  return name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '');
}

function entry(id, name, type, color) {
  const slug = makeSlug(name);
  return {
    id,
    name,
    interest_type: type,
    created_at: '2018-10-03 03:56:40',
    updated_at: '2021-12-29 10:06:51',
    interest_image: `aoi_icons/${slug}.png`,
    background_image: `log-workout/${slug}.png`,
    show_distance: 0,
    interest_icon: `interest_icons/${slug}.png`,
    background_color: color,
    interest_color_icon: `interest_icons/${slug}_color_teal.png`,
    interest_white_icon: `interest_icons/${slug}_color_white.png`,
  };
}

const wellnessInterests = [
  // ── Individual Sports ──────────────────────────────────────────
  entry(1,  'Acrobatics',      'Individual Sports', '#92A4DA'),
  entry(2,  'Aerial Arts',     'Individual Sports', '#DA92C8'),
  entry(3,  'Aerobics',        'Individual Sports', '#92A4DA'),
  entry(4,  'Ballet',          'Individual Sports', '#92A4DA'),
  entry(5,  'Calisthenics',    'Individual Sports', '#92A4DA'),
  entry(6,  'Dance',           'Individual Sports', '#92A4DA'),
  entry(7,  'Gymnastics',      'Individual Sports', '#92A4DA'),
  entry(8,  'Hiking',          'Individual Sports', '#92A4DA'),
  entry(9,  'Obstacle Racing', 'Individual Sports', '#92A4DA'),
  entry(10, 'Pilates',         'Individual Sports', '#92A4DA'),
  entry(11, 'Running',         'Individual Sports', '#92A4DA'),
  entry(12, 'Walking',         'Individual Sports', '#92A4DA'),
  entry(13, 'Yoga',            'Individual Sports', '#92A4DA'),

  // ── Ball Sports ────────────────────────────────────────────────
  entry(14, 'Basketball',      'Ball Sports', '#DA9292'),
  entry(15, 'Soccer',          'Ball Sports', '#DA9292'),
  entry(16, 'Tennis',          'Ball Sports', '#DA9292'),
  entry(17, 'Volleyball',      'Ball Sports', '#DA9292'),
  entry(18, 'Baseball',        'Ball Sports', '#DA9292'),
  entry(19, 'Golf',            'Ball Sports', '#DA9292'),
  entry(20, 'Rugby',           'Ball Sports', '#DA9292'),

  // ── Wheel Sports ───────────────────────────────────────────────
  entry(21, 'Cycling',         'Wheel Sports', '#92DAC0'),
  entry(22, 'Skateboarding',   'Wheel Sports', '#92DAC0'),
  entry(23, 'Rollerblading',   'Wheel Sports', '#92DAC0'),
  entry(24, 'Mountain Biking', 'Wheel Sports', '#92DAC0'),

  // ── Combat Sports ──────────────────────────────────────────────
  entry(25, 'Boxing',          'Combat Sports', '#DAA992'),
  entry(26, 'Wrestling',       'Combat Sports', '#DAA992'),
  entry(27, 'Martial Arts',    'Combat Sports', '#DAA992'),
  entry(28, 'Judo',            'Combat Sports', '#DAA992'),
  entry(29, 'Karate',          'Combat Sports', '#DAA992'),

  // ── Resistance Training ────────────────────────────────────────
  entry(30, 'Weight Lifting',  'Resistance Training', '#C092DA'),
  entry(31, 'CrossFit',        'Resistance Training', '#C092DA'),
  entry(32, 'Kettlebell',      'Resistance Training', '#C092DA'),
  entry(33, 'Powerlifting',    'Resistance Training', '#C092DA'),
  entry(34, 'Bodybuilding',    'Resistance Training', '#C092DA'),

  // ── Winter Sports ──────────────────────────────────────────────
  entry(35, 'Skiing',          'Winter Sports', '#92C4DA'),
  entry(36, 'Snowboarding',    'Winter Sports', '#92C4DA'),
  entry(37, 'Ice Skating',     'Winter Sports', '#92C4DA'),
  entry(38, 'Hockey',          'Winter Sports', '#92C4DA'),
  entry(39, 'Curling',         'Winter Sports', '#92C4DA'),

  // ── Water Sports ───────────────────────────────────────────────
  entry(40, 'Swimming',        'Water Sports', '#92DADA'),
  entry(41, 'Surfing',         'Water Sports', '#92DADA'),
  entry(42, 'Kayaking',        'Water Sports', '#92DADA'),
  entry(43, 'Diving',          'Water Sports', '#92DADA'),
  entry(44, 'Rowing',          'Water Sports', '#92DADA'),

  // ── Other Sports ───────────────────────────────────────────────
  entry(45, 'Rock Climbing',   'Other Sports', '#DAD092'),
  entry(46, 'Archery',         'Other Sports', '#DAD092'),
  entry(47, 'Equestrian',      'Other Sports', '#DAD092'),
  entry(48, 'Fencing',         'Other Sports', '#DAD092'),
  entry(49, 'Shooting Sports', 'Other Sports', '#DAD092'),
];

module.exports = wellnessInterests;
