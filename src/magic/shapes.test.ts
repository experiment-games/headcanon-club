import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { recogniseShape } from './shapes';

/** Draws a line through corners with many points, and a hand that shakes by at most this many pixels. */
function drawThrough(corners: Vector[], shake = 0): Vector[] {
  return corners.slice(1).flatMap((end, i) => {
    const start = corners[i];

    return Array.from({ length: 12 }, (_value, step): Vector => {
      const amount = step / 11;
      const shakeX = Math.sin(i * 50 + step * 7) * shake;
      const shakeY = Math.cos(i * 30 + step * 5) * shake;

      return [start[0] + (end[0] - start[0]) * amount + shakeX, start[1] + (end[1] - start[1]) * amount + shakeY];
    });
  });
}

function drawWave(width: number, height: number, periods: number): Vector[] {
  return Array.from({ length: 60 }, (_value, i) => [
    (i / 59) * width,
    (Math.sin((i / 59) * periods * Math.PI * 2) * height) / 2,
  ]);
}

function flip(points: Vector[]): Vector[] {
  return points.map(([x, y]) => [y, x]);
}

function drawCircle(radius: number): Vector[] {
  return Array.from({ length: 40 }, (_value, i) => {
    const angle = (i / 39) * Math.PI * 2;

    return [Math.cos(angle) * radius, Math.sin(angle) * radius];
  });
}

const BOLT: Vector[] = [
  [20, 0],
  [4, 24],
  [18, 20],
  [0, 48],
];

const LETTER_Z: Vector[] = [
  [0, 0],
  [30, 0],
  [0, 30],
  [30, 30],
];

describe('recogniseShape', () => {
  it.each<[string, Vector[]]>([
    ['one period', drawWave(60, 20, 1)],
    ['many periods', drawWave(80, 24, 4)],
    ['a shallow one', drawWave(90, 14, 2)],
    ['a small one', drawWave(20, 8, 1.5)],
    ['one from right to left', drawWave(60, 20, 2).toReversed()],
    [
      'one with sharp corners',
      drawThrough([
        [0, 20],
        [15, 0],
        [30, 20],
        [45, 0],
      ]),
    ],
  ])('finds a wave in %s', (_name, points) => {
    expect(recogniseShape(points)).toBe('wave');
  });

  it.each<[string, Vector[]]>([
    ['a bolt of lightning', drawThrough(BOLT)],
    ['one from a shaky hand', drawThrough(BOLT, 1.5)],
    ['one from bottom to top', drawThrough(BOLT).toReversed()],
    ['a Z', drawThrough(LETTER_Z)],
    ['a wave that goes down', flip(drawWave(60, 20, 2))],
  ])('finds a bolt in %s', (_name, points) => {
    expect(recogniseShape(points)).toBe('bolt');
  });

  it.each<[string, Vector[]]>([
    ['nothing', []],
    ['a dot', [[5, 5]]],
    ['a tiny scribble', drawWave(8, 4, 3)],
    [
      'a straight line',
      drawThrough(
        [
          [0, 0],
          [80, 6],
        ],
        1,
      ),
    ],
    [
      'an arch',
      drawThrough([
        [0, 30],
        [20, 0],
        [40, 30],
      ]),
    ],
    ['a circle', drawCircle(25)],
  ])('finds no shape in %s', (_name, points) => {
    expect(recogniseShape(points)).toBeNull();
  });
});
