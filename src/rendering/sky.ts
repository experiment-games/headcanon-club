import { mixColours } from '../drawing/colour';

export interface Sky {
  top: string;
  bottom: string;
}

interface SkyKeyframe extends Sky {
  hour: number;
}

interface DarknessKeyframe {
  hour: number;
  darkness: number;
}

// Where the moon and sun are outside, in tiles along a right wall. Only glass in front of them shows them.
export const MOON_DISTANCE = 2;
export const SUN_DISTANCE = 9;

const SKY_KEYFRAMES: SkyKeyframe[] = [
  { hour: 0, top: '#0c1238', bottom: '#1f2356' },
  { hour: 5, top: '#141a4a', bottom: '#3b2a63' },
  { hour: 6.5, top: '#5b6bb5', bottom: '#f6a77a' },
  { hour: 8, top: '#6fb7ee', bottom: '#c9e8f7' },
  { hour: 16, top: '#58a9ea', bottom: '#bfe3f6' },
  { hour: 18.5, top: '#5a5fae', bottom: '#f59a6b' },
  { hour: 20, top: '#231d57', bottom: '#7a3f73' },
  { hour: 21.5, top: '#0c1238', bottom: '#1f2356' },
  { hour: 24, top: '#0c1238', bottom: '#1f2356' },
];

const DARKNESS_KEYFRAMES: DarknessKeyframe[] = [
  { hour: 0, darkness: 1 },
  { hour: 5, darkness: 1 },
  { hour: 7, darkness: 0.15 },
  { hour: 8, darkness: 0 },
  { hour: 17, darkness: 0 },
  { hour: 19, darkness: 0.5 },
  { hour: 21, darkness: 1 },
  { hour: 24, darkness: 1 },
];

const GOLDEN_KEYFRAMES = [
  { hour: 0, strength: 0 },
  { hour: 15.5, strength: 0 },
  { hour: 17, strength: 1 },
  { hour: 18.5, strength: 1 },
  { hour: 20, strength: 0 },
  { hour: 24, strength: 0 },
];

/** Finds the keyframes around an hour, and how far it is from the first to the second (0-1). */
function findKeyframes<Keyframe extends { hour: number }>(
  keyframes: Keyframe[],
  hour: number,
): [from: Keyframe, to: Keyframe, progress: number] {
  const nextIndex = Math.max(
    1,
    keyframes.findIndex((keyframe) => hour <= keyframe.hour),
  );
  const from = keyframes[nextIndex - 1];
  const to = keyframes[nextIndex];

  return [from, to, (hour - from.hour) / (to.hour - from.hour)];
}

export function getSky(hour: number): Sky {
  const [from, to, progress] = findKeyframes(SKY_KEYFRAMES, hour);

  return { top: mixColours(from.top, to.top, progress), bottom: mixColours(from.bottom, to.bottom, progress) };
}

/** How golden the light outside is, from 0 to 1. It is strongest when the sun is low. */
export function getGoldenLight(hour: number): number {
  const [from, to, progress] = findKeyframes(GOLDEN_KEYFRAMES, hour);

  return from.strength + (to.strength - from.strength) * progress;
}

/** How dark it is, from 0 (day) to 1 (night). */
export function getDarkness(hour: number): number {
  const [from, to, progress] = findKeyframes(DARKNESS_KEYFRAMES, hour);

  return from.darkness + (to.darkness - from.darkness) * progress;
}
