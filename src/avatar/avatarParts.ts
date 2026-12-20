import type { LegColours, ShoeSpace, SkirtSpace, Torso } from '../clothing/definition';
import { BODY_LAYER, HANGING_LEGS_LAYER } from '../clothing/patterns';
import { addSkate } from '../clothing/shoes';
import { getWornDefinition } from '../clothing/wardrobe';
import { TILE_LENGTH } from '../config';
import type { BoxShape, Sculptor } from '../drawing/solids';
import { type Turn, turnAround } from '../drawing/turns';
import type { Line3D, Look, Point, Point3D, Vector } from '../types';
import { BODY_SHAPES, type BodyShape, type BodySize } from './bodyShapes';
import { addFace } from './face';
import { addHair } from './hair';
import { HEAD_FORM, HEAD_RADII } from './head';
import { type Arm, type Foot, getHoldingArm, getPosture, type Posture, type Stance, type Swing } from './posture';
import { PROPS } from './props';

/** How high the hips are above the feet, and above a seat. */
export const LEG_LENGTH = 12;
export const SEATED_HEIGHT = 4;
const TORSO_HEIGHT = 12;

const SHOE_HEIGHT = 2;

/** The length of a thigh, which is also that of a shin. */
const THIGH_LENGTH = (LEG_LENGTH - SHOE_HEIGHT) / 2;

/** How far a thigh goes on above the hip joint. */
const THIGH_TOP = 1;

/** How far shoes stick out in front of the leg, in tiles. */
const TOE_LENGTH = 0.06;

/** The thickness of limbs from their middle, in tiles. Thighs depend on the body. */
const LEG_RADIUS = { x: 0.105, y: 0.1 };
const ARM_RADIUS = 0.07;

const KNEE_RADII: Point3D = { x: 0.095, y: 0.09, z: 1.9 };

const LEG_SHAPE = { chamfer: 0.035 };
const ARM_SHAPE = { chamfer: 0.032 };
const TORSO_SHAPE = { chamfer: 0.05 };

const LEG_X = 0.505;

/** The limbs on the low y side come first. */
const SIDES = [-1, 1];

/** The sides of the corners of a limb, in the order around it. */
const LIMB_CORNERS: Vector[] = [
  [-1, -1],
  [1, -1],
  [1, 1],
  [-1, 1],
];

/** How far the middle of an arm is from the side of the shoulders, in tiles. */
const ARM_DISTANCE = 0.06;

/** Someone seated is close to the front of the seat, for the knees to bend over its edge. */
const SEATED_X = 0.56;
const SEATED_KNEE_X = 0.85;

/** How far the joints of an arm are below the shoulder. */
const SHOULDER_JOINT = 2;
const ELBOW = 6;
const WRIST = 9;
const HAND = 9.8;

export const BROOM_STICK = '#b9733f';

/** How far the front of a broom points up, in degrees. */
const BROOM_SLOPE = 20;

/** How far the brush of a broom is turned from pointing up to pointing backwards, in degrees. */
const BRUSH_ANGLE = 90;

/** How far a cape hangs below the hips of someone standing, in pixels. */
const CAPE_LENGTH = 6;

function getBody({ body }: Look): BodyShape {
  return BODY_SHAPES[body];
}

/** Where the middle of each leg is, in tiles. */
function getLegSides(look: Look): number[] {
  return SIDES.map((side) => 0.5 + side * getBody(look).legDistance);
}

/** The colours of both legs. */
function getLegColours({ skin, clothes }: Look): LegColours[] {
  const { colour } = clothes.bottoms;
  const definition = getWornDefinition(clothes, 'bottoms');

  return SIDES.map((_side, leg) => definition?.getLegColours?.(colour, skin, leg) ?? { thigh: colour, shin: colour });
}

function addShoe(sculptor: Sculptor, { clothes }: Look, { x, y, z }: Point3D, hasSkates: boolean): void {
  const space: ShoeSpace = {
    minX: x - LEG_RADIUS.x,
    maxX: x + LEG_RADIUS.x + TOE_LENGTH,
    minY: y - LEG_RADIUS.y,
    maxY: y + LEG_RADIUS.y,
    bottom: z - SHOE_HEIGHT,
    ankle: z,
  };
  const addWornShoe = (shoeSpace: ShoeSpace) =>
    getWornDefinition(clothes, 'shoes')?.build(sculptor, shoeSpace, clothes.shoes.colour);

  if (hasSkates) {
    addSkate(sculptor, space, addWornShoe);
  } else {
    addWornShoe(space);
  }
}

