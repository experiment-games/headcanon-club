import { shadeColour } from '../drawing/colour';
import { COLOURS } from '../drawing/palette';
import type { SeatPart, ShapeBuilder } from './definition';
import { addLegs } from './legShape';

const ARM_WIDTH = 0.16;

/** An upholstered seat of one tile deep for every place, with a cushion and a buttoned pillow for each. */
export function addSofa(shapes: ShapeBuilder, placeCount: number, fabric: string): void {
  const { startShape, addBox, addMark } = shapes;
  const cushion = shadeColour(fabric, 0.1);
  const button = shadeColour(fabric, -0.34);
  const end = placeCount - 0.08;

  addLegs(
    shapes,
    { minX: 0.1, minY: 0.1, maxX: 0.9, maxY: placeCount - 0.1 },
    { height: 3, thickness: 0.12, colour: COLOURS.darkWood },
  );
  startShape();
  addBox(0.08, 0.08, 3, 0.92, end, 8, shadeColour(fabric, -0.16), { chamfer: 0.03 });
  startShape('back');
  addBox(0.08, 0.08, 8, 0.27, end, 24, fabric, { chamfer: 0.04, bevel: 0.02 });

  for (let i = 0; i < placeCount; i++) {
    const minY = Math.max(i, 0.08 + ARM_WIDTH);
    const maxY = Math.min(i + 1, end - ARM_WIDTH);
    const middle = (minY + maxY) / 2;
    const buttonDistance = (maxY - minY) * 0.18;

    startShape();
    addBox(0.3, minY, 8, 0.94, maxY, 11, cushion, { chamfer: 0.04, bevel: 0.02 });
    startShape('back');
    addBox(0.27, minY, 11, 0.38, maxY, 25, cushion, { chamfer: 0.03, bevel: 0.02 });
    addMark({ x: 0.38, y: middle - buttonDistance, z: 18 }, 1, 2, button);
    addMark({ x: 0.38, y: middle + buttonDistance, z: 18 }, 1, 2, button);
  }

  const arms: [SeatPart, number][] = [
    ['leftArm', 0.08],
    ['rightArm', end - ARM_WIDTH],
  ];

  for (const [seatPart, minY] of arms) {
    const maxY = minY + ARM_WIDTH;
    startShape(seatPart);
    addBox(0.27, minY, 8, 0.93, maxY, 14, fabric, { chamfer: 0.03 });
    startShape(seatPart);
    addBox(0.25, minY - 0.02, 14, 0.95, maxY + 0.02, 17, cushion, { chamfer: 0.04, bevel: 0.025 });
  }
}
