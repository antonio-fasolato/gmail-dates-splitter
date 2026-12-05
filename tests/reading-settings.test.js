const test = require('node:test');
const assert = require('node:assert/strict');
const { defaults, normalize } = require('../src/reading-settings.js');

test('reading separators are enabled with six default colors', () => {
  assert.deepEqual(normalize(), { enabled: true, colors: [...defaults.colors] });
  assert.equal(defaults.colors.length, 6);
});

test('normalizes stored preferences and falls back per invalid color', () => {
  assert.deepEqual(normalize({ enabled: false, colors: ['#ABCDEF', 'red', null] }), {
    enabled: false,
    colors: ['#abcdef', ...defaults.colors.slice(1)]
  });
  assert.equal(normalize({ enabled: 'false' }).enabled, true);
});

test('normalization returns independent color arrays', () => {
  const first = normalize();
  first.colors[0] = '#000000';
  assert.equal(normalize().colors[0], defaults.colors[0]);
});