/** Legs are as long as those of someone standing, so feet don't reach the floor from most seats. */
function addHangingLegs(sculptor: Sculptor, look: Look, hasSkates: boolean): void {
  const { startShape, addBox } = sculptor;
  const kneeZ = SEATED_HEIGHT / 2;
  const ankleZ = kneeZ - THIGH_LENGTH;
  const minX = SEATED_KNEE_X - LEG_RADIUS.x;
  const maxX = SEATED_KNEE_X + LEG_RADIUS.x;
  const legColours = getLegColours(look);

  getLegSides(look).forEach((y, i) => {
    const minY = y - LEG_RADIUS.y;
    const maxY = y + LEG_RADIUS.y;
    startShape(HANGING_LEGS_LAYER);
    addBox(minX, minY, ankleZ, maxX, maxY, kneeZ, legColours[i].shin, LEG_SHAPE);
    startShape(HANGING_LEGS_LAYER);
    addShoe(sculptor, look, { x: SEATED_KNEE_X, y, z: ankleZ }, hasSkates);
  });
}

function addThighs({ startShape, addBox }: Sculptor, look: Look): void {
  const legColours = getLegColours(look);
  const { thighs } = getBody(look);

  getLegSides(look).forEach((y, i) => {
    startShape(BODY_LAYER);
    addBox(
      SEATED_X - thighs.depth,
      y - thighs.width,
      0,
      SEATED_KNEE_X + LEG_RADIUS.x,
      y + thighs.width,
      SEATED_HEIGHT,
      legColours[i].thigh,
      LEG_SHAPE,
    );
  });
}

/** How far a thigh and a shin have to swing for the foot to get to its place. The knee bends forward. */
function bendLeg(hip: Point3D, ankle: Point3D): { thigh: Turn; shin: Turn } {
  const toDegrees = 180 / Math.PI;
  const forward = (ankle.x - hip.x) * TILE_LENGTH;
  const down = hip.z - ankle.z;
  const distance = Math.hypot(forward, down);

  // A foot that is out of reach gets a straight leg.
  const bend = Math.acos(Math.min(1, distance / (THIGH_LENGTH * 2))) * toDegrees;
  const direction = Math.atan2(forward, down) * toDegrees;
  const sideways = Math.atan2((ankle.y - hip.y) * TILE_LENGTH, down) * toDegrees;

  return { thigh: { forward: direction + bend, sideways }, shin: { forward: direction - bend, sideways } };
}

/** How far the ankle has to go up for a tilted foot to stay on top of the floor. */
function getTiltedFootLift(pitch: number): number {
  const length = pitch < 0 ? LEG_RADIUS.x + TOE_LENGTH : LEG_RADIUS.x;

  return Math.sin((Math.abs(pitch) * Math.PI) / 180) * length * TILE_LENGTH;
}

/** Where the joints of a leg are, and how its parts are turned around them. */
interface BentLeg {
  hip: Point3D;
  knee: Point3D;
  ankle: Point3D;
  thigh: Turn;
  shin: Turn;
}

function getBentLeg(look: Look, leg: number, hips: Point3D, foot: Foot): BentLeg {
  const side = getLegSides(look)[leg];
  const hip: Point3D = { x: LEG_X, y: side + hips.y - 0.5, z: hips.z };
  const { thigh, shin } = bendLeg(hip, {
    x: LEG_X + foot.forward,
    y: side,
    z: SHOE_HEIGHT + foot.lift + getTiltedFootLift(foot.pitch),
  });
  const knee = turnAround({ ...hip, z: hip.z - THIGH_LENGTH }, hip, thigh);
  const ankle = turnAround({ ...knee, z: knee.z - THIGH_LENGTH }, knee, shin);

  return { hip, knee, ankle, thigh, shin };
}

/** The long edges of a thigh or a shin and those around its end. It hangs from a joint, and starts above it. */
function getLimbEdges(joint: Point3D, turn: Turn, radius: Point, start: number): Line3D[] {
  const corners = LIMB_CORNERS.map(([sideX, sideY]) => {
    const x = joint.x + sideX * radius.x;
    const y = joint.y + sideY * radius.y;

    return {
      top: turnAround({ x, y, z: joint.z + start }, joint, turn),
      bottom: turnAround({ x, y, z: joint.z - THIGH_LENGTH }, joint, turn),
    };
  });

  return corners.flatMap(({ top, bottom }, i): Line3D[] => [
    [top, bottom],
    [bottom, corners[(i + 1) % corners.length].bottom],
  ]);
}

