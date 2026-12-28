// The Stelli signature: one clean pen line, drawn over the same footprint as the
// logo (public/stelli-logo.svg), and the pace a hand writes it at.

export const SIGNATURE_VIEW = '21 -725 2123 980';
export const PEN_WIDTH = 38;

/** The pen strokes, in the order they are written. */
export const PEN_STROKES = [
  // S, running out into the t
  'M650 -316C720 -385 745 -480 718 -540C690 -600 600 -598 480 -560C270 -493 52 -350 52 -215C52 -60 420 -95 530 5C580 50 500 160 400 165C330 168 335 100 400 55C520 -30 640 -120 806 -126',
  // the t, top to bottom
  'M998 -558C880 -270 770 40 784 225',
  // "elli", without lifting
  'M930 -12C1010 -40 1075 -95 1055 -132C1030 -178 904 -100 908 -15C912 60 1060 40 1180 -85C1330 -240 1470 -520 1452 -625C1436 -715 1345 -590 1290 -420C1250 -296 1204 -140 1212 -50C1220 35 1310 15 1412 -85C1562 -240 1702 -520 1684 -625C1668 -715 1577 -590 1522 -420C1482 -296 1436 -140 1444 -50C1452 35 1530 18 1606 -56C1650 -98 1688 -160 1702 -150C1716 -140 1654 -78 1664 -22C1674 28 1770 -20 1896 -116',
  // the bar across the t
  'M592 -366C800 -420 1080 -425 1272 -363',
];

export const SIGNATURE_STARS = [
  { size: 'large', x: 1646, y: -558, width: 380 },
  { size: 'medium', x: 1920, y: -687, width: 224 },
  { size: 'small', x: 1762, y: -723, width: 136 },
];

const STEP = 12; // logo units between timing points
const PACE = 3.2; // logo units per millisecond on an open curve
const REACH = 9; // timing points either side that one point's pace is blended with

/**
 * When the pen reaches each point along a stroke. It eases a little into the
 * bends and gently in and out of the stroke, and every change of pace is blended
 * with its neighbours, so the line glides and never jerks.
 *
 * @param {number} length the stroke's length
 * @param {(at: number) => { x: number, y: number }} pointAt a point along it
 * @returns {{ duration: number, frames: { at: number, time: number }[] }} `at` and `time` run 0 to 1
 */
export function paceStroke(length, pointAt) {
  const count = Math.max(2, Math.round(length / STEP));
  const gap = length / count;
  const points = Array.from({ length: count + 1 }, (_, i) => pointAt(i * gap));

  const raw = points.map((p, i) => {
    const a = points[Math.max(0, i - 2)];
    const b = points[Math.min(count, i + 2)];
    const turn = Math.abs(
      Math.atan2(
        (p.x - a.x) * (b.y - p.y) - (p.y - a.y) * (b.x - p.x),
        (p.x - a.x) * (b.x - p.x) + (p.y - a.y) * (b.y - p.y),
      ),
    );
    const bend = 1 / (1 + turn * 0.9);
    const fromEnd = Math.min(i, count - i) * gap;
    const ease = 0.45 + 0.55 * Math.min(1, fromEnd / 160);
    return PACE * bend * ease;
  });

  const pace = raw.map((_, i) => {
    let sum = 0;
    let weight = 0;
    for (let n = Math.max(0, i - REACH); n <= Math.min(count, i + REACH); n += 1) {
      const w = 1 + Math.cos((Math.PI * (n - i)) / (REACH + 1));
      sum += raw[n] * w;
      weight += w;
    }
    return sum / weight;
  });

  const times = [0];
  for (let i = 1; i <= count; i += 1) times.push(times[i - 1] + (2 * gap) / (pace[i] + pace[i - 1]));
  const duration = times[count];
  return { duration, frames: times.map((t, i) => ({ at: i / count, time: Math.min(1, t / duration) })) };
}
