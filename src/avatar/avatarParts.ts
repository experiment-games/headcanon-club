import type { LegColours, Torso } from '../clothing/definition';
import { BODY_LAYER, HANGING_LEGS_LAYER } from '../clothing/patterns';
import { getWornDefinition } from '../clothing/wardrobe';
import { TILE_LENGTH } from '../config';
import type { BoxShape, Sculptor } from '../drawing/solids';
import { type Turn, turnAround } from '../drawing/turns';
import type { Look, Point3D } from '../types';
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

/** How far shoes stick out in front of the leg, in tiles. */
const TOE_LENGTH = 0.06;

/** The thickness of limbs from their middle, in tiles. */
const LEG_RADIUS = { x: 0.105, y: 0.1 };
const ARM_RADIUS = 0.07;

const LEG_SHAPE = { chamfer: 0.035 };
const ARM_SHAPE = { chamfer: 0.032 };
const TORSO_SHAPE = { chamfer: 0.05 };

/** Where the joints are, in tiles. The limbs on the low y side come first. */
const LEG_X = 0.505;
const LEG_SIDES = [0.39, 0.61];
const ARM_SIDES = [0.21, 0.79];

/** Someone seated is close to the front of the seat, for the knees to bend over its edge. */
const SEATED_X = 0.56;
const SEATED_KNEE_X = 0.85;

/** How far the joints of an arm are below the shoulder. */
const SHOULDER_JOINT = 2;
const ELBOW = 6;
const WRIST = 9;
const HAND = 9.8;

/** How far a cape hangs below the hips of someone standing, in pixels. */
const CAPE_LENGTH = 6;

/** The colours of both legs. */
function getLegColours({ skin, clothes }: Look): LegColours[] {
  const { colour } = clothes.bottoms;
  const definition = getWornDefinition(clothes, 'bottoms');

  return LEG_SIDES.map(
    (_side, leg) => definition?.getLegColours?.(colour, skin, leg) ?? { thigh: colour, shin: colour },
  );
}

function addShoe(sculptor: Sculptor, { clothes }: Look, { x, y, z }: Point3D): void {
  const space = {
    minX: x - LEG_RADIUS.x,
    maxX: x + LEG_RADIUS.x + TOE_LENGTH,
    minY: y - LEG_RADIUS.y,
    maxY: y + LEG_RADIUS.y,
    bottom: z - SHOE_HEIGHT,
    ankle: z,
  };
  getWornDefinition(clothes, 'shoes')?.build(sculptor, space, clothes.shoes.colour);
}

/** Legs are as long as those of someone standing, so feet don't reach the floor from most seats. */
function addHangingLegs(sculptor: Sculptor, look: Look): void {
  const { startShape, addBox } = sculptor;
  const kneeZ = SEATED_HEIGHT / 2;
  const ankleZ = kneeZ - THIGH_LENGTH;
  const minX = SEATED_KNEE_X - LEG_RADIUS.x;
  const maxX = SEATED_KNEE_X + LEG_RADIUS.x;
  const legColours = getLegColours(look);

  LEG_SIDES.forEach((y, i) => {
    const minY = y - LEG_RADIUS.y;
    const maxY = y + LEG_RADIUS.y;
    startShape(HANGING_LEGS_LAYER);
    addBox(minX, minY, ankleZ, maxX, maxY, kneeZ, legColours[i].shin, LEG_SHAPE);
    startShape(HANGING_LEGS_LAYER);
    addShoe(sculptor, look, { x: SEATED_KNEE_X, y, z: ankleZ });
  });
}