/** Upright lines around a knee, which sticks out of the thigh and the shin when it is bent. */
function getKneeEdges({ x, y, z }: Point3D): Line3D[] {
  return Array.from({ length: 8 }, (_value, i): Line3D => {
    const angle = (i / 8) * Math.PI * 2;
    const side: Point = { x: x + Math.cos(angle) * KNEE_RADII.x, y: y + Math.sin(angle) * KNEE_RADII.y };

    return [
      { ...side, z: z - KNEE_RADII.z },
      { ...side, z: z + KNEE_RADII.z },
    ];
  });
}

function getLegEdges(look: Look, { hip, knee, thigh, shin }: BentLeg): Line3D[] {
  const { thighs } = getBody(look);

  return [
    ...getLimbEdges(hip, thigh, { x: thighs.depth, y: thighs.width }, THIGH_TOP),
    ...getKneeEdges(knee),
    ...getLimbEdges(knee, shin, LEG_RADIUS, 0),
  ];
}

function addLeg(sculptor: Sculptor, look: Look, leg: number, bentLeg: BentLeg, foot: Foot, hasSkates: boolean): void {
  const { hip, knee, ankle, thigh, shin } = bentLeg;
  const { thighs } = getBody(look);
  const colours = getLegColours(look)[leg];
  const { startShape, addBox, addBall, turnParts } = sculptor;

  /** Adds a piece of leg around a joint, between two heights above it. */
  const addPiece = ({ x, y, z }: Point3D, radius: Point, bottom: number, top: number, colour: string) =>
    addBox(x - radius.x, y - radius.y, z + bottom, x + radius.x, y + radius.y, z + top, colour, {
      ...LEG_SHAPE,
      isOpen: true,
    });

  startShape(BODY_LAYER);
  turnParts(hip, thigh, () =>
    addPiece(hip, { x: thighs.depth, y: thighs.width }, -THIGH_LENGTH, THIGH_TOP, colours.thigh),
  );
  addBall(knee, KNEE_RADII, colours.thigh);
  turnParts(knee, shin, () => addPiece(knee, LEG_RADIUS, -THIGH_LENGTH, 0, colours.shin));

  startShape(BODY_LAYER);
  turnParts(ankle, { forward: foot.pitch }, () => addShoe(sculptor, look, ankle, hasSkates));
}

/** The upper body turns around the hips as a whole. */
interface UpperBody {
  hips: Point3D;
  turn: Turn;
  /** The height of the shoulders above the floor, before it turns. */
  shoulderZ: number;
}

/** Adds a part of the upper body that goes from one size to another. */
function addTorsoPart(
  { addBox }: Sculptor,
  { x, y, z }: Point3D,
  height: number,
  bottom: BodySize,
  top: BodySize,
  colour: string,
): void {
  const taper: Vector = [bottom.depth - top.depth, bottom.width - top.width];
  addBox(x - bottom.depth, y - bottom.width, z, x + bottom.depth, y + bottom.width, z + height, colour, {
    ...TORSO_SHAPE,
    taper,
  });
}

/** Gets the size of the body between the hips (0) and the shoulders (1). The waist is halfway. */
function getSizeAt({ hips, waist, shoulders }: BodyShape, height: number): BodySize {
  const [from, to, amount] = height < 0.5 ? [hips, waist, height * 2] : [waist, shoulders, height * 2 - 1];

  return {
    width: from.width + (to.width - from.width) * amount,
    depth: from.depth + (to.depth - from.depth) * amount,
  };
}

