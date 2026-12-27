import test from 'node:test';
import assert from 'node:assert/strict';
import { planSignature } from '../src/lib/stelliSignature.js';
import { inkFromPoints } from '../src/lib/ink.js';

test('the signature only ever moves forward in time, stroke after stroke', () => {
  const { strokes, duration } = planSignature();
  assert.equal(strokes.length, 3);
  let clock = 0;
  strokes.flat().forEach((p) => {
    assert.ok([p.x, p.y, p.r, p.t].every(Number.isFinite));
    assert.ok(p.t >= clock);
    clock = p.t;
  });
  assert.equal(duration, clock);
  assert.ok(duration > 1500 && duration < 4500, `took ${duration}ms`);
});

test('the pen slows into turns and speeds along open sweeps', () => {
  const [first] = planSignature().strokes;
  const speeds = first.slice(1).map((p, i) => Math.hypot(p.x - first[i].x, p.y - first[i].y) / (p.t - first[i].t));
  assert.ok(Math.max(...speeds) > 3 * Math.min(...speeds));
});

test('a visitor line reaches both ends, tapers, and thins when quick', () => {
  const line = (gap) => Array.from({ length: 40 }, (_, i) => ({ x: i * 10, y: 0, t: i * gap }));
  const slow = inkFromPoints(line(40), 8);
  const quick = inkFromPoints(line(4), 8);
  assert.equal(slow[0].x, 0);
  assert.equal(slow[slow.length - 1].x, 390);
  const middle = (ink) => ink[Math.floor(ink.length / 2)].r;
  assert.ok(slow[0].r < middle(slow) && slow[slow.length - 1].r < middle(slow));
  assert.ok(middle(quick) < middle(slow));
  assert.ok(slow.every((p) => p.r <= 8));
});

test('a tap leaves a dot', () => {
  assert.deepEqual(inkFromPoints([{ x: 5, y: 6, t: 0 }], 8), [{ x: 5, y: 6, t: 0, r: 8 }]);
});
