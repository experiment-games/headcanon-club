import { addPole } from '../beamShape';
import type { SolidDefinition } from '../definition';
import { addBrickWall, addMoss, COPING, DRAIN, WALL_BAND, WALL_TOPS, type WallPart } from '../drainShape';

const WALL: WallPart = { ...WALL_BAND, start: 0, end: 1, top: WALL_TOPS.middle };

/** Where the pipe is across the wall, in tiles, and how high its middle is, in pixels. */
const PIPE = { x: (WALL.back + WALL.front) / 2, z: WALL.top + COPING + 3, radius: 0.075 };

/** A low wall of bricks in the storm drains with a pipe along its top. In state 1, the pipe has a wheel to turn. */
export default {
  category: 'scenery',
  isBuilding: true,
  width: 1,
  depth: 1,
  stateCount: 2,
  build(shapes, variant) {
    const { startShape, addCylinder, addBox } = shapes;
    addBrickWall(shapes, WALL, 11 + variant);
    addMoss(shapes, WALL, 4 + variant);

    // The pipe goes on to the edges, so that pipes next to each other are one
    startShape();
    addPole(
      shapes,
      [
        { x: PIPE.x, y: 0, z: PIPE.z },
        { x: PIPE.x, y: 1, z: PIPE.z },
      ],
      PIPE.radius,
      DRAIN.lightIron,
    );

    // A clamp that holds it on the wall
    startShape();
    addBox(PIPE.x - 0.1, 0.2, WALL.top + COPING, PIPE.x + 0.1, 0.26, PIPE.z + 3, DRAIN.iron);

    if (variant === 1) {
      startShape();
      addBox(PIPE.x - 0.1, 0.42, PIPE.z - 3, PIPE.x + 0.1, 0.58, PIPE.z + 3, DRAIN.iron, { bevel: 0.02 });
      addCylinder(PIPE.x, 0.5, 0.035, PIPE.z + 3, PIPE.z + 7, DRAIN.iron);
      startShape();
      addCylinder(PIPE.x, 0.5, 0.17, PIPE.z + 7, PIPE.z + 8.5, DRAIN.pink, { bevel: 0.04 });
      startShape();
      addCylinder(PIPE.x, 0.5, 0.05, PIPE.z + 8.5, PIPE.z + 9.5, DRAIN.iron);
    }
  },
} satisfies SolidDefinition;
