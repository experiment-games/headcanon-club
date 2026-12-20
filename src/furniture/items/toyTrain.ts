import type { ShapeBuilder, SolidDefinition } from '../definition';
import { ON_OFF_SWITCH } from '../interactions';
import { INVENTOR } from '../inventorShape';

const FRAME_COUNT = 24;

/** The track is a ring that is longer than it is wide, around this point. */
const CENTRE = { x: 1, y: 1.5 };
const RADIUS = 0.62;
const STRAIGHT = 1;
const BEND = Math.PI * RADIUS;
const LAP = 2 * (STRAIGHT + BEND);

const GROUND = 6;
const SLEEPER_COUNT = 26;

/** How far each part of the train is behind the front, in tiles. */
const CARS = [
  { behind: 0, colour: INVENTOR.red },
  { behind: 0.44, colour: '#4f7fe8' },
  { behind: 0.86, colour: '#ffc94d' },
];

interface TrackPlace {
  x: number;
  y: number;
  /** Which way the track goes there, in degrees from +x towards +y. */
  angle: number;
}

/** Where something is after a distance along the track. The second half is the first one, turned around. */
function getPlace(distance: number): TrackPlace {
  const along = ((distance % LAP) + LAP) % LAP;
  const half = along < LAP / 2 ? 0 : 1;
  const alongHalf = along - half * (LAP / 2);
  const side = half ? -1 : 1;
  const turn = Math.max(0, alongHalf - STRAIGHT) / RADIUS;
  const alongStraight = Math.min(alongHalf, STRAIGHT);

  return {
    x: CENTRE.x + side * Math.cos(turn) * RADIUS,
    y: CENTRE.y + side * (alongStraight - STRAIGHT / 2 + Math.sin(turn) * RADIUS),
    angle: 90 + half * 180 + (turn * 180) / Math.PI,
  };
}

function addCar(shapes: ShapeBuilder, distance: number, colour: string, isFront: boolean): void {
  const { startShape, addBox, addCylinder, turnParts } = shapes;
  const { x, y, angle } = getPlace(distance);
  const z = GROUND + 2;

  turnParts({ x, y, z }, { twist: angle }, () => {
    startShape();
    addBox(x - 0.17, y - 0.1, z, x + 0.17, y + 0.1, z + 2, INVENTOR.darkIron);
    addBox(x - 0.17, y - 0.1, z + 2, x + 0.17, y + 0.1, z + 6, colour, { bevel: 0.02 });

    if (isFront) {
      startShape();
      addBox(x - 0.17, y - 0.1, z + 6, x - 0.02, y + 0.1, z + 10, colour);
      addBox(x - 0.19, y - 0.12, z + 10, x, y + 0.12, z + 11, INVENTOR.brass);
      startShape();
      addCylinder(x + 0.1, y, 0.045, z + 6, z + 11, INVENTOR.darkIron, { taper: -0.02 });
    }
  });
}

function addTrack({ startShape, addBox, turnParts }: ShapeBuilder): void {
  const places = Array.from({ length: SLEEPER_COUNT }, (_place, i) => getPlace((i * LAP) / SLEEPER_COUNT));

  for (const { x, y, angle } of places) {
    turnParts({ x, y, z: GROUND }, { twist: angle }, () => {
      startShape();
      addBox(x - 0.04, y - 0.13, GROUND, x + 0.04, y + 0.13, GROUND + 0.6, '#8a5230');
    });
  }

  startShape();

  for (const { x, y, angle } of places) {
    turnParts({ x, y, z: GROUND }, { twist: angle }, () => {
      for (const side of [-0.08, 0.05]) {
        addBox(x - 0.12, y + side, GROUND + 0.6, x + 0.12, y + side + 0.03, GROUND + 1.6, INVENTOR.steel);
      }
    });
  }
}

function addLandscape({ startShape, addBox, addBall, addCylinder }: ShapeBuilder): void {
  startShape();
  addBall({ x: 1, y: 1.9, z: GROUND }, { x: 0.28, y: 0.34, z: 6 }, '#69b04a', { minZ: GROUND });
  startShape();
  addCylinder(1, 1.9, 0.03, GROUND + 5, GROUND + 9, '#8a5230');
  addBall({ x: 1, y: 1.9, z: GROUND + 12 }, { x: 0.13, y: 0.13, z: 4 }, '#3f9a5a');
  startShape();
  addBox(0.86, 1, GROUND, 1.12, 1.28, GROUND + 5, INVENTOR.cream);
  addBox(0.83, 0.97, GROUND + 5, 1.15, 1.31, GROUND + 9, INVENTOR.red, { taper: [0.15, 0] });
}

export default {
  name: 'Toy train',
  category: 'machines',
  searchWords: 'wire spark railway track locomotive',
  unlockPrice: 15,
  width: 2,
  depth: 3,
  stateCount: 2,
  initialState: 1,
  frameCount: FRAME_COUNT,
  framesPerSecond: 8,
  interaction: ON_OFF_SWITCH,
  build(shapes, isOn, frame) {
    const { startShape, addBox } = shapes;
    startShape();
    addBox(0.08, 0.08, 0, 1.92, 2.92, 4, '#b9733f', { chamfer: 0.06 });
    addBox(0.12, 0.12, 4, 1.88, 2.88, GROUND, '#7cc45a', { chamfer: 0.06 });
    addTrack(shapes);
    addLandscape(shapes);

    const distance = isOn ? (frame * LAP) / FRAME_COUNT : 0.6;
    CARS.forEach(({ behind, colour }, i) => addCar(shapes, distance - behind, colour, i === 0));
  },
} satisfies SolidDefinition;
