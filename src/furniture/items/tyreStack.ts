import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addCog, INVENTOR } from '../inventorShape';
import { addTyre } from '../scrapShape';
import { addSpring } from '../springShape';

const TYRE_HEIGHT = 6;

/** How far each next tyre of a stack is from the middle, in tiles, so that the stack looks piled up by hand. */
const SHIFTS = [
  [0, 0],
  [0.04, -0.03],
  [-0.03, 0.03],
  [0.03, 0.04],
  [-0.02, -0.03],
];

function addStack(shapes: ShapeBuilder, count: number, hub: string): void {
  for (let i = 0; i < count; i++) {
    const [shiftX, shiftY] = SHIFTS[i];
    const isOnTop = i === count - 1;
    addTyre(
      shapes,
      { x: 0.5 + shiftX, y: 0.5 + shiftY, z: i * TYRE_HEIGHT },
      { radius: 0.4, height: TYRE_HEIGHT, hub: isOnTop ? hub : undefined },
    );
  }
}

/** One tyre with its wheel still in it, and a little cog that leans against it. */
function buildOne(shapes: ShapeBuilder): void {
  addTyre(shapes, { x: 0.46, y: 0.5, z: 0 }, { radius: 0.42, height: TYRE_HEIGHT, hub: INVENTOR.brass });
}

/** Two small tyres next to each other, and a third one on top. */
function buildThreeSmall(shapes: ShapeBuilder): void {
  addTyre(shapes, { x: 0.5, y: 0.27, z: 0 }, { radius: 0.25, height: 5 });
  addTyre(shapes, { x: 0.5, y: 0.73, z: 0 }, { radius: 0.25, height: 5 });
  addTyre(shapes, { x: 0.5, y: 0.5, z: 5 }, { radius: 0.25, height: 5, hub: INVENTOR.red });
}

/** Three tyres with a spring that sticks out of them. */
function buildThree(shapes: ShapeBuilder): void {
  addStack(shapes, 3, INVENTOR.teal);
  addSpring(shapes, { x: 0.5, y: 0.52, z: 18 }, { radius: 0.1, height: 7, coils: 3, colour: '#c9d2e6' });
}

/** Five tyres, with a cog on top like a crown. */
function buildFive(shapes: ShapeBuilder): void {
  addStack(shapes, 5, INVENTOR.darkBrass);
  addCog(
    shapes,
    { x: 0.5, y: 0.5, z: 36 },
    { radius: 0.24, thickness: 0.1, toothCount: 8, colour: INVENTOR.brass, angle: 10, isTwoSided: true },
  );
}

const BUILDERS = [buildOne, buildThreeSmall, buildThree, buildFive];

/** Old tyres, piled up to keep the robots in. Its states are piles of different heights, from low to high. */
export default {
  category: 'scenery',
  width: 1,
  depth: 1,
  stateCount: BUILDERS.length,
  build(shapes, variant) {
    BUILDERS[variant](shapes);
  },
} satisfies SolidDefinition;
