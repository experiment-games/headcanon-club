import { describe, expect, it } from 'vitest';
import { TILE_HALF_HEIGHT } from '../../config';
import type { ShapeBuilder } from '../definition';
import { rotatePoint } from '../geometry';
import tank from './tank';

/** Corners of a box: x and y in tiles, z in pixels. */
interface BoxBounds {
  minX: number;
  minY: number;
  minZ: number;
  maxX: number;
  maxY: number;
  maxZ: number;
}

/** Builds the fish tank, and returns its glass and everything that was added between the water and the glass. */
function buildTank(frame: number): { glass: BoxBounds; contents: BoxBounds[] } {
  const contents: BoxBounds[] = [];
  const glasses: BoxBounds[] = [];
  let isInWater = false;

  const shapes: ShapeBuilder = {
    addHollowBox() {
      isInWater = true;
    },
    addBox(minX, minY, minZ, maxX, maxY, maxZ) {
      if (isInWater) {
        contents.push({ minX, minY, minZ, maxX, maxY, maxZ });
      }
    },
    addGlass(minX, minY, minZ, maxX, maxY, maxZ) {
      isInWater = false;
      glasses.push({ minX, minY, minZ, maxX, maxY, maxZ });
    },
    startShape() {},
    turnParts: (_pivot, _turn, addParts) => addParts(),
    shakeOffSnow: (addParts) => addParts(),
    addCylinder() {},
    addPrism() {},
    addBall() {},
    addJelly() {},
    addLeaf() {},
    addMark() {},
  };

  tank.build(shapes, 0, frame);

  return { glass: glasses[0], contents };
}

const frames = Array.from({ length: tank.frameCount }, (_value, i) => i);

describe('the fish tank', () => {
  it.each(frames)('keeps everything in the water in frame %i', (frame) => {
    const { glass, contents } = buildTank(frame);
    expect(contents.length).toBeGreaterThan(0);

    for (const box of contents) {
      expect(Math.min(box.minX - glass.minX, box.minY - glass.minY, box.minZ - glass.minZ)).toBeGreaterThanOrEqual(0);
      expect(Math.min(glass.maxX - box.maxX, glass.maxY - box.maxY, glass.maxZ - box.maxZ)).toBeGreaterThanOrEqual(0);
    }
  });

  it.each(frames)('keeps everything visible below the lid from every side in frame %i', (frame) => {
    const { glass, contents } = buildTank(frame);

    for (const box of contents) {
      for (const rotation of [0, 1, 2, 3]) {
        const [startX, startY] = rotatePoint(box.minX, box.minY, rotation, tank);
        const [endX, endY] = rotatePoint(box.maxX, box.maxY, rotation, tank);
        const nearestSide = Math.max(Math.min(startX, endX), Math.min(startY, endY));

        // The further something is from the front, the higher it appears on the screen.
        const distanceFromFront = glass.maxX - nearestSide;
        const heightOnScreen = box.maxZ + distanceFromFront * TILE_HALF_HEIGHT * 2;
        expect(heightOnScreen).toBeLessThanOrEqual(glass.maxZ);
      }
    }
  });
});
