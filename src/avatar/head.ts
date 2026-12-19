import type { BallForm } from '../drawing/solids';
import type { Point3D } from '../types';

/** The size of a head from its middle: x and y in tiles, z in pixels. */
export const HEAD_RADII: Point3D = { x: 0.245, y: 0.26, z: 6.5 };

/** A round top with full cheeks and a broad jaw. */
export const HEAD_FORM: BallForm = { squareness: 3, jaw: 5, chin: 0.1 };
