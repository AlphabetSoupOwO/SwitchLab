import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildForceCurvePath,
  buildHelicalSpringPath,
  buildOscilloscopePath,
  evalForceCurvePoint,
  getStrokeDepth,
  getStrokeKinematics,
} from './demoPhysics';

test('getStrokeDepth stays clamped 0..1 and wraps negative/overflow phases', () => {
  assert.equal(getStrokeDepth(0), 0);
  assert.equal(getStrokeDepth(0.28), 1);
  assert.equal(getStrokeDepth(0.85), 0);
  assert.equal(getStrokeDepth(1.28), 1);
  assert.ok(getStrokeDepth(-0.72) > 0.99);
});

test('getStrokeKinematics produces distinct actuation, impact, and top-out pulses', () => {
  const act = getStrokeKinematics(0.155);
  const impact = getStrokeKinematics(0.24);
  const top = getStrokeKinematics(0.75);

  assert.equal(act.phaseIndex, 1);
  assert.ok(act.actuationPulse > 0.85);
  assert.equal(impact.phaseIndex, 2);
  assert.ok(impact.impactPulse > 0.85);
  assert.equal(top.phaseIndex, 3);
  assert.ok(top.topOutPulse > 0.85);
});

test('evalForceCurvePoint distinguishes linear ramp from tactile bump and clicky snap', () => {
  const lin = evalForceCurvePoint('linear', 0.30);
  const tac = evalForceCurvePoint('tactile', 0.30);
  const clk = evalForceCurvePoint('clicky', 0.31);

  assert.ok(tac.gf > lin.gf + 10, `expected tactile (${tac.gf}) > linear (${lin.gf}) + 10`);
  assert.ok(clk.gf > tac.gf - 2 && clk.gf > lin.gf + 15);
  assert.equal(buildForceCurvePath('linear', 12).startsWith('M'), true);
});

test('buildHelicalSpringPath and buildOscilloscopePath produce valid SVG paths', () => {
  const spring = buildHelicalSpringPath(100, 90, 150, 12, 6);
  assert.ok(spring.startsWith('M100.0 150.0'));
  assert.ok(spring.endsWith('L100.0 90.0'));

  const smooth = buildOscilloscopePath(10, 190, 50, 0.25, 0.0, 12, 24);
  const rough = buildOscilloscopePath(10, 190, 50, 0.25, 0.9, 12, 24);
  assert.ok(smooth.startsWith('M10.0'));
  assert.notEqual(smooth, rough);
});
