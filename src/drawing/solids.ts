import type { Point3D, Vector } from '../types';
import { getNormal, type Turn, turnAround } from './turns';

/** What every part of a model has in common. */
export interface Part {
  colour: string;
  /** Parts of one group form one shape, without lines between them. */
  group: number;
  /** Says which sprite the part belongs to. */
  layer: number;
  /** Gives off light, so that it has no dark side. */
  isGlowing?: boolean;
  /** Snow stays on it, however steep it is. */
  catchesSnow?: boolean;
  /** Snow never stays on it, because it is someone who shakes it off. */
  shakesOffSnow?: boolean;
}

/** How a ball differs from a perfect one. */
export interface BallForm {
  /** 2 is a ball. The higher it is, the more the ball looks like a box with round edges. */
  squareness: number;
  /** How much narrower the bottom is than the middle, from 0 to 1. */
  chin?: number;
  /** The squareness of the bottom half, seen from the side. Without this, it is the same as the rest. */
  jaw?: number;
}

export interface Curve {
  centre: Point3D;
  /** In tiles for x and y, in pixels for z. */
  radii: Point3D;
  form: BallForm;
}

/**
 * A part with a flat bottom and top, and straight sides between them. The bottom and top are convex and have the
 * same number of corners: x and y in tiles, z in pixels.
 */
export interface Solid extends Part {
  bottom: Vector[];
  top: Vector[];
  minZ: number;
  maxZ: number;
  /** Shades the sides in a few tones, because they go around. */
  isRound?: boolean;
  /** Has no bottom and top when it is turned. */
  isOpen?: boolean;
  /** Only the inside is drawn, so that other parts can be in it. */
  isHollow?: boolean;
  /** The ball that the solid is a slice of. Its pixels are shaded as if the surface were smooth. */
  curve?: Curve;
}

export interface Glass extends Solid {
  /** From 0 (invisible) to 1. For jelly, which has a curve, this is its middle: its rim hides more. */
  opacity: number;
}

/** A flat surface at any angle. */
export interface Panel {
  corners: Point3D[];
  /** Which way it faces, for its shade. */
  normal: Point3D;
  /** Whether light catches its edges. */
  isTop?: boolean;
}

/** A part made of flat surfaces, for what is too slanted to be a solid. */
export interface Hull extends Part {
  panels: Panel[];
  isRound?: boolean;
}

/**
 * A small rectangle of whole pixels that is painted on the shape it belongs to, such as an eye. It has the same size
 * from every side, and is only visible where its shape is.
 */
export interface Mark {
  point: Point3D;
  /** In pixels. */
  width: number;
  height: number;
  colour: string;
  /** Where its top left corner is, in pixels from the point. */
  offset: Vector;
  group: number;
}

export interface Model {
  solids: Solid[];
  hulls: Hull[];
  marks: Mark[];
  glasses: Glass[];
}

export interface BoxShape {
  /** Cuts off the four upright corners, by this many tiles. */
  chamfer?: number;
  /** Makes the top smaller by this many tiles on every side, or on the x and y sides. Negative makes it larger. */
  taper?: number | Vector;
  /** Rounds the upper edges: makes only the highest pixel smaller, by this many tiles on every side. */
  bevel?: number;
  isGlowing?: boolean;
  /** Leaves out the bottom and top when it is turned, for a part that ends in a joint. Put a ball in the joint. */
  isOpen?: boolean;
}

export interface CylinderShape {
  /** Makes the radius at the top smaller by this many tiles. Negative makes it larger. */
  taper?: number;
  bevel?: number;
  isGlowing?: boolean;
  /** For branches and needles, which hold snow although they are steep. */
  catchesSnow?: boolean;
}

/** The sides of an area on the floor. A side that is left out has no limit. */
export interface FloorLimits {
  minX?: number;
  maxX?: number;
  minY?: number;
  maxY?: number;
}

