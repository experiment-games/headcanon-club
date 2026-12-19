import { mixColours, shadeColour } from '../../drawing/colour';
import { COLOURS } from '../../drawing/palette';
import type { Vector } from '../../types';
import type { ShapeBuilder, SolidDefinition } from '../definition';
import { addPairDots, getPairLight, PAIR_COLOURS } from '../teleporterShape';

const CASING = '#dfe4f0';
const BASE_TOP = 5;
const FRAME_COUNT = 8;

/** The beam fades towards its top: how high each part of it ends, and its opacity. */
const BEAM_PARTS: [top: number, opacity: number][] = [
  [16, 0.36],
  [27, 0.28],
  [38, 0.2],
  [48, 0.13],
  [56, 0.07],
];

/** How large a spark is, from when it lights up until it is gone. */
const SPARK_SIZES = [0.03, 0.055, 0.07, 0.045];

/** Where sparks light up in the beam. The frame is the one in which each starts. */
const SPARKS = [
  { x: 0.34, y: 0.4, z: 12, startFrame: 0 },
  { x: 0.42, y: 0.28, z: 40, startFrame: 3 },
  { x: 0.28, y: 0.56, z: 27, startFrame: 5 },
  { x: 0.4, y: 0.34, z: 20, startFrame: 6 },
  { x: 0.3, y: 0.44, z: 46, startFrame: 1 },
  { x: 0.68, y: 0.56, z: 18, startFrame: 2 },
  { x: 0.56, y: 0.7, z: 34, startFrame: 7 },
  { x: 0.74, y: 0.5, z: 44, startFrame: 4 },
  { x: 0.5, y: 0.74, z: 10, startFrame: 5 },
  { x: 0.64, y: 0.66, z: 27, startFrame: 0 },
];

/** Adds the sparks that are lit in this frame, behind and in front of whoever is in the beam. */
function addSparks({ startShape, addBox }: ShapeBuilder, frame: number, colour: string): void {
  for (const { x, y, z, startFrame } of SPARKS) {
    const age = (frame - startFrame + FRAME_COUNT) % FRAME_COUNT;
    const size = SPARK_SIZES[age];

    if (size) {
      const bottom = z + age;
      startShape(x + y > 1 ? 'top' : undefined);
      addBox(x - size, y - size, bottom, x + size, y + size, bottom + size * 30, colour, { isGlowing: true });
    }
  }
}

/** Adds an arm that bends towards the beam, with a lamp at its end. A side of 0 is at y = 0, and 1 is at y = 1. */
function addArm({ startShape, addBox, addPrism, addBall }: ShapeBuilder, side: 0 | 1, colour: string): void {
  const part = side ? 'right' : 'left';
  const fromEdge = (distance: number) => (side ? 1 - distance : distance);

  const createOutline = (start: number, end: number, halfWidth: number): Vector[] => [
    [0.5 - halfWidth, fromEdge(start)],
    [0.5 + halfWidth, fromEdge(start)],
    [0.5 + halfWidth, fromEdge(end)],
    [0.5 - halfWidth, fromEdge(end)],
  ];

  startShape(part);
  addPrism(createOutline(0.02, 0.2, 0.12), createOutline(0.02, 0.14, 0.08), BASE_TOP, 30, CASING);
  addPrism(createOutline(0.02, 0.14, 0.08), createOutline(0.14, 0.24, 0.06), 30, 50, CASING);
  startShape(part);
  addBox(0.47, fromEdge(0.1) - 0.1, 12, 0.53, fromEdge(0.1) + 0.1, 28, colour, { isGlowing: true });
  startShape(part);
  addBall({ x: 0.5, y: fromEdge(0.22), z: 51 }, { x: 0.1, y: 0.1, z: 2.6 }, colour);
}

export default {
  name: 'Teleporter',
  category: 'fun',
  searchWords: 'portal beam travel door pad space science',
  width: 1,
  depth: 1,
  standingHeight: BASE_TOP,
  isTeleporter: true,
  stateCount: PAIR_COLOURS.length,
  frameCount: FRAME_COUNT,
  framesPerSecond: 8,
  getLight: getPairLight,
  build(shapes, state, frame) {
    const { startShape, addBox, addCylinder, addGlass } = shapes;
    const colour = PAIR_COLOURS[state];
    const light = mixColours(colour, '#ffffff', 0.7);

    // Platform
    startShape();
    addBox(0.02, 0.02, 0, 0.98, 0.98, BASE_TOP, COLOURS.navy, { chamfer: 0.26, bevel: 0.03 });
    addPairDots(shapes, state, 0.02, 3, '#fffdf6');
    startShape();
    addCylinder(0.5, 0.5, 0.36, BASE_TOP, BASE_TOP + 0.2, shadeColour(colour, -0.1), { isGlowing: true });
    addCylinder(0.5, 0.5, 0.2, BASE_TOP + 0.2, BASE_TOP + 0.4, light, { isGlowing: true });

    addArm(shapes, 0, colour);
    addArm(shapes, 1, colour);

    addSparks(shapes, frame, light);
    startShape('top');

    BEAM_PARTS.forEach(([top, opacity], i) => {
      const bottom = i ? BEAM_PARTS[i - 1][0] : BASE_TOP;
      addGlass(0.2, 0.2, bottom, 0.8, 0.8, top, colour, opacity, { chamfer: 0.18, isGlowing: true });
    });
  },
} satisfies SolidDefinition;
