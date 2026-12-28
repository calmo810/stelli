import { photoSrc } from './creatorPhotos.js';

/**
 * The color a photo's lower edge melts into, for the quick look panel.
 *
 * Read from the photo in the browser, so it works for any creator. `rgb` is
 * always either dark enough for white text or light enough for ink text, and
 * `light` says which.
 */

/** Ink navy: shown until a photo is read, and kept if it cannot be. */
export const INK_TONE = { rgb: [10, 18, 38], light: false };

/* Relative luminance (WCAG). At these two limits text keeps at least 4.5:1. */
const DARK_MAX = 0.14;
const LIGHT_MIN = 0.62;

const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);

/** @param {number[]} rgb */
export const luminance = ([r, g, b]) =>
  0.2126 * linear(r / 255) + 0.7152 * linear(g / 255) + 0.0722 * linear(b / 255);

function toHsl(rgb) {
  const [r, g, b] = rgb.map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const span = max - min;
  const l = (max + min) / 2;
  if (!span) return [0, 0, l];
  const s = span / (l > 0.5 ? 2 - max - min : max + min);
  const h = max === r ? ((g - b) / span + 6) % 6 : max === g ? (b - r) / span + 2 : (r - g) / span + 4;
  return [h * 60, s, l];
}

function toRgb(h, s, l) {
  const reach = s * Math.min(l, 1 - l);
  return [0, 8, 4].map((n) => {
    const k = (n + h / 30) % 12;
    return Math.round(255 * (l - reach * Math.max(-1, Math.min(k - 3, 9 - k, 1))));
  });
}

const median = (values) => values.sort((a, b) => a - b)[values.length >> 1];

/**
 * The tone of a block of canvas pixels (RGBA). The median, not the average,
 * because averaging a photo turns it to mud.
 */
export function toneOf(pixels) {
  const channels = [[], [], []];
  for (let i = 0; i < pixels.length; i += 4) {
    channels.forEach((channel, c) => channel.push(pixels[i + c]));
  }
  const middle = channels.map(median);
  const light = luminance(middle) > 0.5;
  const [h, s0, l0] = toHsl(middle);
  const s = s0 > 0.08 ? Math.min(1, s0 * 1.2) : s0;

  let l = light ? l0 : Math.max(l0, 0.07);
  let rgb = toRgb(h, s, l);
  while (light ? luminance(rgb) < LIGHT_MIN && l < 1 : luminance(rgb) > DARK_MAX && l > 0) {
    l += light ? 0.01 : -0.01;
    rgb = toRgb(h, s, l);
  }
  return { rgb, light };
}

/** Reads the bottom quarter of the 4:5 crop that the card and panel show. */
function readTone(img) {
  const width = Math.min(img.naturalWidth, img.naturalHeight * 0.8);
  const height = width * 1.25;
  const left = (img.naturalWidth - width) / 2;
  const top = (img.naturalHeight - height) / 2 + height * 0.72;
  const canvas = document.createElement('canvas');
  canvas.width = 40;
  canvas.height = 14;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  context.imageSmoothingQuality = 'high';
  context.drawImage(img, left, top, width, height * 0.28, 0, 0, 40, 14);
  return toneOf(context.getImageData(0, 0, 40, 14).data);
}

const known = new Map();
const pending = new Map();

/** A photo's tone if it has been read already, or the ink. */
export const toneNow = (url) => known.get(url) || INK_TONE;

/** Reads a photo's tone once. Never rejects: a photo it cannot read stays ink. */
export function loadTone(url) {
  if (!pending.has(url)) {
    pending.set(
      url,
      new Promise((resolve) => {
        const img = new Image();
        const settle = (tone) => {
          known.set(url, tone);
          resolve(tone);
        };
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          try {
            settle(readTone(img));
          } catch {
            settle(INK_TONE);
          }
        };
        img.onerror = () => settle(INK_TONE);
        const card = photoSrc(url, 'card');
        img.src = card === url ? photoSrc(url, 'large') : card;
      })
    );
  }
  return pending.get(url);
}