/** The part of a ball to keep. */
export interface BallCut {
  minZ?: number;
  maxZ?: number;
  /** Where the ball may be at a height. Null leaves out that height. */
  getLimits?: (z: number) => FloorLimits | null;
}

type AddBox = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  colour: string,
  shape?: BoxShape,
) => void;

type AddGlass = (
  minX: number,
  minY: number,
  minZ: number,
  maxX: number,
  maxY: number,
  maxZ: number,
  colour: string,
  opacity: number,
  shape?: BoxShape,
) => void;

/** The shapes that models are made of. Parts may stick through each other. */
export interface Sculptor {
  /** Starts a new shape in a layer. Everything that is added after it belongs together, without lines in between. */
  startShape: (layer?: number) => void;
  addBox: AddBox;
  /** Adds a part between two outlines. Both are convex, and have the same number of corners in the same order. */
  addPrism: (
    bottom: Vector[],
    top: Vector[],
    minZ: number,
    maxZ: number,
    colour: string,
    shape?: Pick<BoxShape, 'isGlowing'>,
  ) => void;
  /** Adds the inside of a box, to put other parts in. Cover it with glass. */
  addHollowBox: AddBox;
  /** Adds a see-through box, which tints everything behind and inside it. If it glows, it is a beam of light. */
  addGlass: AddGlass;
  /** Adds an upright cylinder around a point on the floor. */
  addCylinder: (
    x: number,
    y: number,
    radius: number,
    minZ: number,
    maxZ: number,
    colour: string,
    shape?: CylinderShape,
  ) => void;
  addBall: (centre: Point3D, radii: Point3D, colour: string, cut?: BallCut, form?: BallForm) => void;
  /**
   * Adds a ball of see-through jelly, which tints everything behind and inside it. It hides the most at its rim, where
   * the eye looks along it, and shines where the light falls on it. Marks can be painted on it.
   */
  addJelly: (centre: Point3D, radii: Point3D, colour: string, opacity: number, cut?: BallCut, form?: BallForm) => void;
  /** Adds a pointed leaf that is folded along the middle. */
  addLeaf: (stem: Point3D, tip: Point3D, width: number, colour: string) => void;
  /**
   * Turns everything that is added by the function around a point. Balls move along, but don't turn themselves. It
   * doesn't work for glass, hollow boxes and leaves.
   */
  turnParts: (pivot: Point3D, turn: Turn, addParts: () => void) => void;
  /** Keeps snow off everything that is added by the function, for an animal that sits outside. */
  shakeOffSnow: (addParts: () => void) => void;
  /** Paints whole pixels on the shape that was started last. Without an offset, the point is in the middle. */
  addMark: (point: Point3D, width: number, height: number, colour: string, offset?: Vector) => void;
}

const ROUND: BallForm = { squareness: 2 };
const BALL_SIDES = 24;
const CYLINDER_SIDES = 16;

/** How wide a ball is at a height, which goes from -1 at its bottom to 1 at its top. Its middle is 1 wide. */
export function getBallWidth({ squareness, jaw = squareness, chin = 0 }: BallForm, height: number): number {
  const roundness = height < 0 ? jaw : squareness;
  const width = Math.max(0, 1 - Math.abs(height) ** roundness) ** (1 / roundness);

  return height < 0 ? width * (1 - chin * (-height) ** 1.5) : width;
}

function getArea(corners: Vector[]): number {
  return corners.reduce((sum, [x, y], i) => {
    const [nextX, nextY] = corners[(i + 1) % corners.length];

    return sum + x * nextY - nextX * y;
  }, 0);
}

