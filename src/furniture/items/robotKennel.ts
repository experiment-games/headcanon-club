import { shadeColour } from '../../drawing/colour';
import { createDoorLight, getNightVariant } from '../buildingShape';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, addPipe, INVENTOR } from '../inventorShape';

// A kennel in the shape of the head of a friendly robot. Its eyes are windows, and its mouth is the door.

const TIN = '#7fc4c0';
const MIDDLE = 2.5;
const HEAD = { minX: 0.4, minY: 0.5, maxX: 3.4, maxY: 4.5, bottom: 4, top: 88 };
const MOUTH = { start: 1.8, end: 3.2, top: 46 };
const EYES = [1.45, 3.55];
const EYE_HEIGHT = 64;

function addEye({ startShape, addCylinder, addMark, turnParts }: ShapeBuilder, y: number, isLit: boolean): void {
  const centre = { x: HEAD.maxX, y, z: EYE_HEIGHT };

  turnParts(centre, { forward: -90 }, () => {
    startShape();
    addCylinder(centre.x, y, 0.6, centre.z, centre.z + 2.4, INVENTOR.brass);
    startShape();
    addCylinder(centre.x, y, 0.47, centre.z + 2.4, centre.z + 3, isLit ? '#ffe08a' : '#dff6ff', { isGlowing: isLit });
    startShape();
    addCylinder(centre.x, y, 0.2, centre.z + 3, centre.z + 3.4, INVENTOR.darkIron);
  });

  addMark({ x: HEAD.maxX + 0.17, y: y - 0.08, z: EYE_HEIGHT + 3 }, 2, 2, '#ffffff');
}

function addMouth({ startShape, addBox, addMark }: ShapeBuilder, isLit: boolean): void {
  const { maxX } = HEAD;
  const { start, end, top } = MOUTH;
  startShape();
  addBox(maxX, start - 0.3, 4, maxX + 0.1, end + 0.3, top + 6, INVENTOR.brass, { chamfer: 0.02 });
  startShape();
  addBox(maxX + 0.1, start, 4, maxX + 0.12, end, top, isLit ? '#ffcf7a' : INVENTOR.darkIron, { isGlowing: isLit });

  // A row of teeth at the top, like a gate that is open
  for (let i = 0; i < 5; i++) {
    const y = start + 0.06 + i * 0.27;
    startShape();
    addBox(maxX + 0.12, y, top - 8, maxX + 0.18, y + 0.2, top, INVENTOR.cream);
  }

  startShape();
  addBox(maxX, start - 0.4, 0, maxX + 0.5, end + 0.4, 3, INVENTOR.steel, { bevel: 0.03 });

  for (const y of [start - 0.15, end + 0.15]) {
    for (const z of [12, 28, 42]) {
      addMark({ x: maxX + 0.1, y, z }, 1, 1, INVENTOR.darkBrass);
    }
  }
}

export default {
  name: 'Robot kennel',
  category: 'scenery',
  width: 4,
  depth: 5,
  height: 136,
  entrance: [4, 2],
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) => (isDark ? createDoorLight([4.2, MIDDLE]) : null),
  build(shapes, variant) {
    const { startShape, addBox, addBall, addCylinder, addMark, turnParts } = shapes;
    const isLit = variant === 1;
    const { minX, minY, maxX, maxY, bottom, top } = HEAD;

    startShape();
    addBox(minX - 0.14, minY - 0.14, 0, maxX + 0.1, maxY + 0.14, bottom, INVENTOR.iron, { chamfer: 0.2 });
    startShape();
    addBox(minX, minY, bottom, maxX, maxY, 82, TIN, { chamfer: 0.24 });
    addBox(minX, minY, 82, maxX, maxY, top, TIN, { chamfer: 0.24, taper: 0.16 });

    // The seams between the plates, with rivets
    for (const z of [50, 78]) {
      startShape();
      addBox(minX - 0.03, minY - 0.03, z, maxX + 0.03, maxY + 0.03, z + 3, shadeColour(TIN, -0.18), { chamfer: 0.25 });
    }

    for (let y = minY + 0.4; y < maxY - 0.2; y += 0.4) {
      addMark({ x: maxX + 0.03, y, z: 79.5 }, 1, 1, INVENTOR.cream);
    }

    for (let x = minX + 0.4; x < maxX - 0.2; x += 0.4) {
      addMark({ x, y: maxY + 0.03, z: 79.5 }, 1, 1, INVENTOR.cream);
      addMark({ x, y: maxY + 0.03, z: 51.5 }, 1, 1, INVENTOR.cream);
    }

    EYES.forEach((y) => addEye(shapes, y, isLit));
    addMouth(shapes, isLit);

    // Cheeks, an ear with a cog on it, and a cap with an antenna
    for (const y of [0.98, 4.02]) {
      turnParts({ x: maxX, y, z: 34 }, { forward: -90 }, () => {
        startShape();
        addCylinder(maxX, y, 0.28, 34, 35.4, '#f08b8b');
      });
    }

    startShape();
    addBox(1.5, maxY, 52, 2.3, maxY + 0.3, 70, INVENTOR.copper, { chamfer: 0.06 });
    startShape();
    addCylinder(1.9, maxY + 0.18, 0.1, 70, 92, INVENTOR.steel);
    startShape();
    addBall({ x: 1.9, y: maxY + 0.18, z: 94 }, { x: 0.16, y: 0.16, z: 3.4 }, INVENTOR.red);

    startShape();
    addBox(1.1, 1.5, top, 2.7, 3.5, top + 7, INVENTOR.copper, { chamfer: 0.2, taper: 0.1 });
    addPipe(
      shapes,
      [
        { x: 1.9, y: MIDDLE, z: top + 7 },
        { x: 1.9, y: MIDDLE, z: top + 22 },
        { x: 1.9, y: MIDDLE + 0.3, z: top + 30 },
      ],
      0.08,
      INVENTOR.steel,
    );
    startShape();
    addBall({ x: 1.9, y: MIDDLE + 0.34, z: top + 34 }, { x: 0.26, y: 0.26, z: 5.4 }, isLit ? '#ffd75e' : '#ffb347');
    addCog(
      shapes,
      { x: 2.72, y: MIDDLE, z: top + 6 },
      { radius: 0.36, thickness: 0.14, toothCount: 9, colour: INVENTOR.brass },
    );
  },
} satisfies SolidDefinition;
