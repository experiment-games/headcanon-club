import { describe, expect, it } from 'vitest';
import type { Vector } from '../types';
import { projectPoint } from './pixels';
import { Raster } from './raster';
import type { Frame, Surface } from './scene';
import { findSnow } from './snow';
import { createSculptor, type Sculptor, type Solid } from './solids';

const ORIGIN: Vector = [20, 40];

const FRAME: Frame = {
  width: 40,
  height: 60,
  origin: ORIGIN,
  toScene: (point) => point,
  toModel: (point) => point,
  spriteCount: 1,
  getSpriteIndex: () => 0,
};

function drawTop(raster: Raster<Surface>, solid: Solid): void {
  const points = solid.top.map(([x, y]) => projectPoint(ORIGIN, x, y, solid.maxZ));
  const depths = solid.top.map(([x, y]) => x + y);
  raster.fill(points, depths, { part: solid, isTop: true, normal: { x: 0, y: 0, z: 1 } });
}

/** Whether there is snow on the middle of the first part of a model. */
function hasSnowOnFirstPart(build: (sculptor: Sculptor) => void): boolean {
  const { model, sculptor } = createSculptor();
  build(sculptor);
  const [solid] = model.solids;
  const raster = new Raster<Surface>(FRAME.width, FRAME.height);
  drawTop(raster, solid);
  const [x, y] = projectPoint(ORIGIN, 0.5, 0.5, solid.maxZ).map(Math.floor);

  return findSnow(raster, model, FRAME)[raster.getIndex(x, y)] === 1;
}

describe('snow', () => {
  it('lies on what is under the sky', () => {
    expect(hasSnowOnFirstPart(({ addBox }) => addBox(0, 0, 0, 1, 1, 10, '#ffffff'))).toBe(true);
  });

  it('does not lie under a roof', () => {
    const hasSnow = hasSnowOnFirstPart(({ addBox }) => {
      addBox(0, 0, 0, 1, 1, 10, '#ffffff');
      addBox(0, 0, 30, 1, 1, 32, '#ffffff');
    });

    expect(hasSnow).toBe(false);
  });

  it('does not lie under the slanted side of a roof', () => {
    const hasSnow = hasSnowOnFirstPart(({ addBox }) => {
      addBox(0, 0, 0, 1, 1, 10, '#ffffff');
      addBox(0, 0, 30, 1.8, 1.8, 60, '#ffffff', { taper: 0.85 });
    });

    expect(hasSnow).toBe(false);
  });

  it('does not lie under glass', () => {
    const hasSnow = hasSnowOnFirstPart(({ addBox, addGlass }) => {
      addBox(0, 0, 0, 1, 1, 10, '#ffffff');
      addGlass(0, 0, 0, 1, 1, 32, '#ffffff', 0.5);
    });

    expect(hasSnow).toBe(false);
  });

  it('does not stay on an animal', () => {
    const hasSnow = hasSnowOnFirstPart(({ addBox, shakeOffSnow }) =>
      shakeOffSnow(() => addBox(0, 0, 0, 1, 1, 10, '#ffffff')),
    );

    expect(hasSnow).toBe(false);
  });

  it('melts on what gives off light', () => {
    const hasSnow = hasSnowOnFirstPart(({ addBox }) => addBox(0, 0, 0, 1, 1, 10, '#ffffff', { isGlowing: true }));

    expect(hasSnow).toBe(false);
  });
});
