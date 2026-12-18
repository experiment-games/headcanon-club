import { describe, expect, it } from 'vitest';
import { TILE_HALF_HEIGHT } from '../config';
import type { BoxBounds } from '../types';
import { CATALOGUE, type ShapeBuilder } from './catalogue';
import { rotatePoint } from './geometry';

/** Builds the fish tank, and returns its glass and everything that was added between the water and the glass. */
function buildTank(frame: number): { glass: BoxBounds; contents: BoxBounds[] } {
  const boxes: BoxBounds[] = [];
  const glasses: BoxBounds[] = [];
  const shapes: ShapeBuilder = {
    addBox(minX, minY, minZ, maxX, maxY, maxZ) {
      boxes.push({ minX, minY, minZ, maxX, maxY, maxZ });
    },
    addGlass(minX, minY, minZ, maxX, maxY, maxZ) {
      glasses.push({ minX, minY, minZ, maxX, maxY, maxZ });
    },
    addTaperedBox() {},
    addLeaf() {},
  };

  const definition = CATALOGUE.tank;

  if (!definition.isFlat && !definition.isOnWall) {
    definition.build(shapes, 0, frame);
  }

  // Leave out the base and the water at the start, and the lid at the end.
  return { glass: glasses[0], contents: boxes.slice(2, -1) };
}

const frames = Array.from({ length: CATALOGUE.tank.frameCount ?? 1 }, (_value, i) => i);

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
        const [startX, startY] = rotatePoint(box.minX, box.minY, rotation, CATALOGUE.tank);
        const [endX, endY] = rotatePoint(box.maxX, box.maxY, rotation, CATALOGUE.tank);
        const nearestSide = Math.max(Math.min(startX, endX), Math.min(startY, endY));

        // The further something is from the front, the higher it appears on the screen.
        const distanceFromFront = glass.maxX - nearestSide;
        const heightOnScreen = box.maxZ + distanceFromFront * TILE_HALF_HEIGHT * 2;
        expect(heightOnScreen).toBeLessThanOrEqual(glass.maxZ);
      }
    }
  });
});
