import type { ShapeBuilder } from './definition';

interface LegPlaces {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

interface LegStyle {
  height: number;
  /** In tiles. */
  thickness: number;
  colour: string;
}

/** Four legs in the corners of an area. They get a bit thinner towards the floor. */
export function addLegs(
  { startShape, addBox }: ShapeBuilder,
  { minX, minY, maxX, maxY }: LegPlaces,
  { height, thickness, colour }: LegStyle,
): void {
  for (const x of [minX, maxX - thickness]) {
    for (const y of [minY, maxY - thickness]) {
      startShape();
      addBox(x, y, 0, x + thickness, y + thickness, height, colour, { taper: -0.015 });
    }
  }
}