/** A rectangle, or an octagon if its corners are cut off. */
function createRectangle(minX: number, minY: number, maxX: number, maxY: number, chamfer: number): Vector[] {
  if (!chamfer) {
    return [
      [minX, minY],
      [maxX, minY],
      [maxX, maxY],
      [minX, maxY],
    ];
  }

  // Corners can't be cut off further than the middle of a side.
  const cut = Math.max(0, Math.min(chamfer, (maxX - minX) / 2, (maxY - minY) / 2));

  return [
    [minX + cut, minY],
    [maxX - cut, minY],
    [maxX, minY + cut],
    [maxX, maxY - cut],
    [maxX - cut, maxY],
    [minX + cut, maxY],
    [minX, maxY - cut],
    [minX, minY + cut],
  ];
}

/** Where a corner of an ellipse is: its direction from the middle, and how far it is, compared to the radii. */
type EllipseCorner = [cosine: number, sine: number, reach: number];

const ellipseCorners = new Map<string, EllipseCorner[]>();

/** The corners for a number of sides. Models have thousands of ellipses, but only a few kinds. */
function getEllipseCorners(sides: number, squareness: number): EllipseCorner[] {
  const key = `${sides}|${squareness}`;
  let corners = ellipseCorners.get(key);

  if (!corners) {
    corners = Array.from({ length: sides }, (_value, i): EllipseCorner => {
      const angle = ((i + 0.5) / sides) * Math.PI * 2;
      const cosine = Math.cos(angle);
      const sine = Math.sin(angle);

      return [cosine, sine, (Math.abs(cosine) ** squareness + Math.abs(sine) ** squareness) ** (-1 / squareness)];
    });
    ellipseCorners.set(key, corners);
  }

  return corners;
}

/** An ellipse, or something between that and a rectangle when the squareness is higher than 2. */
function createEllipse(centre: Vector, radii: Vector, sides: number, squareness = 2): Vector[] {
  return getEllipseCorners(sides, squareness).map(([cosine, sine, reach]) => [
    centre[0] + cosine * radii[0] * reach,
    centre[1] + sine * radii[1] * reach,
  ]);
}

/** Keeps the part of a convex outline where the distance is not negative. */
function clipOutline(corners: Vector[], getDistance: (corner: Vector) => number): Vector[] {
  return corners.flatMap((corner, i) => {
    const next = corners[(i + 1) % corners.length];
    const distance = getDistance(corner);
    const nextDistance = getDistance(next);
    const kept: Vector[] = distance >= 0 ? [corner] : [];

    if (distance >= 0 !== nextDistance >= 0) {
      const amount = distance / (distance - nextDistance);
      kept.push([corner[0] + (next[0] - corner[0]) * amount, corner[1] + (next[1] - corner[1]) * amount]);
    }

    return kept;
  });
}

function limitOutline(outline: Vector[], { minX, maxX, minY, maxY }: FloorLimits): Vector[] {
  let limited = outline;

  if (minX !== undefined) {
    limited = clipOutline(limited, ([x]) => x - minX);
  }

  if (maxX !== undefined) {
    limited = clipOutline(limited, ([x]) => maxX - x);
  }

  if (minY !== undefined) {
    limited = clipOutline(limited, ([, y]) => y - minY);
  }

  if (maxY !== undefined) {
    limited = clipOutline(limited, ([, y]) => maxY - y);
  }

  return limited;
}

/** Turns a solid, which makes a hull of it because its bottom and top aren't level any more. */
function turnSolid(solid: Solid, turnPoint: (point: Point3D) => Point3D): Hull {
  const { colour, group, layer, isGlowing, isRound, shakesOffSnow } = solid;
  const bottom = solid.bottom.map(([x, y]) => turnPoint({ x, y, z: solid.minZ }));
  const top = solid.top.map(([x, y]) => turnPoint({ x, y, z: solid.maxZ }));

  const sides = bottom.map((start, i): Panel => {
    const next = (i + 1) % bottom.length;

    return { corners: [top[i], top[next], bottom[next], start], normal: getNormal(start, bottom[next], top[i]) };
  });

  const ends: Panel[] = [
    { corners: bottom, normal: getNormal(bottom[0], bottom[2], bottom[1]) },
    { corners: top, normal: getNormal(top[0], top[1], top[2]), isTop: true },
  ];

  return {
    colour,
    group,
    layer,
    isGlowing,
    isRound,
    shakesOffSnow,
    panels: solid.isOpen ? sides : [...sides, ...ends],
  };
}

