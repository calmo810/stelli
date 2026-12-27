// Wet ink on a canvas, shared by Stelli's own signature and the visitor's pen.

/** Lay down one short piece of line whose thickness is the pen's at that moment. */
export function inkPiece(ctx, from, to, halfWidth) {
  ctx.lineWidth = Math.max(0.2, halfWidth * 2);
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.lineTo(to.x, to.y);
  ctx.stroke();
}

export function readyPen(ctx) {
  ctx.strokeStyle = '#fff';
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
}

const lerp = (a, b, k) => a + (b - a) * k;

/**
 * Turn a visitor's raw points ({ x, y, t } in pixels and milliseconds) into ink
 * ({ x, y, r }). Shaky input is steadied, a quick pen leaves a thinner line than
 * a slow one, and both ends taper the way a felt tip lands and lifts.
 */
export function inkFromPoints(points, maxHalfWidth) {
  if (points.length === 1) return [{ ...points[0], r: maxHalfWidth }];

  // Steady the hand: each point eases toward the pen instead of jumping to it.
  const steady = [points[0]];
  for (let i = 1; i < points.length; i += 1) {
    const last = steady[steady.length - 1];
    const p = points[i];
    const next = { x: lerp(last.x, p.x, 0.5), y: lerp(last.y, p.y, 0.5), t: p.t };
    if (Math.hypot(next.x - last.x, next.y - last.y) > maxHalfWidth * 0.12) steady.push(next);
  }
  steady.push(points[points.length - 1]); // the ink still reaches the tip

  // Round the corners: a curve from midpoint to midpoint, thinner where it is fast.
  const ink = [];
  let r = maxHalfWidth * 0.8;
  for (let i = 1; i < steady.length; i += 1) {
    const [a, b, c] = [steady[Math.max(0, i - 1)], steady[i], steady[Math.min(steady.length - 1, i + 1)]];
    const start = i === 1 ? a : { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    const end = i === steady.length - 1 ? b : { x: (b.x + c.x) / 2, y: (b.y + c.y) / 2 };
    const length = Math.hypot(b.x - a.x, b.y - a.y);
    const speed = length / Math.max(1, b.t - a.t) / maxHalfWidth;
    const target = maxHalfWidth * (0.42 + 0.58 / (1 + speed * 2.6));
    const steps = Math.max(1, Math.ceil((Math.hypot(b.x - start.x, b.y - start.y) + Math.hypot(end.x - b.x, end.y - b.y)) / 2));
    const from = r;
    r = lerp(r, target, Math.min(1, length / (maxHalfWidth * 7)));
    for (let n = ink.length ? 1 : 0; n <= steps; n += 1) {
      const k = n / steps;
      ink.push({
        x: lerp(lerp(start.x, b.x, k), lerp(b.x, end.x, k), k),
        y: lerp(lerp(start.y, b.y, k), lerp(b.y, end.y, k), k),
        r: lerp(from, r, k),
      });
    }
  }

  // Taper both ends, over less distance when the whole mark is short.
  const along = [0];
  for (let i = 1; i < ink.length; i += 1) {
    along.push(along[i - 1] + Math.hypot(ink[i].x - ink[i - 1].x, ink[i].y - ink[i - 1].y));
  }
  const total = along[along.length - 1];
  const landing = Math.min(maxHalfWidth * 3, total / 3);
  const lifting = Math.min(maxHalfWidth * 7, total / 3);
  return ink.map((p, i) => {
    const ends = Math.min(1, along[i] / (landing || 1), (total - along[i]) / (lifting || 1));
    // A mark no longer than the nib is wide stays a dot.
    const soft = total < maxHalfWidth * 2 ? 1 : 0.22 + 0.78 * Math.sin((ends * Math.PI) / 2);
    return { ...p, r: p.r * soft };
  });
}