function addTorso(sculptor: Sculptor, look: Look, { hips, turn, shoulderZ }: UpperBody, isSeated: boolean): void {
  const { startShape, turnParts } = sculptor;
  const { x, y, z } = hips;
  const { clothes } = look;
  const { top, bottoms, extra } = clothes;
  const body = getBody(look);
  const depth = Math.max(body.shoulders.depth, body.waist.depth, body.hips.depth);
  const topDefinition = getWornDefinition(clothes, 'top');
  const stripes = topDefinition?.getStripes?.(top.colour) ?? [top.colour, top.colour, top.colour];
  const shoulderColour = stripes[stripes.length - 1];
  const lowerStripes = stripes.slice(0, -1);
  const stripeHeight = (shoulderZ - z - 4) / lowerStripes.length;

  const torso: Torso = {
    x,
    y,
    front: x + depth,
    back: x - depth,
    shoulderWidth: body.shoulders.width,
    hipWidth: body.hips.width,
    bottom: z + 2,
    top: shoulderZ,
    hangingBottom: isSeated ? z + 1 : z - CAPE_LENGTH,
  };

  const trouserSize: BodySize = { width: body.hips.width - 0.01, depth: body.hips.depth - 0.01 };
  startShape(BODY_LAYER);
  addTorsoPart(sculptor, hips, 2, trouserSize, trouserSize, bottoms.colour);
  startShape(BODY_LAYER);

  turnParts(hips, turn, () => {
    lowerStripes.forEach((colour, i) => {
      const bottom = getSizeAt(body, i / lowerStripes.length);
      const stripeTop = getSizeAt(body, (i + 1) / lowerStripes.length);
      addTorsoPart(sculptor, { x, y, z: torso.bottom + i * stripeHeight }, stripeHeight, bottom, stripeTop, colour);
    });

    const neck: BodySize = { width: body.shoulders.width - 0.04, depth: body.shoulders.depth - 0.04 };
    addTorsoPart(sculptor, { x, y, z: shoulderZ - 2 }, 2, body.shoulders, neck, shoulderColour);
    topDefinition?.addDetails?.(sculptor, torso, top.colour, top.trim ?? top.colour);

    if (!topDefinition?.addSkirt) {
      getWornDefinition(clothes, 'bottoms')?.addBib?.(sculptor, torso, bottoms.colour);
    }

    if (extra) {
      getWornDefinition(clothes, 'extra')?.build(sculptor, torso, extra.colour);
    }
  });
}

/** Adds the arm on a side, which is -1 or 1, and returns where its hand is. */
function addArm(sculptor: Sculptor, look: Look, side: number, { upper, fore }: Arm, body: UpperBody): Point3D {
  const { startShape, addBox, addBall, turnParts } = sculptor;
  const { hips, shoulderZ } = body;
  const { shoulders, armAngle } = getBody(look);
  const y = hips.y + side * (shoulders.width + ARM_DISTANCE);
  const createTurn = (swing: Swing): Turn => ({ forward: swing.forward, sideways: (swing.outward + armAngle) * side });

  // Everything is built hanging down from the joint that it turns around.
  const joint = turnAround({ x: hips.x, y, z: shoulderZ - SHOULDER_JOINT }, hips, body.turn);
  const elbow = turnAround({ ...joint, z: joint.z + SHOULDER_JOINT - ELBOW }, joint, createTurn(upper));
  const turnedHand = turnAround({ ...elbow, z: elbow.z + ELBOW - HAND }, elbow, createTurn(fore));

  // A ball this small only keeps its shape if it goes up and down in whole pixels.
  const hand: Point3D = { ...turnedHand, z: Math.floor(turnedHand.z) + 0.2 };

  const addPiece = ({ x, y, z }: Point3D, bottom: number, top: number, colour: string, shape: BoxShape = {}) =>
    addBox(x - ARM_RADIUS, y - ARM_RADIUS, z + bottom, x + ARM_RADIUS, y + ARM_RADIUS, z + top, colour, {
      ...ARM_SHAPE,
      ...shape,
    });

  const { colour } = look.clothes.top;
  const { hasLongSleeves, gloves } = getWornDefinition(look.clothes, 'top') ?? {};
  const forearmColour = hasLongSleeves ? colour : look.skin;
  startShape(BODY_LAYER);

  turnParts(joint, createTurn(upper), () => {
    addPiece(joint, SHOULDER_JOINT - ELBOW, SHOULDER_JOINT - 1, colour);
    // A round shoulder
    addPiece(joint, SHOULDER_JOINT - 1, SHOULDER_JOINT, colour, { taper: 0.025 });
  });

  addBall(elbow, { x: 0.06, y: 0.06, z: 1.2 }, forearmColour);

  turnParts(elbow, createTurn(fore), () => {
    addPiece(elbow, ELBOW - WRIST, 0, forearmColour, { isOpen: true });

    if (gloves) {
      addPiece(elbow, ELBOW - WRIST, ELBOW - WRIST + 2, gloves, { taper: -0.012, isOpen: true });
    }
  });

  addBall(hand, { x: 0.085, y: 0.08, z: 2.2 }, look.skin);

  return hand;
}

