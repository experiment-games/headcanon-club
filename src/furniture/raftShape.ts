import { shadeColour } from '../drawing/colour';
import type { Sculptor } from '../drawing/solids';
import type { Point } from '../types';

const LOG = '#b9804a';
const ROPE = '#e3cd9d';
const POLE = '#7a4a2c';

const LOG_COUNT = 5;
const LOG_RADIUS = 0.135;

/** Half the length of the logs, in pixels of height because each is made upright and then laid down. */
const HALF_LENGTH = 15;

/** How high the top of the logs is, in pixels. */
export const RAFT_DECK = 6;

type RaftSculptor = Pick<Sculptor, 'addBox' | 'addCylinder' | 'turnParts'> & { startShape: () => void };

/** Adds a raft of logs that points towards +x, with a flag at the back. The point is its middle. */
export function addRaft(
  { startShape, addBox, addCylinder, turnParts }: RaftSculptor,
  { x, y }: Point,
  flagColour: string,
): void {
  const middle = RAFT_DECK - LOG_RADIUS * 20;

  for (let i = 0; i < LOG_COUNT; i++) {
    const logY = y + (i - (LOG_COUNT - 1) / 2) * LOG_RADIUS * 2;
    const length = HALF_LENGTH - (i % 2) * 1.5;

    turnParts({ x, y: logY, z: middle }, { forward: -90 }, () => {
      startShape();
      addCylinder(x, logY, LOG_RADIUS, middle - length, middle + length, shadeColour(LOG, (i % 3) * 0.08 - 0.08));
      startShape();
      addCylinder(x, logY, LOG_RADIUS - 0.04, middle + length, middle + length + 0.3, shadeColour(LOG, 0.35));
    });
  }

  // Ropes that tie the logs together
  for (const along of [-0.45, 0.45]) {
    startShape();
    addBox(x + along - 0.05, y - 0.7, RAFT_DECK - 2, x + along + 0.05, y + 0.7, RAFT_DECK + 1, ROPE);
  }

  startShape();
  addCylinder(x - 0.6, y + 0.5, 0.035, RAFT_DECK, RAFT_DECK + 27, POLE);
  startShape();
  addBox(x - 0.62, y + 0.5, RAFT_DECK + 18, x - 0.58, y + 0.98, RAFT_DECK + 27, flagColour, { taper: [0, 0.06] });
}
