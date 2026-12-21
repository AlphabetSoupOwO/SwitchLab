import assert from 'node:assert/strict';
import test from 'node:test';
import { extractCurveMetrics, parseForceCsvWithMeta } from './curveParser.ts';
import { inferAcousticSignature, inferHardwareSpecs, inferSoundProfile } from './inference.ts';
import { splitAndCleanStroke } from '../src/utils/curveSanitizer.ts';

test('parseForceCsvWithMeta separates ThereminGoat implicit upstroke and trims crush spikes', () => {
  const csv = [
    'Force/Displacement Curve',
    'No.,Force (gf),Time (s),Displacement (mm)',
    '1,24,0.1,0.10',
    '2,34,0.2,0.80',
    '3,45,0.3,1.80',
    '4,52,0.4,2.60',
    '5,60,0.5,3.40',
    '6,63,0.6,3.70',
    '7,134,0.7,3.82',
    '8,55,0.8,3.40',
    '9,47,0.9,2.60',
    '10,40,1.0,1.80',
    '11,34,1.1,1.20',
    '12,29,1.2,0.80',
    '13,20,1.3,0.40',
  ].join('\n');

  const res = parseForceCsvWithMeta(csv);
  assert.ok(res.points.length >= 6);
  for (let i = 1; i < res.points.length; i++) {
    assert.ok(res.points[i].mm >= res.points[i - 1].mm, 'downstroke mm must stay monotonic');
  }
  const last = res.points[res.points.length - 1];
  assert.ok(last.gf <= 70, `expected terminal crush spike trimmed, got ${last.gf}gf`);
  assert.ok((res.hysteresisGf ?? 0) > 0, 'expected hysteresis computed from implicit return stroke');
});

test('splitAndCleanStroke isolates mixed down+up points cleanly', () => {
  const mixed = [
    { mm: 0.2, gf: 25 }, { mm: 1.0, gf: 36 }, { mm: 2.0, gf: 46 }, { mm: 3.0, gf: 56 },
    { mm: 3.8, gf: 64 }, { mm: 3.9, gf: 132 }, { mm: 3.1, gf: 50 }, { mm: 1.8, gf: 38 },
  ];
  const { downstroke } = splitAndCleanStroke(mixed);
  assert.equal(downstroke[downstroke.length - 1].gf, 64);
  assert.equal(downstroke[downstroke.length - 1].mm, 3.8);
});

test('extractCurveMetrics preserves tactile bump metrics even when bottom-out finishes heavier', () => {
  const tactilePts = [
    { mm: 0.1, gf: 28 },
    { mm: 0.9, gf: 66 },
    { mm: 1.6, gf: 42 },
    { mm: 2.2, gf: 52 },
    { mm: 3.0, gf: 64 },
    { mm: 3.8, gf: 76 },
  ];
  const metrics = extractCurveMetrics(tactilePts, 'linear');
  assert.ok(metrics);
  assert.equal(metrics.type, 'tactile');
  assert.equal(metrics.tactileDropGf, 24);
  assert.ok(metrics.springRateGfPerMm < 16);
});

test('inferHardwareSpecs and inferAcousticSignature distinguish materials accurately', () => {
  const pairSpecs = inferHardwareSpecs('HMX Xinhai 50/62g', 'linear');
  assert.equal(pairSpecs.actuationForce, 50);
  assert.equal(pairSpecs.bottomOutForce, 62);
  assert.equal(pairSpecs.topHousing, 'PA12 Nylon');

  const hybridSpecs = inferHardwareSpecs('Generic Yellow', 'linear');
  assert.equal(hybridSpecs.topHousing, 'Polycarbonate');
  assert.equal(hybridSpecs.bottomHousing, 'Standard Nylon');

  const oilKingSig = inferAcousticSignature('linear', 65, 'Gateron Oil King', inferHardwareSpecs('Gateron Oil King', 'linear'));
  const hybridSig = inferAcousticSignature('linear', 58, 'Generic Milky Yellow', hybridSpecs);
  const creamSig = inferAcousticSignature('linear', 63, 'NovelKeys Cream', inferHardwareSpecs('NovelKeys Cream', 'linear'));

  assert.equal(inferSoundProfile('linear', oilKingSig), 'thock');
  assert.ok(hybridSig.fundamentalHz > oilKingSig.fundamentalHz + 20);
  assert.equal(inferSoundProfile('linear', hybridSig), 'creamy');
  assert.equal(inferSoundProfile('linear', creamSig), 'clack');
});

test('ALLOWED_SITE_HOSTS normalization trims, strips scheme/path/port, and rejects malformed hosts', async () => {
  const { isTrustedOriginHost, normalizeAllowedSiteHost } = await import('./seo.ts');
  assert.equal(normalizeAllowedSiteHost('  https://Example.COM:8443/app/  ').host, 'example.com');
  assert.equal(normalizeAllowedSiteHost('switchlab.example.org.').host, 'switchlab.example.org');
  assert.equal(normalizeAllowedSiteHost('ftp://bad.example').host, null);
  assert.equal(normalizeAllowedSiteHost('bad..host.com').host, null);

  const prev = process.env.ALLOWED_SITE_HOSTS;
  process.env.ALLOWED_SITE_HOSTS = ' https://Custom.Example.COM/ , invalid..entry, preview.test:3000 ';
  try {
    assert.equal(isTrustedOriginHost('localhost:3000'), true);
    assert.equal(isTrustedOriginHost('my-app.pages.dev'), true);
    assert.equal(isTrustedOriginHost('custom.example.com'), true);
    assert.equal(isTrustedOriginHost('preview.test:3000'), true);
    assert.equal(isTrustedOriginHost('attacker.example'), false);
  } finally {
    if (prev === undefined) delete process.env.ALLOWED_SITE_HOSTS;
    else process.env.ALLOWED_SITE_HOSTS = prev;
  }
});

