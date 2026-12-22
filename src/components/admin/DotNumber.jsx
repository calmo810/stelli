import React from 'react';

/* A 5 x 7 dot-matrix alphabet, just big enough for counts, clocks and money. */
const GLYPHS = {
  0: '.###.|#...#|#...#|#...#|#...#|#...#|.###.',
  1: '.#.|##.|.#.|.#.|.#.|.#.|###',
  2: '.###.|#...#|....#|...#.|..#..|.#...|#####',
  3: '.###.|#...#|....#|..##.|....#|#...#|.###.',
  4: '...#.|..##.|.#.#.|#..#.|#####|...#.|...#.',
  5: '#####|#....|####.|....#|....#|#...#|.###.',
  6: '.###.|#....|#....|####.|#...#|#...#|.###.',
  7: '#####|....#|...#.|..#..|.#...|.#...|.#...',
  8: '.###.|#...#|#...#|.###.|#...#|#...#|.###.',
  9: '.###.|#...#|#...#|.####|....#|....#|.###.',
  $: '..#..|.####|#.#..|.###.|..#.#|####.|..#..',
  ':': '.|.|#|.|#|.|.',
  '.': '.|.|.|.|.|.|#',
  ',': '.|.|.|.|.|#|#',
};

/** A number drawn in dots. Screen readers get the plain text. */
export default function DotNumber({ value, className = '' }) {
  const text = String(value);
  const dots = [];
  let x = 0;
  for (const [n, char] of [...text].entries()) {
    const rows = (GLYPHS[char] || GLYPHS['.']).split('|');
    rows.forEach((row, y) => {
      [...row].forEach((cell, column) => {
        if (cell === '#') dots.push(<circle key={`${n}-${y}-${column}`} cx={x + column + 0.5} cy={y + 0.5} r=".37" />);
      });
    });
    x += rows[0].length + 1.15;
  }
  return (
    <svg className={`gd-dots ${className}`} viewBox={`0 0 ${(x - 1.15).toFixed(2)} 7`} role="img" aria-label={text}>
      {dots}
    </svg>
  );
}
