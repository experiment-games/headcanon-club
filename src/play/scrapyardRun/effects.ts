import { TILE_LENGTH } from '../../config';
import { shadeColour } from '../../drawing/colour';
import type { Sculptor } from '../../drawing/solids';
import { INVENTOR } from '../../furniture/inventorShape';
import type { Point3D } from '../../types';

// What robots of the scrapyard have around them for a moment: stars, sparkles and puffs of dust.

const DUST = '#efe6d2';

/** A little twinkle of light. Its size is how far its points reach up and down, in pixels. */
export function addStar(
  { startShape, addBox }: Sculptor,
  { x, y, z }: Point3D,
  size: number,
  colour = INVENTOR.lampOn,
): void {
  const reach = (size * 0.8) / TILE_LENGTH;
  const half = 0.5 / TILE_LENGTH;
  const glow = { isGlowing: true };
  startShape();
  addBox(x - half, y - half, z - size, x + half, y + half, z + size, colour, glow);
  addBox(x - reach, y - half, z - 0.5, x + reach, y + half, z + 0.5, colour, glow);
  addBox(x - half, y - reach, z - 0.5, x + half, y + reach, z + 0.5, colour, glow);
}

/** Stars that go around a point in a ring that hangs a little askew, a third of the way in four frames. */
export function addStarRing(sculptor: Sculptor, middle: Point3D, radius: number, frame: number, size = 2): void {
  const starCount = 3;

  for (let i = 0; i < starCount; i++) {
    const angle = ((frame / 4 + i) / starCount) * Math.PI * 2;
    const star = {
      x: middle.x + Math.cos(angle) * radius,
      y: middle.y + Math.sin(angle) * radius,
      z: middle.z + Math.sin(angle) * 1.5,
    };
    addStar(sculptor, star, i === 0 ? size + 1 : size);
  }
}

/** A puff of dust or steam. Its size is its radius in pixels. */
export function addPuff({ startShape, addBall }: Sculptor, middle: Point3D, size: number, colour = DUST): void {
  startShape();
  addBall(middle, { x: size / TILE_LENGTH, y: size / TILE_LENGTH, z: size * 0.8 }, colour);
  addBall(
    { x: middle.x - (size * 0.5) / TILE_LENGTH, y: middle.y + (size * 0.4) / TILE_LENGTH, z: middle.z - size * 0.2 },
    { x: (size * 0.7) / TILE_LENGTH, y: (size * 0.7) / TILE_LENGTH, z: size * 0.55 },
    shadeColour(colour, -0.06),
  );
}
