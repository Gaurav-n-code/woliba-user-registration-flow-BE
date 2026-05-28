'use strict';

/**
 * Mock company records.
 * company_name comparison is case-insensitive in the route handler.
 */
const companies = [
  {
    id: 1,
    company_name: 'Woliba',
    password: 'Woliba@123!',
    spouse_or_dependent: 1,
    show_spouse: 1,
    show_dependent: 1,
  },
  {
    id: 12,
    company_name: 'Alpine Intel',
    password: 'AlpineWellness',
    spouse_or_dependent: 1,
    show_spouse: 1,
    show_dependent: 1,
  },
];

module.exports = companies;
