import { type ColouredBox, createTurnedSprites, type SpriteSize } from '../drawing/turnedBoxes';
import type { Sprite } from '../types';

export const VACUUM_SIZE: SpriteSize = { width: 26, height: 22, feetX: 13, feetY: 15 };

/** The light blinks between these. */
const LIGHT_COLOURS = ['#ff7a6b', '#4fd1b8'];
export const VACUUM_FRAME_COUNT = LIGHT_COLOURS.length;

const BODY_COLOUR = '#d3d7e8';
const BUMPER_COLOUR = '#4a4f78';
const BODY_HEIGHT = 5;

/** The round body, cut into strips from side to side. Each has its sides (y) and half its length (x). */
const BODY_STRIPS = [
  { minY: 0.15, maxY: 0.23, halfLength: 0.17 },
  { minY: 0.23, maxY: 0.34, halfLength: 0.28 },
  { minY: 0.34, maxY: 0.66, halfLength: 0.35 },
  { minY: 0.66, maxY: 0.77, halfLength: 0.28 },
  { minY: 0.77, maxY: 0.85, halfLength: 0.17 },
];

const spriteCache = new Map<string, Sprite>();

/** Builds a robot vacuum that drives towards +x, with its bumper and light at the front. */
function buildVacuum(frame: number): ColouredBox[] {
  const body = BODY_STRIPS.flatMap(({ minY, maxY, halfLength }): ColouredBox[] => {
    const front = 0.5 + halfLength;

    return [
      { minX: 0.5 - halfLength, minY, minZ: 0, maxX: front, maxY, maxZ: BODY_HEIGHT, colour: BODY_COLOUR },
      { minX: front, minY, minZ: 0, maxX: front + 0.06, maxY, maxZ: BODY_HEIGHT - 1, colour: BUMPER_COLOUR },
    ];
  });

  return [
    ...body,
    // Sensor tower at the back
    { minX: 0.26, minY: 0.39, minZ: BODY_HEIGHT, maxX: 0.48, maxY: 0.61, maxZ: BODY_HEIGHT + 2, colour: '#8d96b3' },
    // Light at the front
    {
      minX: 0.64,
      minY: 0.44,
      minZ: BODY_HEIGHT,
      maxX: 0.76,
      maxY: 0.56,
      maxZ: BODY_HEIGHT + 1,
      colour: LIGHT_COLOURS[frame],
    },
  ];
}

export function getVacuumSprite(facing: number, frame: number): Sprite {
  const key = `${facing}|${frame}`;
  let sprite = spriteCache.get(key);

  if (!sprite) {
    [sprite] = createTurnedSprites([buildVacuum(frame)], facing, VACUUM_SIZE);
    spriteCache.set(key, sprite);
  }

  return sprite;
}