function addUpperBody(sculptor: Sculptor, look: Look, facing: number, stance: Stance, posture: Posture, hips: Point3D) {
  const { startShape, addBall } = sculptor;
  const body: UpperBody = {
    hips,
    turn: { forward: -posture.lean, sideways: -posture.tilt, twist: posture.twist },
    shoulderZ: hips.z + TORSO_HEIGHT + (stance.isBreathingIn ? 1 : 0),
  };
  addTorso(sculptor, look, body, stance.isSeated);

  const hands = SIDES.map((side, i) => addArm(sculptor, look, side, posture.arms[i], body));

  if (stance.reach && stance.heldProp) {
    const hand = hands[getHoldingArm(facing)];
    startShape(BODY_LAYER);
    PROPS[stance.heldProp](sculptor, { ...hand, z: Math.round(hand.z + 1) });
  }

  // The head stays upright. Its height is whole, because faces are drawn in whole pixels.
  const neck = turnAround({ ...hips, z: body.shoulderZ }, hips, body.turn);
  const head: Point3D = { ...neck, z: Math.round(neck.z) + HEAD_RADII.z - 1 };
  startShape(BODY_LAYER);
  addBall(head, HEAD_RADII, look.skin, {}, HEAD_FORM);
  addFace(sculptor, look, head, facing, stance.isBlinking);
  addHairAndHat(sculptor, look, head);
}

function addHairAndHat(sculptor: Sculptor, look: Look, head: Point3D): void {
  const { hat } = look.clothes;
  const hatDefinition = getWornDefinition(look.clothes, 'hat');
  sculptor.startShape(BODY_LAYER);
  addHair(sculptor, look, head, hatDefinition?.hairLimit);

  if (hat) {
    sculptor.startShape(BODY_LAYER);
    hatDefinition?.build(sculptor, head, hat.colour);
  }
}

/** Someone seated has no bent legs, because a skirt lies on the thighs then. */
function addSkirt(sculptor: Sculptor, look: Look, hips: Point3D, bentLegs: BentLeg[] = []): void {
  const { top, bottoms } = look.clothes;
  const topDefinition = getWornDefinition(look.clothes, 'top');
  const space: SkirtSpace = {
    ...hips,
    ...getBody(look).hips,
    legEdges: bentLegs.flatMap((leg) => getLegEdges(look, leg)),
    highestAnkle: Math.max(0, ...bentLegs.map(({ ankle }) => ankle.z)),
    isSeated: bentLegs.length === 0,
  };

  if (topDefinition?.addSkirt) {
    topDefinition.addSkirt(sculptor, space, top.colour, top.trim ?? top.colour);
  } else {
    getWornDefinition(look.clothes, 'bottoms')?.addSkirt?.(sculptor, space, bottoms.colour);
  }
}

/** Adds the broom that someone sits on. Its front points up a bit, to where the hands are. */
function addBroom({ startShape, addBox, addCylinder, turnParts }: Sculptor, hips: Point3D): void {
  const { x, y } = hips;
  const z = hips.z - 1;
  const brush = { x: x - 0.4, y, z };

  turnParts({ x, y, z }, { forward: BROOM_SLOPE }, () => {
    startShape(BODY_LAYER);
    addBox(x - 0.4, y - 0.035, z - 1, x + 0.74, y + 0.035, z + 1, BROOM_STICK);
    startShape(BODY_LAYER);

    // It is built standing up, and then turned backwards.
    turnParts(brush, { forward: BRUSH_ANGLE }, () => {
      addCylinder(brush.x, y, 0.075, z, z + 2, '#ffc94d');
      addCylinder(brush.x, y, 0.08, z + 2, z + 8, '#e0b050', { taper: -0.07 });
    });
  });
}

/** Builds an avatar that looks towards +x. The facing only decides how the face is drawn, and which arm does things. */
export function buildAvatar(sculptor: Sculptor, look: Look, facing: number, stance: Stance): void {
  const posture = getPosture(stance, facing);

  if (stance.isSeated) {
    addHangingLegs(sculptor, look, stance.hasSkates);
    const hips: Point3D = { x: SEATED_X, y: 0.5, z: SEATED_HEIGHT };
    addThighs(sculptor, look);
    addSkirt(sculptor, look, { ...hips, z: 0 });
    addUpperBody(sculptor, look, facing, stance, posture, hips);

    return;
  }

  const hips: Point3D = { x: 0.5, y: 0.5 + posture.hipShift, z: LEG_LENGTH + posture.hipLift };
  const legs = posture.feet.map((foot, i) => getBentLeg(look, i, hips, foot));
  posture.feet.forEach((foot, i) => addLeg(sculptor, look, i, legs[i], foot, stance.hasSkates));
  addSkirt(sculptor, look, hips, legs);

  if (stance.pose === 'fly' && stance.blend > 0) {
    addBroom(sculptor, hips);
  }

  addUpperBody(sculptor, look, facing, stance, posture, hips);
}
