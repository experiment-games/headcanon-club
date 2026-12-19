import { describe, expect, it } from 'vitest';
import { wear } from '../clothing/wardrobe';
import { createSculptor, type Solid } from '../drawing/solids';
import type { Point3D } from '../types';
import { addHair } from './hair';
import { HAIR_STYLES } from './looks';

const HEAD: Point3D = { x: 0.5, y: 0.5, z: 40.5 };

/** How far hair can come forward next to the face, from the middle of the head. In tiles. */
const SIDEBURNS = 0.06;

function build(style: number): Solid[] {
  const { model, sculptor } = createSculptor();
  addHair(sculptor, { body: 0, skin: '#c98d63', hair: '#2b2238', style, clothes: wear({}) }, HEAD);

  return model.solids;
}

describe('hair', () => {
  it.each(HAIR_STYLES.map((name, style) => ({ name, style })))('$name: stays out of the face', ({ style }) => {
    const besideFace = build(style).filter(({ maxZ }) => maxZ <= HEAD.z + 1);
    const reach = besideFace.flatMap(({ bottom }) => bottom.map(([x]) => x - HEAD.x));

    expect(Math.max(0, ...reach)).toBeLessThanOrEqual(SIDEBURNS);
  });

  it('is only missing for someone who is bald', () => {
    expect(HAIR_STYLES.filter((_name, style) => build(style).length === 0)).toEqual(['Bald']);
  });
});
