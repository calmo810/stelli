import React, { useCallback, useEffect, useRef } from 'react';
import { inkFromPoints, inkPiece, readyPen } from '@/lib/ink';

/** A clear sheet over the footer photo to sign with a mouse or a finger, in the
 *  same ink as Stelli's own signature. It is mounted only while signing is on;
 *  nothing drawn is saved or sent. */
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
    const halfWidth = Math.max(3.6, Math.min(7, canvas.clientWidth * 0.0055)) * ratio;
    ctx.clearRect(0, 0, width, height);
    readyPen(ctx);
    lines.current.forEach((line) => {
      const ink = inkFromPoints(line.map(([x, y, t]) => ({ x: x * width, y: y * height, t })), halfWidth);
      ink.forEach((p, i) => inkPiece(ctx, ink[Math.max(0, i - 1)], p, p.r));
    });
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
        e.timeStamp,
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
