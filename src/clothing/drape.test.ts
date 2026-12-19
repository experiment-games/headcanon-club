import { describe, expect, it } from 'vitest';
import { buildAvatar } from '../avatar/avatarParts';
import { BODY_SHAPES } from '../avatar/bodyShapes';
import { BLEND_STEPS, POSE_FRAME_COUNTS, type Pose, STANDING_STILL, type Stance } from '../avatar/posture';
import { createSculptor, type Solid } from '../drawing/solids';
import type { Line3D, Point3D, Vector } from '../types';
import { BOTTOMS } from './bottoms';
import { drapeCloth, type RestingCloth } from './drape';
import { wear } from './wardrobe';

const SKIRT_COLOUR = '#ee5a5a';
const LEG_COLOUR = BOTTOMS.skirt.getLegColours(SKIRT_COLOUR).thigh;

/** How far a leg may be outside the cloth, in tiles. Less than this is never visible. */
const TOLERANCE = 0.005;

const CLOTH: RestingCloth = {
  x: 0.5,
  y: 0.5,
  hem: { z: 5, width: 0.3, depth: 0.2 },
  waist: { z: 13, width: 0.2, depth: 0.1 },
  chamfer: 0.05,
};

function mix(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** How far a point is outside an outline that goes around counterclockwise. Negative is inside. */
function getDistanceOutside({ x, y }: Point3D, outline: Vector[]): number {
  return Math.max(
    ...outline.map(([startX, startY], i) => {
      const [endX, endY] = outline[(i + 1) % outline.length];
      const length = Math.hypot(endX - startX, endY - startY);

      return length < 1e-6 ? -Infinity : ((x - startX) * (endY - startY) - (y - startY) * (endX - startX)) / length;
    }),
  );
}

function getOutlineAt(slices: Pick<Solid, 'bottom' | 'top' | 'minZ' | 'maxZ'>[], z: number): Vector[] | null {
  const slice = slices.find(({ minZ, maxZ }) => minZ <= z && z <= maxZ);

  if (!slice) {
    return null;
  }

  const amount = (z - slice.minZ) / (slice.maxZ - slice.minZ);

  return slice.bottom.map(([x, y], i): Vector => [mix(x, slice.top[i][0], amount), mix(y, slice.top[i][1], amount)]);
}

/** How far the legs of someone in a skirt stick out of it at most, in tiles. */
function getLegDistanceOutside(body: number, stance: Stance): number {
  const { model, sculptor } = createSculptor();
  const look = { body, skin: '#c98d63', hair: '#2b2238', style: 3, clothes: wear({ skirt: SKIRT_COLOUR }) };
  buildAvatar(sculptor, look, 1, stance);

  // The trousers under it have the same colour, but come later.
  const skirtGroup = model.solids.find(({ colour }) => colour === SKIRT_COLOUR)?.group;
  const skirt = model.solids.filter(({ group }) => group === skirtGroup);
  expect(skirt.length).toBeGreaterThan(1);

  const edges = [
    ...model.hulls
      .filter(({ colour }) => colour === LEG_COLOUR)
      .flatMap(({ panels }) =>
        panels.flatMap(({ corners }) =>
          corners.map((corner, i): Line3D => [corner, corners[(i + 1) % corners.length]]),
        ),
      ),
    ...model.solids
      .filter(({ colour }) => colour === LEG_COLOUR)
      .flatMap(({ bottom, top, minZ, maxZ }) =>
        bottom.map(([x, y], i): Line3D => [
          { x, y, z: minZ },
          { x: top[i][0], y: top[i][1], z: maxZ },
        ]),
      ),
  ];
  expect(edges.length).toBeGreaterThan(0);

  const distances = edges.flatMap(([start, end]) =>
    [0, 0.25, 0.5, 0.75, 1].map((amount) => {
      const point = {
        x: mix(start.x, end.x, amount),
        y: mix(start.y, end.y, amount),
        z: mix(start.z, end.z, amount),
      };
      const outline = getOutlineAt(skirt, point.z);

      return outline ? getDistanceOutside(point, outline) : -Infinity;
    }),
  );

  return Math.max(...distances);
}

describe('draped cloth', () => {
  it('keeps its own shape when nothing pushes against it', () => {
    const slices = drapeCloth(CLOTH, []);
    const getFront = (outline: Vector[]) => Math.max(...outline.map(([x]) => x));

    expect([slices[0].minZ, slices[slices.length - 1].maxZ]).toEqual([CLOTH.hem.z, CLOTH.waist.z]);
    expect(getFront(slices[0].bottom)).toBeCloseTo(CLOTH.x + CLOTH.hem.depth);
    expect(getFront(slices[slices.length - 1].top)).toBeCloseTo(CLOTH.x + CLOTH.waist.depth);
  });

  it('falls straight down from a knee that pushes it out', () => {
    const slices = drapeCloth(CLOTH, [
      [
        { x: 0.5, y: 0.5, z: 12 },
        { x: 0.9, y: 0.5, z: 9 },
      ],
    ]);
    const fronts = slices.filter(({ maxZ }) => maxZ <= 9).map(({ bottom }) => Math.max(...bottom.map(([x]) => x)));

    expect(Math.min(...fronts)).toBeGreaterThanOrEqual(0.9);
    expect(Math.max(...fronts)).toBeCloseTo(Math.min(...fronts));
  });

  it('ignores what is below the hem', () => {
    const foot: Line3D = [
      { x: 1.2, y: 0.5, z: 0 },
      { x: 1.2, y: 0.5, z: 3 },
    ];

    expect(drapeCloth(CLOTH, [foot])).toEqual(drapeCloth(CLOTH, []));
  });
});

describe('a skirt', () => {
  const poses = Object.keys(POSE_FRAME_COUNTS) as Pose[];

  it.each(poses)('has the legs inside it in every frame of the pose %s', (pose) => {
    for (const body of BODY_SHAPES.keys()) {
      for (let frame = 0; frame < POSE_FRAME_COUNTS[pose]; frame++) {
        for (let blend = 1; blend <= BLEND_STEPS; blend++) {
          const distance = getLegDistanceOutside(body, { ...STANDING_STILL, pose, frame, blend });

          expect(distance, `body ${body}, frame ${frame}, blend ${blend}`).toBeLessThanOrEqual(TOLERANCE);
        }
      }
    }
  });
});
