import { shadeColour } from '../../drawing/colour';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addBulb, addCog, addCrate, INVENTOR } from '../inventorShape';
import { addToolbox, WOOD } from '../scrapShape';

/** A cog that lies flat, as if someone put it down for a moment. */
function addLyingCog(shapes: ShapeBuilder, x: number, y: number, z: number, colour: string): void {
  shapes.turnParts({ x, y, z }, { forward: 90 }, () =>
    addCog(shapes, { x, y, z }, { radius: 0.2, thickness: 0.08, toothCount: 7, colour, isTwoSided: true }),
  );
}

/** A toolbox, with a cog on its lid. */
function buildToolbox(shapes: ShapeBuilder): void {
  addToolbox(shapes, { x: 0.5, y: 0.5, z: 0 }, INVENTOR.red);
  addLyingCog(shapes, 0.5, 0.74, 8.6, INVENTOR.brass);
}

/** A low crate with a toolbox on it. */
function buildLowCrate(shapes: ShapeBuilder): void {
  addCrate(shapes, { x: 0.5, y: 0.5, z: 0 }, { halfWidth: 0.4, height: 9, colour: WOOD });
  addLyingCog(shapes, 0.44, 0.44, 10, INVENTOR.copper);
}

/** Two crates, the upper one a little turned, and a bulb that is kept on top. */
function buildTwoCrates(shapes: ShapeBuilder): void {
  addCrate(shapes, { x: 0.5, y: 0.5, z: 0 }, { halfWidth: 0.42, height: 12, colour: WOOD });
  shapes.turnParts({ x: 0.5, y: 0.5, z: 12 }, { twist: 18 }, () =>
    addCrate(
      shapes,
      { x: 0.5, y: 0.5, z: 12 },
      { halfWidth: 0.32, height: 10, colour: shadeColour(INVENTOR.teal, -0.05) },
    ),
  );
  addBulb(shapes, { x: 0.5, y: 0.5, z: 22 }, 0.13, false);
}

/** A barrel on a crate, with a funnel in it. */
function buildBarrel(shapes: ShapeBuilder): void {
  const { startShape, addCylinder } = shapes;
  addCrate(shapes, { x: 0.5, y: 0.5, z: 0 }, { halfWidth: 0.43, height: 13, colour: WOOD });
  startShape();
  addCylinder(0.5, 0.5, 0.33, 13, 33, INVENTOR.teal, { bevel: 0.04 });

  for (const z of [15, 28]) {
    addCylinder(0.5, 0.5, 0.345, z, z + 2, INVENTOR.brass);
  }

  startShape();
  addCylinder(0.5, 0.5, 0.26, 33, 33.5, shadeColour(INVENTOR.teal, -0.3));
  startShape();
  addCylinder(0.5, 0.5, 0.05, 33, 36, INVENTOR.brass);
  addCylinder(0.5, 0.5, 0.05, 36, 41, INVENTOR.brass, { taper: -0.14 });
  startShape();
  addCylinder(0.5, 0.5, 0.15, 41, 41.5, INVENTOR.darkBrass);
}

const BUILDERS = [buildToolbox, buildLowCrate, buildTwoCrates, buildBarrel];

/** Crates and boxes of the yard, with what was left on them. Its states are piles of different heights, from low to high. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: BUILDERS.length,
  build(shapes, variant) {
    BUILDERS[variant](shapes);
  },
} satisfies SolidDefinition;
