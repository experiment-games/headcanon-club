import { shadeColour } from '../../drawing/colour';
import type { Point3D } from '../../types';
import { addRope } from '../beamShape';
import { getNightVariant } from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, addCrate, INVENTOR } from '../inventorShape';

const PAINT = '#4aa9d8';
const BOOM = '#f2b233';
const STRIPE = '#3b3a5a';
const GLASS = '#cdeef8';
const LIT_GLASS = '#ffe08a';

const CABIN = { minX: 0.36, maxX: 1.5, minY: 0.26, maxY: 1.3, bottom: 16, top: 47 };
const MIDDLE = 0.93;

/** The arm leans over the crates, from the roof of the cabin to the wheel that the cable runs over. */
const FOOT: Point3D = { x: MIDDLE, y: 1.02, z: 51 };
const TIP: Point3D = { x: MIDDLE, y: 2.4, z: 99 };

/** The crate that hangs on the hook. */
const LOAD = { halfWidth: 0.29, bottom: 43, height: 14 };
const HOOK = LOAD.bottom + LOAD.height + 9;

/** Tracks like those of a digger, with wheels in them. */
function addTracks({ startShape, addBox, addCylinder, turnParts }: ShapeBuilder): void {
  for (const [minX, face] of [
    [0.12, 0.12],
    [1.42, 1.8],
  ]) {
    startShape();
    addBox(minX, 0.08, 0, minX + 0.38, 1.66, 10, INVENTOR.darkIron, { chamfer: 0.05, bevel: 0.05 });

    for (const y of [0.34, 0.87, 1.4]) {
      const hub = { x: face, y, z: 5 };
      turnParts(hub, { forward: face > 1 ? -90 : 90 }, () => {
        startShape();
        addCylinder(hub.x, hub.y, 0.17, hub.z - 0.4, hub.z + 0.8, INVENTOR.steel);
        startShape();
        addCylinder(hub.x, hub.y, 0.07, hub.z + 0.8, hub.z + 1.4, INVENTOR.brass);
      });
    }
  }

  startShape();
  addBox(0.3, 0.2, 9, 1.6, 1.52, 13, INVENTOR.brass, { chamfer: 0.08 });
  startShape();
  addCylinder(MIDDLE, 0.8, 0.52, 13, CABIN.bottom, INVENTOR.iron);
}

function addCabin(shapes: ShapeBuilder, isLit: boolean): void {
  const { startShape, addBox, addBall, addCylinder, addMark } = shapes;
  const { minX, maxX, minY, maxY, bottom, top } = CABIN;
  const glass = isLit ? LIT_GLASS : GLASS;
  startShape();
  addBox(minX, minY, bottom, maxX, maxY, top, PAINT, { chamfer: 0.06 });
  startShape();
  addBox(minX - 0.02, minY - 0.02, bottom + 6, maxX + 0.02, maxY + 0.02, bottom + 9, INVENTOR.cream, {
    chamfer: 0.07,
  });

  // A wide window at the front, and one in the door and in the other side
  startShape();
  addBox(maxX, minY + 0.14, bottom + 13, maxX + 0.03, maxY - 0.14, top - 4, glass, { isGlowing: isLit });
  addMark({ x: maxX + 0.03, y: minY + 0.3, z: top - 8 }, 2, 4, '#ffffff');
  startShape();
  addBox(0.56, maxY, bottom + 1, 1.2, maxY + 0.03, top - 3, shadeColour(PAINT, -0.22));
  startShape();
  addBox(0.66, maxY + 0.03, bottom + 14, 1.1, maxY + 0.05, top - 6, glass, { isGlowing: isLit });
  addMark({ x: 0.64, y: maxY + 0.03, z: bottom + 11 }, 1, 3, INVENTOR.paleBrass);
  startShape();
  addBox(0.58, minY - 0.03, bottom + 14, 1.26, minY, top - 5, glass, { isGlowing: isLit });
  startShape();
  addBox(minX - 0.03, 0.5, bottom + 14, minX, 1.06, top - 5, glass, { isGlowing: isLit });

  // The roof, with a lamp that warns and a pipe for the smoke
  startShape();
  addBox(minX - 0.08, minY - 0.08, top, maxX + 0.1, maxY + 0.08, top + 4, INVENTOR.cream, {
    chamfer: 0.08,
    bevel: 0.05,
  });
  startShape();
  addCylinder(1.3, 0.46, 0.08, top + 4, top + 6, INVENTOR.darkIron);
  addBall({ x: 1.3, y: 0.46, z: top + 8 }, { x: 0.09, y: 0.09, z: 2.6 }, '#ff9f43', { minZ: top + 6 });
  startShape();
  addCylinder(0.56, 0.46, 0.07, top + 4, top + 17, INVENTOR.iron);
  startShape();
  addCylinder(0.56, 0.46, 0.1, top + 15, top + 19, INVENTOR.darkIron, { taper: -0.02 });

  addCog(
    shapes,
    { x: maxX + 0.07, y: 0.88, z: bottom + 3 },
    { radius: 0.2, thickness: 0.08, toothCount: 8, colour: INVENTOR.brass },
  );
}

