import type { Vector } from '../types';
import { getRows, getSpan } from './pixels';

const DEPTH_TOLERANCE = 1e-4;

/** How much the depth of a flat surface changes per pixel across and down, or null if it is seen from its side. */
function getDepthSlope(points: Vector[], depths: number[]): Vector | null {
  let slope: Vector | null = null;
  let largestArea = 1e-6;

  // The slope is most precise for the corners that form the largest triangle.
  for (let i = 1; i < points.length; i++) {
    for (let j = i + 1; j < points.length; j++) {
      const firstX = points[i][0] - points[0][0];
      const firstY = points[i][1] - points[0][1];
      const secondX = points[j][0] - points[0][0];
      const secondY = points[j][1] - points[0][1];
      const area = firstX * secondY - firstY * secondX;

      if (Math.abs(area) > largestArea) {
        const firstDepth = depths[i] - depths[0];
        const secondDepth = depths[j] - depths[0];
        largestArea = Math.abs(area);
        slope = [
          (firstDepth * secondY - secondDepth * firstY) / area,
          (firstX * secondDepth - secondX * firstDepth) / area,
        ];
      }
    }
  }

  return slope;
}

/** Remembers for every pixel which surface is closest to the camera, so that surfaces can stick through each other. */
export class Raster<Surface> {
  readonly width: number;
  readonly height: number;
  readonly surfaces: (Surface | undefined)[];
  /** Higher is closer to the camera: x + y in tiles. */
  readonly depths: Float32Array;

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.surfaces = new Array<Surface | undefined>(width * height).fill(undefined);
    this.depths = new Float32Array(width * height).fill(-Infinity);
  }

  /** The index of a pixel, or -1 outside the raster. */
  getIndex(x: number, y: number): number {
    return x >= 0 && x < this.width && y >= 0 && y < this.height ? y * this.width + x : -1;
  }

  /** Goes through all pixels that have a surface. Most of a raster is often empty. */
  forEachSurface(use: (surface: Surface, index: number, x: number, y: number) => void): void {
    for (let i = 0; i < this.surfaces.length; i++) {
      const surface = this.surfaces[i];

      if (surface !== undefined) {
        use(surface, i, i % this.width, Math.floor(i / this.width));
      }
    }
  }

  /** Fills a convex polygon line by line, so that every edge is made of hard pixels. Every corner has a depth. */
  fill(points: Vector[], depths: number[], surface: Surface): void {
    const slope = getDepthSlope(points, depths);

    if (!slope) {
      return;
    }

    const { top, bottom } = getRows(points);
    const lastY = Math.min(this.height, bottom);

    for (let y = Math.max(0, top); y < lastY; y++) {
      const middle = y + 0.5;
      const { left, right } = getSpan(points, middle);
      const lastX = Math.min(this.width, right);

      for (let x = Math.max(0, left); x < lastX; x++) {
        const index = y * this.width + x;
        const depth = depths[0] + (x + 0.5 - points[0][0]) * slope[0] + (middle - points[0][1]) * slope[1];

        if (depth >= this.depths[index] - DEPTH_TOLERANCE) {
          this.depths[index] = depth;
          this.surfaces[index] = surface;
        }
      }
    }
  }
}
