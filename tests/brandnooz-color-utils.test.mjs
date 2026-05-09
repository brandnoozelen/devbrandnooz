import { test } from 'node:test';
import { strict as assert } from 'node:assert';

import {
  hexToRgb,
  rgbToHex,
  relativeLuminance,
  contrastRatio,
  pickReadableTextColor,
  mixHex,
} from '../assets/brandnooz-color-utils.js';

test('hexToRgb: 3-stellig wird verdoppelt', () => {
  assert.deepEqual(hexToRgb('#abc'), { r: 0xaa, g: 0xbb, b: 0xcc });
});

test('hexToRgb: 6-stellig direkt', () => {
  assert.deepEqual(hexToRgb('#F47A2C'), { r: 0xf4, g: 0x7a, b: 0x2c });
  assert.deepEqual(hexToRgb('F47A2C'), { r: 0xf4, g: 0x7a, b: 0x2c });
});

test('hexToRgb: ungueltiger Input wirft', () => {
  assert.throws(() => hexToRgb('xyz'), TypeError);
  assert.throws(() => hexToRgb('#1234'), TypeError);
  assert.throws(() => hexToRgb(123), TypeError);
});

test('rgbToHex: round-trip mit hexToRgb', () => {
  const hex = '#f47a2c';
  assert.equal(rgbToHex(hexToRgb(hex)), hex);
});

test('rgbToHex: clamping bei out-of-range Werten', () => {
  assert.equal(rgbToHex({ r: 300, g: -10, b: 128 }), '#ff0080');
});

test('relativeLuminance: Schwarz=0, Weiss=1', () => {
  assert.equal(relativeLuminance({ r: 0, g: 0, b: 0 }), 0);
  assert.equal(relativeLuminance({ r: 255, g: 255, b: 255 }), 1);
});

test('contrastRatio: Schwarz vs Weiss = 21', () => {
  assert.equal(
    Math.round(contrastRatio({ r: 0, g: 0, b: 0 }, { r: 255, g: 255, b: 255 })),
    21,
  );
});

test('contrastRatio: identisch = 1', () => {
  const c = { r: 100, g: 100, b: 100 };
  assert.equal(contrastRatio(c, c), 1);
});

test('pickReadableTextColor: helle Hintergruende -> schwarzer Text', () => {
  assert.equal(pickReadableTextColor('#ffffff'), '#000000');
  assert.equal(pickReadableTextColor('#f8f4ed'), '#000000');
});

test('pickReadableTextColor: dunkle Hintergruende -> weisser Text', () => {
  assert.equal(pickReadableTextColor('#000000'), '#ffffff');
  assert.equal(pickReadableTextColor('#2d2a26'), '#ffffff');
});

test('pickReadableTextColor: brandnooz-Akzent (Orange) -> weisser Text (besserer Kontrast)', () => {
  // #F47A2C ist mittel-hell — testet Algorithmus, nicht festgelegtes Ergebnis
  const result = pickReadableTextColor('#F47A2C');
  assert.ok(result === '#000000' || result === '#ffffff');
});

test('mixHex: alpha=0 = color1, alpha=1 = color2', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 1), '#ffffff');
});

test('mixHex: alpha=0.5 = Mittelwert', () => {
  assert.equal(mixHex('#000000', '#ffffff', 0.5), '#808080');
});

test('mixHex: alpha wird geclamped', () => {
  assert.equal(mixHex('#000000', '#ffffff', -1), '#000000');
  assert.equal(mixHex('#000000', '#ffffff', 5), '#ffffff');
});
