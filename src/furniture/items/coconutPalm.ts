import { mixColours, shadeColour } from '../../drawing/colour';
import { GROUNDS } from '../../drawing/ground';
import type { Point3D } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';

const TRUNK = '#b98a55';
const DARK_LEAF = '#3f9a4c';
const LIGHT_LEAF = '#8fd05a';
const COCONUT = '#7a4a2c';

const PART_COUNT = 10;
const PART_HEIGHT = 6;

/** The foot is on the first tile, and the leaves hang over all four. */
const FOOT = { x: 0.62, y: 0.62 };
const CROWN = { x: 1.1, y: 0.95, z: PART_COUNT * PART_HEIGHT };

/**
 * Leaves in two layers, the long old ones and the young ones above them: how many, how long, how far they rise
 * above the crown, how far their tip is above it, and where they start around it.
 */
const LAYERS = [
  { count: 7, length: 1.16, rise: 6, tip: -8, start: 0.25, light: 0.15 },
  { count: 5, length: 0.72, rise: 11, tip: 7, start: 0.7, light: 0.8 },
];

/** Adds a leaf that bends: up from the crown, and down again towards its tip. */
function addFrond(
  { startShape, addLeaf }: ShapeBuilder,
  angle: number,
  layer: (typeof LAYERS)[number],
  colour: string,
) {
  const { length, rise, tip } = layer;
  const getPoint = (distance: number, z: number): Point3D => ({
    x: CROWN.x + Math.cos(angle) * distance * length,
    y: CROWN.y + Math.sin(angle) * distance * length,
    z: CROWN.z + z,
  });
  startShape();
  addLeaf(getPoint(0, 0), getPoint(0.62, rise), 0.46, colour);
  addLeaf(getPoint(0.4, rise * 0.85), getPoint(1, tip), 0.44, colour);
}

/** A tall palm for a beach. */
export default {
  name: 'Coconut palm',
  category: 'scenery',
  width: 2,
  depth: 2,
  blockedTiles: [[0, 0]],
  height: 84,
  build(shapes) {
    const { startShape, addCylinder, addBall } = shapes;
    startShape();
    addBall({ ...FOOT, z: 0 }, { x: 0.38, y: 0.38, z: 4 }, shadeColour(GROUNDS.sand.colour, -0.06), { minZ: 0 });

    // The trunk is made of rings. It is thick at its foot, and leans over more and more towards its top.
    for (let i = 0; i < PART_COUNT; i++) {
      const part = i / (PART_COUNT - 1);
      const lean = part ** 1.9;
      const x = FOOT.x + (CROWN.x - FOOT.x) * lean;
      const y = FOOT.y + (CROWN.y - FOOT.y) * lean;
      const radius = 0.1 + 0.07 * (1 - part) ** 2.5;
      startShape();
      addCylinder(x, y, radius, i * PART_HEIGHT, (i + 1) * PART_HEIGHT, shadeColour(TRUNK, i % 2 ? 0 : -0.08), {
        taper: -0.025,
      });
    }

    for (const [x, y, z] of [
      [0.15, -0.08, -3],
      [0.05, 0.15, -4],
      [-0.13, 0.03, -3],
      [0.02, -0.16, -5],
    ]) {
      startShape();
      addBall({ x: CROWN.x + x, y: CROWN.y + y, z: CROWN.z + z }, { x: 0.11, y: 0.11, z: 3.2 }, COCONUT);
    }

    for (const layer of LAYERS) {
      for (let i = 0; i < layer.count; i++) {
        const angle = layer.start + (i / layer.count) * Math.PI * 2;
        const colour = mixColours(DARK_LEAF, LIGHT_LEAF, layer.light + (i % 2) * 0.2);
        addFrond(shapes, angle, { ...layer, length: layer.length * (0.9 + ((i * 3) % 4) * 0.05) }, colour);
      }
    }
  },
} satisfies SolidDefinition;
