import test from 'node:test';
import assert from 'node:assert/strict';
import { luminance, toneOf } from '../src/lib/photoTone.js';

const block = (...colors) => colors.flatMap((rgb) => [...rgb, 255]);
const contrast = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);

test('text on a photo color is always readable', () => {
  const ink = luminance([10, 18, 38]);
  for (let r = 0; r <= 255; r += 51) {
    for (let g = 0; g <= 255; g += 51) {
      for (let b = 0; b <= 255; b += 51) {
        const { rgb, light } = toneOf(block([r, g, b]));
        assert.ok(rgb.every((v) => Number.isInteger(v) && v >= 0 && v <= 255), `${r},${g},${b} gave ${rgb}`);
        const ratio = contrast(luminance(rgb), light ? ink : 1);
        assert.ok(ratio >= 4.5, `${r},${g},${b} gave ${rgb} at ${ratio.toFixed(2)}:1`);
      }
    }
  }
});

test('a blue sky stays blue and a pale wall stays pale', () => {
  const sky = toneOf(block([60, 130, 220]));
  assert.equal(sky.light, false);
  assert.ok(sky.rgb[2] > sky.rgb[1] && sky.rgb[1] > sky.rgb[0]);
  assert.equal(toneOf(block([235, 232, 228])).light, true);
});

test('a few odd pixels do not change the color', () => {
  const plain = toneOf(block([20, 60, 80], [20, 60, 80], [20, 60, 80]));
  assert.deepEqual(toneOf(block([20, 60, 80], [255, 0, 0], [20, 60, 80])), plain);
});