function addArm(shapes: ShapeBuilder): void {
  const { startShape, addBox, addBall, addCylinder, turnParts } = shapes;
  const getPoint = (share: number): Point3D => ({
    x: MIDDLE,
    y: FOOT.y + (TIP.y - FOOT.y) * share,
    z: FOOT.z + (TIP.z - FOOT.z) * share,
  });

  // What the arm turns on, and the post that its cable goes over
  startShape();
  addBox(MIDDLE - 0.2, 0.84, CABIN.top + 4, MIDDLE + 0.2, 1.2, CABIN.top + 9, INVENTOR.iron, { bevel: 0.04 });
  startShape();
  addBox(MIDDLE - 0.07, 0.5, CABIN.top + 4, MIDDLE + 0.07, 0.64, CABIN.top + 24, BOOM, { taper: [0.02, 0.02] });
  startShape();
  addRope(shapes, FOOT, TIP, 0.2, BOOM);

  for (const share of [0.2, 0.44, 0.68]) {
    startShape();
    addRope(shapes, getPoint(share), getPoint(share + 0.08), 0.22, STRIPE);
  }

  startShape();
  addRope(shapes, { x: MIDDLE, y: 0.57, z: CABIN.top + 23 }, getPoint(0.94), 0.045, STRIPE);

  turnParts(TIP, { forward: -90 }, () => {
    startShape();
    addCylinder(TIP.x, TIP.y, 0.2, TIP.z - 2.8, TIP.z + 2.8, INVENTOR.red);
    startShape();
    addCylinder(TIP.x, TIP.y, 0.08, TIP.z - 3.6, TIP.z + 3.6, INVENTOR.paleBrass);
  });

  // The cable, the hook and the ropes around the crate
  const hookY = TIP.y + 0.04;
  startShape();
  addBox(MIDDLE - 0.02, hookY - 0.02, HOOK + 2, MIDDLE + 0.02, hookY + 0.02, TIP.z - 3, STRIPE);
  startShape();
  addBall({ x: MIDDLE, y: hookY, z: HOOK + 2 }, { x: 0.1, y: 0.1, z: 3 }, INVENTOR.steel);
  startShape();

  for (const sideX of [-1, 1]) {
    for (const sideY of [-1, 1]) {
      const corner = {
        x: MIDDLE + sideX * (LOAD.halfWidth - 0.03),
        y: hookY + sideY * (LOAD.halfWidth - 0.03),
        z: LOAD.bottom + LOAD.height,
      };
      addRope(shapes, corner, { x: MIDDLE, y: hookY, z: HOOK }, 0.035, '#7a5a3c');
    }
  }

  addCrate(
    shapes,
    { x: MIDDLE, y: hookY, z: LOAD.bottom },
    { halfWidth: LOAD.halfWidth, height: LOAD.height, colour: INVENTOR.teal },
  );
}

/** A small crane on tracks, with the crates that it stacks. */
export default {
  name: 'Stacking crane',
  category: 'scenery',
  width: 2,
  depth: 3,
  height: 110,
  useTile: [2, 0],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: 34, position: [1.4, 0.8], radius: 70, colour: '#ffd98a', intensity: 0.8 } : null,
  build(shapes, variant) {
    addTracks(shapes);
    addCabin(shapes, variant === 1);
    addArm(shapes);

    // Two crates on the ground, and one on top of them
    addCrate(shapes, { x: 0.52, y: 2.52, z: 0 }, { halfWidth: 0.34, height: 15, colour: '#c98a4f' });
    addCrate(shapes, { x: 1.3, y: 2.44, z: 0 }, { halfWidth: 0.37, height: 17, colour: '#dba765' });
    addCrate(shapes, { x: 0.94, y: 2.5, z: 17 }, { halfWidth: 0.31, height: 13, colour: '#b9733f' });
  },
} satisfies SolidDefinition;
