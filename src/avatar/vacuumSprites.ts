import { createSculptor, type Sculptor } from '../drawing/solids';
import { createTurnedSprites, type SpriteSize } from '../drawing/turnedSprites';
import type { Sprite } from '../types';

export const VACUUM_SIZE: SpriteSize = { width: 26, height: 22, feetX: 13, feetY: 15 };

/** The light blinks between these. */
const LIGHT_COLOURS = ['#ff7a6b', '#4fd1b8'];
export const VACUUM_FRAME_COUNT = LIGHT_COLOURS.length;

const spriteCache = new Map<string, Sprite>();

/** Builds a robot vacuum that drives towards +x, with its bumper and light at the front. */
function buildVacuum({ startShape, addCylinder, addMark }: Sculptor, frame: number): void {
  // The bumper is a bit further forward than the body, so that it only sticks out at the front.
  startShape();
  addCylinder(0.54, 0.5, 0.35, 0, 3, '#4a4f78');

  startShape();
  addCylinder(0.5, 0.5, 0.35, 1, 5, '#d3d7e8', { bevel: 0.04 });
  addMark({ x: 0.72, y: 0.5, z: 5 }, 2, 1, LIGHT_COLOURS[frame]);

  // Sensor tower at the back
  startShape();
  addCylinder(0.38, 0.5, 0.11, 5, 7, '#8d96b3');
}

export function getVacuumSprite(facing: number, frame: number): Sprite {
  const key = `${facing}|${frame}`;
  let sprite = spriteCache.get(key);

  if (!sprite) {
    const { model, sculptor } = createSculptor();
    buildVacuum(sculptor, frame);
    [sprite] = createTurnedSprites(model, 1, facing, VACUUM_SIZE);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
