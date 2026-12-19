import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { type MagicShape, recogniseShape } from './shapes';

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

/** Goes around from the middle, which isn't quite where it should be if the hand shakes. */
function drawSpiral(rounds: number, radius: number, shake = 0): Vector[] {
  return Array.from({ length: 90 }, (_value, i) => {
    const amount = i / 89;
    const angle = amount * rounds * Math.PI * 2;
    const distance = radius * amount + Math.sin(i * 5) * shake;

    return [Math.cos(angle) * distance, Math.sin(angle) * distance * 0.9];
  });
}

const LEFT: Vector = [0, 0];
const RIGHT: Vector = [70, 4];
const BELOW: Vector = [3, 60];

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

  it.each<[string, MagicShape, Vector[]]>([
    ['a straight line', 'across', [LEFT, RIGHT]],
    ['one from right to left', 'across', [RIGHT, LEFT]],
    ['a line down', 'down', [LEFT, BELOW]],
    ['a line up', 'down', [BELOW, LEFT]],
    ['a hill', 'hill', [LEFT, [35, -40], RIGHT]],
    ['a steep hill', 'hill', [LEFT, [10, -45], [22, 2]]],
    ['a hill with one short side', 'hill', [LEFT, [35, -40], [55, -18]]],
    ['a valley', 'valley', [LEFT, [35, 40], RIGHT]],
    ['a valley from right to left', 'valley', [RIGHT, [35, 40], LEFT]],
  ])('finds the shape of %s', (_name, shape, corners) => {
    expect(recogniseShape(drawThrough(corners))).toBe(shape);
    expect(recogniseShape(drawThrough(corners, 1))).toBe(shape);
  });

  it.each<[string, Vector[]]>([
    ['a perfect one', drawCircle(25)],
    ['one in the other direction', drawCircle(25).toReversed()],
    ['one that is not closed', drawCircle(25).slice(0, 35)],
    ['one that goes on too far', [...drawCircle(25), ...drawCircle(27).slice(0, 12)]],
    ['one that ends inside', drawCircle(25).map(([x, y], i): Vector => [x * (1 - i / 160), y * (1 - i / 160)])],
    ['a flat one', drawCircle(25).map(([x, y]) => [x, y * 0.6])],
  ])('finds a circle in %s', (_name, points) => {
    expect(recogniseShape(points)).toBe('circle');
  });

  it.each<[string, Vector[]]>([
    ['a short one', drawSpiral(1.6, 22)],
    ['a long one', drawSpiral(4, 40)],
    ['one from the outside in', drawSpiral(2.5, 30).toReversed()],
    ['one in the other direction', drawSpiral(2, 30).map(([x, y]) => [x, -y])],
    ['a small one', drawSpiral(2, 12)],
    ['one from a shaky hand', drawSpiral(2.5, 30, 1.5)],
    ['a flat one', drawSpiral(2.5, 30).map(([x, y]) => [x, y * 0.65])],
  ])('finds a spiral in %s', (_name, points) => {
    expect(recogniseShape(points)).toBe('spiral');
  });

  it.each<[string, Vector[]]>([
    ['nothing', []],
    ['the same circle twice', [...drawCircle(25), ...drawCircle(25)]],
    ['a dot', [[5, 5]]],
    ['a tiny scribble', drawWave(8, 4, 3)],
    [
      'a slanted line',
      drawThrough([
        [0, 0],
        [40, 40],
      ]),
    ],
    ['half a circle that is open at the side', drawCircle(25).slice(10, 31)],
    ['a line that goes around many times', [...drawCircle(25), ...drawCircle(22), ...drawCircle(20)]],
  ])('finds no shape in %s', (_name, points) => {
    expect(recogniseShape(points)).toBeNull();
  });
});