function addThighs({ startShape, addBox }: Sculptor, look: Look): void {
  const legColours = getLegColours(look);

  LEG_SIDES.forEach((y, i) => {
    startShape(BODY_LAYER);
    addBox(
      SEATED_X - LEG_RADIUS.x,
      y - LEG_RADIUS.y,
      0,
      SEATED_KNEE_X + LEG_RADIUS.x,
      y + LEG_RADIUS.y,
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

function addLeg(sculptor: Sculptor, look: Look, leg: number, hips: Point3D, foot: Foot): void {
  const side = LEG_SIDES[leg];
  const colours = getLegColours(look)[leg];
  const { startShape, addBox, addBall, turnParts } = sculptor;
  const hip: Point3D = { x: LEG_X, y: side + hips.y - 0.5, z: hips.z };
  const { thigh, shin } = bendLeg(hip, {
    x: LEG_X + foot.forward,
    y: side,
    z: SHOE_HEIGHT + foot.lift + getTiltedFootLift(foot.pitch),
  });
  const knee = turnAround({ ...hip, z: hip.z - THIGH_LENGTH }, hip, thigh);
  const ankle = turnAround({ ...knee, z: knee.z - THIGH_LENGTH }, knee, shin);

  /** Adds a piece of leg around a joint, between two heights above it. */
  const addPiece = ({ x, y, z }: Point3D, bottom: number, top: number, colour: string) =>
    addBox(x - LEG_RADIUS.x, y - LEG_RADIUS.y, z + bottom, x + LEG_RADIUS.x, y + LEG_RADIUS.y, z + top, colour, {
      ...LEG_SHAPE,
      isOpen: true,
    });

  startShape(BODY_LAYER);
  turnParts(hip, thigh, () => addPiece(hip, -THIGH_LENGTH, 1, colours.thigh));
  addBall(knee, { x: 0.095, y: 0.09, z: 1.9 }, colours.thigh);
  turnParts(knee, shin, () => addPiece(knee, -THIGH_LENGTH, 0, colours.shin));

  startShape(BODY_LAYER);
  turnParts(ankle, { forward: foot.pitch }, () => addShoe(sculptor, look, ankle));
}

/** The upper body turns around the hips as a whole. */
interface UpperBody {
  hips: Point3D;
  turn: Turn;
  /** The height of the shoulders above the floor, before it turns. */
  shoulderZ: number;
}

function addTorso(sculptor: Sculptor, { clothes }: Look, { hips, turn, shoulderZ }: UpperBody, isSeated: boolean) {
  const { startShape, addBox, turnParts } = sculptor;
  const { x, y, z } = hips;
  const { top, bottoms, extra } = clothes;
  const topDefinition = getWornDefinition(clothes, 'top');
  const stripes = topDefinition?.getStripes?.(top.colour) ?? [top.colour, top.colour];
  const shoulderColour = stripes[stripes.length - 1];
  const lowerStripes = stripes.slice(0, -1);
  const stripeHeight = (shoulderZ - z - 4) / lowerStripes.length;
  const torso: Torso = { x, y, bottom: z + 2, top: shoulderZ, hangingBottom: isSeated ? z + 1 : z - CAPE_LENGTH };
  startShape(BODY_LAYER);
  addBox(x - 0.13, y - 0.22, z, x + 0.13, y + 0.22, z + 2, bottoms.colour, TORSO_SHAPE);
  startShape(BODY_LAYER);

  turnParts(hips, turn, () => {
    lowerStripes.forEach((colour, i) => {
      const stripeZ = torso.bottom + i * stripeHeight;
      addBox(x - 0.14, y - 0.23, stripeZ, x + 0.14, y + 0.23, stripeZ + stripeHeight, colour, TORSO_SHAPE);
    });
    addBox(x - 0.14, y - 0.23, shoulderZ - 2, x + 0.14, y + 0.23, shoulderZ, shoulderColour, {
      ...TORSO_SHAPE,
      taper: 0.04,
    });
    topDefinition?.addDetails?.(sculptor, torso, top.colour);
    getWornDefinition(clothes, 'bottoms')?.addBib?.(sculptor, torso, bottoms.colour);

    if (extra) {
      getWornDefinition(clothes, 'extra')?.build(sculptor, torso, extra.colour);
    }
  });
}

/** Adds an arm, and returns where its hand is. */
function addArm(sculptor: Sculptor, look: Look, side: number, { upper, fore }: Arm, body: UpperBody): Point3D {
  const { startShape, addBox, addBall, turnParts } = sculptor;
  const { hips, shoulderZ } = body;
  const outward = side < 0.5 ? -1 : 1;
  const createTurn = (swing: Swing): Turn => ({ forward: swing.forward, sideways: swing.outward * outward });

  // Everything is built hanging down from the joint that it turns around.
  const joint = turnAround({ x: hips.x, y: side + hips.y - 0.5, z: shoulderZ - SHOULDER_JOINT }, hips, body.turn);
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
  const forearmColour = getWornDefinition(look.clothes, 'top')?.hasLongSleeves ? colour : look.skin;
  startShape(BODY_LAYER);

  turnParts(joint, createTurn(upper), () => {
    addPiece(joint, SHOULDER_JOINT - ELBOW, SHOULDER_JOINT - 1, colour);
    // A round shoulder
    addPiece(joint, SHOULDER_JOINT - 1, SHOULDER_JOINT, colour, { taper: 0.025 });
  });

  addBall(elbow, { x: 0.06, y: 0.06, z: 1.2 }, forearmColour);

  turnParts(elbow, createTurn(fore), () => addPiece(elbow, ELBOW - WRIST, 0, forearmColour, { isOpen: true }));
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

  const hands = ARM_SIDES.map((side, i) => addArm(sculptor, look, side, posture.arms[i], body));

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

function addSkirt(sculptor: Sculptor, { clothes }: Look, hips: Point3D, isSeated: boolean): void {
  getWornDefinition(clothes, 'bottoms')?.addSkirt?.(sculptor, hips, clothes.bottoms.colour, isSeated);
}

/** Builds an avatar that looks towards +x. The facing only decides how the face is drawn, and which arm does things. */
export function buildAvatar(sculptor: Sculptor, look: Look, facing: number, stance: Stance): void {
  const posture = getPosture(stance, facing);

  if (stance.isSeated) {
    addHangingLegs(sculptor, look);
    const hips: Point3D = { x: SEATED_X, y: 0.5, z: SEATED_HEIGHT };
    addThighs(sculptor, look);
    addSkirt(sculptor, look, { ...hips, z: 0 }, true);
    addUpperBody(sculptor, look, facing, stance, posture, hips);

    return;
  }

  const hips: Point3D = { x: 0.5, y: 0.5 + posture.hipShift, z: LEG_LENGTH + posture.hipLift };
  posture.feet.forEach((foot, i) => addLeg(sculptor, look, i, hips, foot));
  addSkirt(sculptor, look, hips, false);
  addUpperBody(sculptor, look, facing, stance, posture, hips);
}
