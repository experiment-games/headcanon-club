import type { ColouredBox } from '../drawing/turnedBoxes';
import type { Point3D } from '../types';

/** Things to carry, built around the middle of the hand. Like avatars, they look towards +x. */
const PROPS = {
  coffee: [
    { minX: -0.11, minY: -0.11, minZ: 0, maxX: 0.11, maxY: 0.11, maxZ: 5, colour: '#ee5a5a' },
    { minX: -0.07, minY: -0.07, minZ: 5, maxX: 0.07, maxY: 0.07, maxZ: 5.5, colour: '#6b3f24' },
  ],
  cake: [
    { minX: -0.16, minY: -0.16, minZ: 0, maxX: 0.16, maxY: 0.16, maxZ: 1, colour: '#fffdf6' },
    { minX: -0.11, minY: -0.11, minZ: 1, maxX: 0.11, maxY: 0.11, maxZ: 4, colour: '#8a5230' },
    { minX: -0.11, minY: -0.11, minZ: 4, maxX: 0.11, maxY: 0.11, maxZ: 6, colour: '#f7c6d9' },
    { minX: -0.04, minY: -0.04, minZ: 6, maxX: 0.04, maxY: 0.04, maxZ: 8, colour: '#e0433d' },
  ],
  book: [
    { minX: -0.06, minY: -0.15, minZ: 0, maxX: -0.03, maxY: 0.15, maxZ: 9, colour: '#5ec8ff' },
    { minX: -0.03, minY: -0.13, minZ: 0, maxX: 0.03, maxY: 0.13, maxZ: 8, colour: '#fffdf6' },
    { minX: 0.03, minY: -0.15, minZ: 0, maxX: 0.06, maxY: 0.15, maxZ: 9, colour: '#5ec8ff' },
    { minX: 0.06, minY: -0.08, minZ: 4, maxX: 0.07, maxY: 0.08, maxZ: 7, colour: '#ffc94d' },
  ],
  comic: [
    { minX: -0.02, minY: -0.16, minZ: 0, maxX: 0.02, maxY: 0.16, maxZ: 9, colour: '#ffc94d' },
    { minX: 0.02, minY: -0.11, minZ: 1, maxX: 0.03, maxY: 0.11, maxZ: 4, colour: '#4fd1b8' },
    { minX: 0.02, minY: -0.11, minZ: 5, maxX: 0.03, maxY: 0.11, maxZ: 8, colour: '#ee5a5a' },
  ],
} satisfies Record<string, ColouredBox[]>;

export type PropName = keyof typeof PROPS;

/** Builds a prop that rests on a hand. */
export function buildProp(name: PropName, hand: Point3D): ColouredBox[] {
  return PROPS[name].map(({ minX, minY, minZ, maxX, maxY, maxZ, colour }) => ({
    minX: minX + hand.x,
    minY: minY + hand.y,
    minZ: minZ + hand.z,
    maxX: maxX + hand.x,
    maxY: maxY + hand.y,
    maxZ: maxZ + hand.z,
    colour,
  }));
}
