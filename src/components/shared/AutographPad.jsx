import React, { useCallback, useEffect, useRef } from 'react';

/** Trace one pen line, points stored as fractions of the pad so it survives a resize. */
function trace(pen, line, width, height) {
  const at = (i) => [line[i][0] * width, line[i][1] * height];
  const last = line.length - 1;
  pen.beginPath();
  pen.moveTo(...at(0));
  for (let i = 1; i < last; i += 1) {
    const [x, y] = at(i);
    const [nextX, nextY] = at(i + 1);
    pen.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  pen.lineTo(...at(last));
  pen.stroke();
}

/** A clear sheet over the footer photo to sign with a mouse or a finger. It is
 *  mounted only while signing is on; nothing drawn is saved or sent. */
export default function AutographPad({ onSigned }) {
  const canvasRef = useRef(null);
  const lines = useRef([]);
  const current = useRef(null);

  const paint = useCallback(() => {
    const canvas = canvasRef.current;
    const pen = canvas?.getContext('2d');
    if (!pen) return;
    pen.clearRect(0, 0, canvas.width, canvas.height);
    pen.strokeStyle = '#fff';
    pen.lineCap = 'round';
    pen.lineJoin = 'round';
    pen.lineWidth = Math.max(5, canvas.width * 0.0055);
    lines.current.forEach((line) => trace(pen, line, canvas.width, canvas.height));
  }, []);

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
    return () => window.removeEventListener('resize', fit);
  }, [paint]);

  const point = (event) => {
    const box = canvasRef.current.getBoundingClientRect();
    return [(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height];
  };
  const start = (event) => {
    if (current.current || event.button > 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    current.current = { id: event.pointerId, line: [point(event)] };
    lines.current.push(current.current.line);
    paint();
    onSigned();
  };
  const move = (event) => {
    if (current.current?.id !== event.pointerId) return;
    current.current.line.push(point(event));
    paint();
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
