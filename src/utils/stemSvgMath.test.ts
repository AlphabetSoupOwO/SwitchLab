import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildDualHelixPaths,
  getAcousticWaveMetrics,
  parseHexColor,
  shadeHexColor,
} from './stemSvgMath';

test('parseHexColor parses 3-digit, 6-digit, and invalid hex inputs safely', () => {
  assert.deepEqual(parseHexColor('#fff'), { r: 255, g: 255, b: 255 });
  assert.deepEqual(parseHexColor('#f59e0b'), { r: 245, g: 158, b: 11 });
  assert.deepEqual(parseHexColor('invalid'), { r: 100, g: 116, b: 139 });
});

test('shadeHexColor lightens and darkens deterministically within hex bounds', () => {
  assert.equal(shadeHexColor('#000000', 1), '#ffffff');
  assert.equal(shadeHexColor('#ffffff', -1), '#000000');
  assert.equal(shadeHexColor('#808080', 0), '#808080');
  assert.match(shadeHexColor('#1f2937', 0.25), /^#[0-9a-f]{6}$/);
});

test('buildDualHelixPaths produces matched back and front coil segments', () => {
  const helix = buildDualHelixPaths(130, 120, 184, 13, 6);
  assert.equal((helix.back.match(/M/g) || []).length, 6);
  assert.equal((helix.front.match(/M/g) || []).length, 6);
  assert.ok(helix.back.includes('184.0'));
  assert.ok(helix.front.includes('120.0'));
});

test('getAcousticWaveMetrics clamps invalid travels and detects long-pole switches', () => {
  const std = getAcousticWaveMetrics(4.0, 2.0);
  assert.equal(std.actuationRatio, 0.5);
  assert.equal(std.isLongPole, false);

  const lp = getAcousticWaveMetrics(3.5, 1.4);
  assert.equal(lp.isLongPole, true);
  assert.ok(lp.actuationRatio > 0.39 && lp.actuationRatio < 0.41);

  const bad = getAcousticWaveMetrics(NaN, 10);
  assert.equal(bad.safeTotal, 4.0);
  assert.equal(bad.safePre, 3.7);
});
