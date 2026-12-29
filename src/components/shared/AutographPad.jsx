import React, { useCallback, useEffect, useRef } from 'react';

/** Draw one line, steadied and rounded so a shaky hand still leaves a clean curve. */
function drawLine(ctx, points) {
  let pen = points[0];
  let middle = pen;
  ctx.beginPath();
  ctx.moveTo(pen.x, pen.y);
  points.slice(1).forEach((p) => {
    const next = { x: (pen.x + p.x) / 2, y: (pen.y + p.y) / 2 };
    middle = { x: (pen.x + next.x) / 2, y: (pen.y + next.y) / 2 };
    ctx.quadraticCurveTo(pen.x, pen.y, middle.x, middle.y);
    pen = next;
  });
  const tip = points[points.length - 1];
  ctx.quadraticCurveTo(pen.x, pen.y, tip.x, tip.y);
  ctx.stroke();
}

/** A clear sheet over the footer photo to sign with a mouse or a finger, in the
 *  same plain line as Stelli's own signature. It is mounted only while signing is
 *  on; nothing drawn is saved or sent. */
export default function AutographPad({ onSigned }) {
  const canvasRef = useRef(null);
  const lines = useRef([]); // points as fractions of the pad, so they survive a resize
  const current = useRef(null);
  const frame = useRef(0);

  const paint = useCallback(() => {
    frame.current = 0;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!ctx) return;
    const { width, height } = canvas;
    const ratio = width / canvas.clientWidth;
    ctx.clearRect(0, 0, width, height);
    ctx.strokeStyle = '#fff';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.lineWidth = Math.max(5, Math.min(9, canvas.clientWidth * 0.007)) * ratio;
    lines.current.forEach((line) => drawLine(ctx, line.map(([x, y]) => ({ x: x * width, y: y * height }))));
  }, []);

  /** Paint once per frame, however many points the pen sent. */
  const queuePaint = useCallback(() => {
    if (!frame.current) frame.current = requestAnimationFrame(paint);
  }, [paint]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const fit = () => {
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = canvas.clientWidth * ratio;
      canvas.height = canvas.clientHeight * ratio;
      paint();
    };
    fit();
    window.addEventListener('resize', fit);
    return () => {
      window.removeEventListener('resize', fit);
      cancelAnimationFrame(frame.current);
    };
  }, [paint]);

  const add = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    // Every position since the last frame, so a fast curve stays a curve.
    const all = event.nativeEvent.getCoalescedEvents?.() || [];
    (all.length ? all : [event]).forEach((e) => {
      current.current.line.push([
        (e.clientX - box.left) / box.width,
        (e.clientY - box.top) / box.height,
      ]);
    });
    queuePaint();
  };
  const start = (event) => {
    if (current.current || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    current.current = { id: event.pointerId, line: [] };
    lines.current.push(current.current.line);
    add(event);
    onSigned();
  };
  const move = (event) => {
    if (current.current?.id === event.pointerId) add(event);
  };
  const end = (event) => {
    if (current.current?.id === event.pointerId) current.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      aria-hidden
      className="st-autograph__pad"
      onPointerDown={start}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
    />
  );
}
