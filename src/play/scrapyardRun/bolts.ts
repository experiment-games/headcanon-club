import { addPole } from '../../furniture/beamShape';
import { INVENTOR } from '../../furniture/inventorShape';
import type { Sculptor } from '../../drawing/solids';
import type { Point3D } from '../../types';

// The bolts of robots of the scrapyard, which come loose when their wires are crossed.

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Where something ends that starts at a point and sticks out level, in a direction in degrees from the front. */
export function reachOut(from: Point3D, degrees: number, distance: number, rise = 0): Point3D {
  const angle = toRadians(degrees);

  return { x: from.x + Math.cos(angle) * distance, y: from.y + Math.sin(angle) * distance, z: from.z + rise };
}

export interface BoltForm {
  /** Which way it sticks out, in degrees from the front. */
  degrees: number;
  /** How much higher its head is than its root, in pixels. */
  rise: number;
  /** How far it sticks out, in tiles. Its thickness follows from that. */
  length: number;
}

/** A bolt that sticks out of a robot at an angle, with a head that is easy to see. */
export function addLooseBolt(sculptor: Sculptor, root: Point3D, { degrees, rise, length }: BoltForm): void {
  const along = (share: number) => reachOut(root, degrees, length * share, rise * share);
  sculptor.startShape();
  addPole(sculptor, [root, along(0.7)], length * 0.18, INVENTOR.steel);
  sculptor.startShape();
  addPole(sculptor, [along(0.62), along(1)], length * 0.42, INVENTOR.paleBrass);
}

/** The head of a bolt that is tight, flat against the robot. */
export function addTightBolt(sculptor: Sculptor, root: Point3D, degrees: number, length: number): void {
  sculptor.startShape();
  addPole(sculptor, [root, reachOut(root, degrees, length * 0.24)], length * 0.24, INVENTOR.paleBrass);
}
