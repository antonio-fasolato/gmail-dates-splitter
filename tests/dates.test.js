const test = require('node:test');
const assert = require('node:assert/strict');
const { parseGmailDate, bounds, groupFor } = require('../src/dates.js');

const now = new Date(2026, 5, 18, 15, 30); // Thursday

test('parses English and Italian dates independently of UI language', () => {
  assert.deepEqual(parseGmailDate('Jun 17, 2026, 8:42 PM', now, 'en-US'), new Date(2026, 5, 17, 20, 42));
  assert.deepEqual(parseGmailDate('17 giu 2026, 08:42', now, 'it'), new Date(2026, 5, 17, 8, 42));
  assert.deepEqual(parseGmailDate('06/17/2026', now, 'en-US'), new Date(2026, 5, 17));
  assert.deepEqual(parseGmailDate('17/06/2026', now, 'it'), new Date(2026, 5, 17));
});

test('parses times and infers the preceding year', () => {
  assert.deepEqual(parseGmailDate('12:15 AM', now, 'en'), new Date(2026, 5, 18, 0, 15));
  const january = new Date(2026, 0, 2, 12);
  assert.deepEqual(parseGmailDate('Dec 31', january, 'en'), new Date(2025, 11, 31));
  assert.equal(parseGmailDate('not a date', now, 'en'), null);
});

test('assigns the most specific group with Monday as the start of the week', () => {
  const b = bounds(now);
  assert.equal(groupFor(new Date(2026, 5, 18), b), 'today');
  assert.equal(groupFor(new Date(2026, 5, 17), b), 'yesterday');
  assert.equal(groupFor(new Date(2026, 5, 15), b), 'week');
  assert.equal(groupFor(new Date(2026, 5, 14), b), 'month');
  assert.equal(groupFor(new Date(2026, 4, 31), b), 'older');
  assert.equal(groupFor(null, b), null);
});

test('week can cross a month boundary and yesterday takes precedence', () => {
  const b = bounds(new Date(2026, 6, 1, 12)); // Wednesday
  assert.equal(groupFor(new Date(2026, 5, 30), b), 'yesterday');
  assert.equal(groupFor(new Date(2026, 5, 29), b), 'week');
  assert.equal(groupFor(new Date(2026, 5, 28), b), 'older');
});
