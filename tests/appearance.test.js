const test = require('node:test');
const assert = require('node:assert/strict');
const { defaults, normalize, colors, apply } = require('../src/appearance.js');

test('defaults preserve the original appearance', () => {
  assert.deepEqual(normalize(), defaults);
  assert.deepEqual(colors(defaults.background), { foreground: '#5a4a12', hover: '#fbeaa6' });
});

test('normalizes valid settings and rejects malformed stored values', () => {
  assert.deepEqual(normalize({
    background: '#ABCDEF', textColor: '#123456', fontFamily: '"Open Sans", Arial, sans-serif', fontWeight: '700', fontSize: '24'
  }), {
    background: '#abcdef', textColor: '#123456', fontFamily: '"Open Sans", Arial, sans-serif', fontWeight: 700, fontSize: 24
  });
  assert.deepEqual(normalize({
    background: 'red', fontFamily: 'Arial; color: red', fontWeight: 450, fontSize: 200
  }), defaults);
  assert.equal(normalize({ fontFamily: 'Font.Name, sans-serif' }).fontFamily, 'Font.Name, sans-serif');
  assert.equal(normalize({ fontWeight: 600 }).fontWeight, 700);
  assert.equal(normalize({ fontWeight: 400 }).fontWeight, defaults.fontWeight);
  assert.equal(normalize({ textColor: 'red' }).textColor, defaults.textColor);
});

test('derives readable text and a hover color for dark and light backgrounds', () => {
  assert.deepEqual(colors('#000000'), { foreground: '#ffffff', hover: '#1a1a1a' });
  assert.deepEqual(colors('#ffffff'), { foreground: '#000000', hover: '#e6e6e6' });
});

test('applies appearance variables and grows the band for large text', () => {
  const properties = {};
  const element = { style: { setProperty: (name, value) => { properties[name] = value; } } };
  assert.equal(apply(element, { fontSize: 28, background: '#000000' }), 50);
  assert.equal(properties['--gdg-header-height'], '50px');
  assert.equal(properties['--gdg-font-size'], '28px');
  assert.equal(properties['--gdg-foreground'], defaults.textColor);
  assert.equal(apply(element, null), 32);
});
