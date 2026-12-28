import test from 'node:test';
import assert from 'node:assert/strict';
import { paceStroke } from '../src/lib/stelliSignature.js';

// A straight run into a tight half circle and out again.
const R = 40;
const BEND = Math.PI * R;
const LENGTH = 1200 + BEND;
const pointAt = (at) => {
  if (at < 600) return { x: at, y: 0 };
  if (at < 600 + BEND) return { x: 600 + R * Math.sin((at - 600) / R), y: R - R * Math.cos((at - 600) / R) };
  return { x: 600 - (at - 600 - BEND), y: 2 * R };
};
const { duration, frames, timeAt } = paceStroke(LENGTH, pointAt);
const speeds = frames.slice(1).map((f, i) => ((f.at - frames[i].at) * LENGTH) / ((f.time - frames[i].time) * duration));

test('the pen covers the whole stroke and never goes backwards', () => {
  assert.deepEqual(frames[0], { at: 0, time: 0 });
  assert.deepEqual(frames[frames.length - 1], { at: 1, time: 1 });
  assert.ok(speeds.every((speed) => Number.isFinite(speed) && speed > 0));
});

test('any point along the stroke can be timed', () => {
  assert.equal(timeAt(0), 0);
  assert.equal(timeAt(1), 1);
  assert.ok(timeAt(0.3) > timeAt(0.29) && timeAt(0.3) < timeAt(0.31));
});

test('the pen eases into a bend without ever jerking', () => {
  const at = (share) => speeds[Math.floor(speeds.length * share)];
  assert.ok(at(0.5) < at(0.25));
  speeds.slice(1).forEach((speed, i) => assert.ok(Math.abs(speed / speeds[i] - 1) < 0.15));
});