type SolidDetails = Pick<Solid, 'colour' | 'isGlowing' | 'catchesSnow' | 'isRound' | 'isOpen' | 'isHollow' | 'curve'>;

/** Creates an empty model, and the sculptor that adds parts to it. */
export function createSculptor(): { model: Model; sculptor: Sculptor } {
  const model: Model = { solids: [], hulls: [], marks: [], glasses: [] };
  let group = 0;
  let layer = 0;

  /** What turnParts() does to points right now, if anything. */
  let turnPoint: ((point: Point3D) => Point3D) | null = null;

  /** Whether shakeOffSnow() is adding parts right now. */
  let shakesOffSnow = false;

  function addSolid(solid: Solid): void {
    if (turnPoint) {
      model.hulls.push(turnSolid(solid, turnPoint));
    } else {
      model.solids.push(solid);
    }
  }

  function createSolid(bottom: Vector[], top: Vector[], minZ: number, maxZ: number, details: SolidDetails): Solid {
    // The outside is found by walking around the outline, which only works in one direction.
    const isReversed = getArea(bottom) < 0;

    return {
      ...details,
      bottom: isReversed ? bottom.toReversed() : bottom,
      top: isReversed ? top.toReversed() : top,
      minZ,
      maxZ,
      group,
      layer,
      shakesOffSnow,
    };
  }

  function createBox(
    [minX, minY, minZ, maxX, maxY, maxZ]: number[],
    colour: string,
    { chamfer = 0, taper = 0, isGlowing, isOpen }: BoxShape,
    isHollow = false,
  ): Solid {
    const [taperX, taperY] = typeof taper === 'number' ? [taper, taper] : taper;
    const bottom = createRectangle(minX, minY, maxX, maxY, chamfer);
    const top = createRectangle(minX + taperX, minY + taperY, maxX - taperX, maxY - taperY, chamfer);

    return createSolid(bottom, top, minZ, maxZ, { colour, isGlowing, isOpen, isHollow });
  }

  /** The slices of a ball, each a pixel high. A ball moves along with turnParts(), but doesn't turn itself. */
  function createBallSlices(
    middlePoint: Point3D,
    radii: Point3D,
    colour: string,
    { minZ = -Infinity, maxZ = Infinity, getLimits }: BallCut,
    form: BallForm,
  ): Solid[] {
    const centre = turnPoint ? turnPoint(middlePoint) : middlePoint;
    const bottom = Math.max(Math.floor(centre.z - radii.z), minZ);
    const top = Math.min(Math.ceil(centre.z + radii.z), maxZ);
    const slices: Solid[] = [];

    for (let z = bottom; z < top; z++) {
      const middle = z + 0.5;
      const width = getBallWidth(form, (middle - centre.z) / radii.z);
      const limits = getLimits ? getLimits(middle) : {};

      if (!width || !limits) {
        continue;
      }

      const sliceRadii: Vector = [radii.x * width, radii.y * width];
      const slice = createEllipse([centre.x, centre.y], sliceRadii, BALL_SIDES, form.squareness);
      const outline = limitOutline(slice, limits);

      if (outline.length >= 3) {
        slices.push(createSolid(outline, outline, z, z + 1, { colour, curve: { centre, radii, form } }));
      }
    }

    return slices;
  }

  const sculptor: Sculptor = {
    startShape(shapeLayer = 0) {
      group += 1;
      layer = shapeLayer;
    },

    addBox(minX, minY, minZ, maxX, maxY, maxZ, colour, { bevel, ...shape } = {}) {
      const edge = bevel ? maxZ - 1 : maxZ;
      addSolid(createBox([minX, minY, minZ, maxX, maxY, edge], colour, shape));

      if (bevel) {
        addSolid(createBox([minX, minY, edge, maxX, maxY, maxZ], colour, { ...shape, taper: bevel }));
      }
    },

    addPrism(bottom, top, minZ, maxZ, colour, { isGlowing } = {}) {
      addSolid(createSolid(bottom, top, minZ, maxZ, { colour, isGlowing }));
    },

    addHollowBox(minX, minY, minZ, maxX, maxY, maxZ, colour, shape = {}) {
      model.solids.push(createBox([minX, minY, minZ, maxX, maxY, maxZ], colour, shape, true));
    },

    addGlass(minX, minY, minZ, maxX, maxY, maxZ, colour, opacity, shape = {}) {
      model.glasses.push({ ...createBox([minX, minY, minZ, maxX, maxY, maxZ], colour, shape), opacity });
    },

    addCylinder(x, y, radius, minZ, maxZ, colour, { taper = 0, bevel = 0, isGlowing, catchesSnow } = {}) {
      const details: SolidDetails = { colour, isGlowing, catchesSnow, isRound: true };
      const createCircle = (size: number) => createEllipse([x, y], [size, size], CYLINDER_SIDES);
      const edge = bevel ? maxZ - 1 : maxZ;
      const topRadius = radius - taper;
      addSolid(createSolid(createCircle(radius), createCircle(topRadius), minZ, edge, details));

      if (bevel) {
        addSolid(createSolid(createCircle(topRadius), createCircle(topRadius - bevel), edge, maxZ, details));
      }
    },

    addBall(middlePoint, radii, colour, cut = {}, form = ROUND) {
      model.solids.push(...createBallSlices(middlePoint, radii, colour, cut, form));
    },

    addJelly(middlePoint, radii, colour, opacity, cut = {}, form = ROUND) {
      for (const slice of createBallSlices(middlePoint, radii, colour, cut, form)) {
        model.glasses.push({ ...slice, opacity });
      }
    },

    addLeaf(stem, tip, width, colour) {
      const deltaX = tip.x - stem.x;
      const deltaY = tip.y - stem.y;
      const length = Math.hypot(deltaX, deltaY);

      // The widest point is a bit closer to the stem, and bulges up because leaves hang down towards their tip.
      const middle: Point3D = {
        x: stem.x + deltaX * 0.45,
        y: stem.y + deltaY * 0.45,
        z: Math.max(stem.z, tip.z) + 1,
      };

      const panels = [1, -1].flatMap((side): Panel[] => {
        const sideX = (-deltaY / length) * side;
        const sideY = (deltaX / length) * side;
        const edge: Point3D = {
          x: middle.x + (sideX * width) / 2,
          y: middle.y + (sideY * width) / 2,
          z: middle.z - 1,
        };

        // Steeper than the leaf is, because the fold would be hard to see otherwise.
        const normal: Point3D = { x: sideX, y: sideY, z: 0.4 };

        return [
          { corners: [stem, edge, middle], normal },
          { corners: [middle, edge, tip], normal },
        ];
      });
      model.hulls.push({ panels, colour, group, layer });
    },

    turnParts(pivot, turn, addParts) {
      const isTurned = Object.values(turn).some((angle) => angle !== 0);
      const outerTurn = turnPoint;

      if (isTurned) {
        turnPoint = (point) => {
          const turned = turnAround(point, pivot, turn);

          return outerTurn ? outerTurn(turned) : turned;
        };
      }

      addParts();
      turnPoint = outerTurn;
    },

    shakeOffSnow(addParts) {
      shakesOffSnow = true;
      addParts();
      shakesOffSnow = false;
    },

    addMark(point, width, height, colour, offset = [-Math.floor(width / 2), -Math.floor(height / 2)]) {
      model.marks.push({ point: turnPoint ? turnPoint(point) : point, width, height, colour, offset, group });
    },
  };

  return { model, sculptor };
}
