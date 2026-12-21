import { addPole } from '../beamShape';
import { getNightVariant } from '../buildingShape';
import type { SolidDefinition } from '../definition';
import { addBulb, INVENTOR } from '../inventorShape';
import {
  addRobotBody,
  addRobotHead,
  addRobotWheel,
  ROBOT_BODY_HEIGHT,
  ROBOT_BODY_RADIUS,
  ROBOT_WHEEL_HEIGHT,
  type RobotLook,
} from '../robotShape';

const LOOK: RobotLook = { paint: '#4aa9d8', trim: INVENTOR.brass, lens: INVENTOR.cream };
const MIDDLE = { x: 0.5, y: 0.5 };
const FOOT_HEIGHT = 2;
const BODY_BOTTOM = FOOT_HEIGHT + ROBOT_WHEEL_HEIGHT;
const BODY_TOP = BODY_BOTTOM + ROBOT_BODY_HEIGHT;

/** How high it holds the bulb, at the bottom of the socket. */
const BULB_HEIGHT = 39;

/** A robot that holds up a bulb with both arms, and looks at it. The bulb glows when it is dark. */
export default {
  category: 'lights',
  foundAt: 'activity',
  collectedWith: 'scrapyardRun',
  width: 1,
  depth: 1,
  getVariant: getNightVariant,
  getLight: (_furniture, { isDark }) =>
    isDark ? { z: BULB_HEIGHT + 9, radius: 84, colour: '#ffd98a', intensity: 1 } : null,
  build(shapes, isLit) {
    const { startShape, addBall, addCylinder } = shapes;
    startShape();
    addCylinder(MIDDLE.x, MIDDLE.y, 0.36, 0, FOOT_HEIGHT, INVENTOR.darkBrass, { bevel: 0.04 });
    addRobotWheel(shapes, { ...MIDDLE, z: FOOT_HEIGHT - 1 }, LOOK.trim);
    addRobotBody(shapes, { ...MIDDLE, z: BODY_BOTTOM }, LOOK, isLit ? INVENTOR.lampOn : undefined);
    addRobotHead(shapes, { ...MIDDLE, z: BODY_TOP }, LOOK, {
      eye: isLit ? 'smile' : 'look',
      pupil: [0, -1],
      isGlowing: Boolean(isLit),
    });

    // Both arms go around the head, up to the cup that the bulb stands in
    for (const side of [-1, 1]) {
      const shoulder = { x: MIDDLE.x, y: MIDDLE.y + side * (ROBOT_BODY_RADIUS + 0.02), z: BODY_TOP - 3 };
      const elbow = { x: MIDDLE.x, y: MIDDLE.y + side * 0.46, z: BODY_TOP + 9 };
      const hand = { x: MIDDLE.x, y: MIDDLE.y + side * 0.17, z: BULB_HEIGHT - 1 };
      startShape();
      addPole(shapes, [shoulder, elbow], 0.045, INVENTOR.steel);
      addPole(shapes, [elbow, hand], 0.045, INVENTOR.steel);
      startShape();
      addBall(shoulder, { x: 0.065, y: 0.065, z: 1.6 }, LOOK.trim);
      startShape();
      addBall(elbow, { x: 0.07, y: 0.07, z: 1.7 }, LOOK.trim);
    }

    startShape();
    addCylinder(MIDDLE.x, MIDDLE.y, 0.13, BULB_HEIGHT - 3, BULB_HEIGHT, INVENTOR.darkBrass, { taper: -0.1 });
    addCylinder(MIDDLE.x, MIDDLE.y, 0.23, BULB_HEIGHT, BULB_HEIGHT + 2, INVENTOR.brass);
    addBulb(shapes, { ...MIDDLE, z: BULB_HEIGHT }, 0.25, Boolean(isLit));
  },
} satisfies SolidDefinition;
