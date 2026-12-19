import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Point3D } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const LEAVES = '#4aa35c';
const POT = '#7c62c4';
const PETAL = '#f08bb8';
const POLLEN = '#ffd84a';

/** Balls of leaves: where they are, and how large. */
const CROWN: [centre: Point3D, radius: number][] = [
  [{ x: 0.36, y: 0.5, z: 35 }, 0.26],
  [{ x: 0.62, y: 0.36, z: 34 }, 0.24],
  [{ x: 0.6, y: 0.64, z: 33 }, 0.25],
  [{ x: 0.5, y: 0.5, z: 40 }, 0.24],
];

/** The wands that grow on it: where they come out of the leaves, and how they lean to the front and the side. */
const WANDS: { root: Point3D; forward: number; sideways: number }[] = [
  { root: { x: 0.5, y: 0.5, z: 43 }, forward: 0, sideways: 0 },
  { root: { x: 0.7, y: 0.5, z: 37 }, forward: -42, sideways: 0 },
  { root: { x: 0.54, y: 0.74, z: 37 }, forward: 0, sideways: -42 },
  { root: { x: 0.54, y: 0.26, z: 38 }, forward: 0, sideways: 42 },
  { root: { x: 0.3, y: 0.5, z: 38 }, forward: 42, sideways: 0 },
];

const STICK_LENGTH = 9;

function addWand({ startShape, addBox, addBall, turnParts }: ShapeBuilder, { x, y, z }: Point3D, isGlowing: boolean) {
  const tip = z + STICK_LENGTH + 2;
  startShape();
  addBox(x - 0.03, y - 0.03, z, x + 0.03, y + 0.03, z + STICK_LENGTH, '#8bbf4d');
  startShape();

  for (let i = 0; i < 5; i++) {
    turnParts({ x, y, z: tip }, { twist: i * 72 }, () =>
      addBall({ x: x + 0.1, y, z: tip }, { x: 0.075, y: 0.075, z: 1.6 }, PETAL),
    );
  }

  addBox(x - 0.05, y - 0.05, tip, x + 0.05, y + 0.05, tip + 2, POLLEN, { isGlowing });
}

/** Wands grow on it, with a flower at the tip. */
export default {
  name: 'Wand tree',
  category: 'work',
  searchWords: 'wand shop magic plant flower castle',
  width: 1,
  depth: 1,
  stateCount: 2,
  getLight: ({ state }) => (state ? { z: 44, radius: 60, colour: '#ffb3d4', intensity: 0.9 } : null),
  build(shapes, state) {
    const { startShape, addCylinder, addBall, turnParts } = shapes;
    startShape();
    addCylinder(0.5, 0.5, 0.24, 0, 12, POT, { taper: -0.07 });
    startShape();
    addCylinder(0.5, 0.5, 0.35, 12, 14, shadeColour(POT, 0.18));
    startShape();
    addCylinder(0.5, 0.5, 0.29, 14, 14.5, '#5b3a2c');
    startShape();
    addCylinder(0.5, 0.5, 0.07, 14, 32, COLOURS.darkWood, { taper: 0.01 });

    for (const [centre, radius] of CROWN) {
      const colour = mixColours(shadeColour(LEAVES, -0.14), COLOURS.lightLeaf, (centre.z - 33) / 9);
      startShape();
      addBall(centre, { x: radius, y: radius, z: radius * 22 }, colour);
    }

    for (const { root, forward, sideways } of WANDS) {
      turnParts(root, { forward, sideways }, () => addWand(shapes, root, state === 1));
    }
  },
} satisfies SolidDefinition;
