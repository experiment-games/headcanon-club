import { describe, expect, it } from 'vitest';
import { CATALOGUE } from '../../furniture/catalogue';
import { getCoveredTiles } from '../../furniture/geometry';
import { JOINT_ARMS, JOINT_STATES } from '../../furniture/joints';
import { isValidState } from '../../furniture/states';
import { createRandom } from '../../random';
import { createDungeon } from '../maze/dungeon';
import { TUNNEL_STYLE } from './style';

const SEEDS = Array.from({ length: 30 }, (_value, i) => i + 1);

const JOINTS = Object.values(TUNNEL_STYLE.joints!).map(({ type }) => type);

describe('the maps of the gloop tunnels', () => {
  it.each(SEEDS)('only have pieces in a state that they can be in, with seed %i', (seed) => {
    const { furniture } = createDungeon(createRandom(seed), 3, 2, TUNNEL_STYLE);

    for (const [type, , , , state = 0] of furniture) {
      expect(isValidState(CATALOGUE[type], state), `${type} in state ${state}`).toBe(true);
    }
  });

  it.each(SEEDS)('join the wall on every corner, with seed %i', (seed) => {
    const { furniture, shape } = createDungeon(createRandom(seed), 3, 2, TUNNEL_STYLE);
    const wallKeys = new Set(
      furniture
        .filter(([, x, y]) => shape.tiles[y][x] === TUNNEL_STYLE.ground.strip)
        .flatMap(([type, x, y, rotation]) => getCoveredTiles(CATALOGUE[type], x, y, rotation))
        .map(({ x, y }) => `${x},${y}`),
    );
    const corners = furniture.filter(([type]) => JOINTS.includes(type));

    expect(corners.length).toBeGreaterThan(3);

    for (const [, x, y, , state = 0] of corners) {
      const arms = JOINT_ARMS.filter((arm) => (state % JOINT_STATES) & arm.state);

      // A corner joins at least two stretches of wall, and each of them is there.
      expect(arms.length).toBeGreaterThanOrEqual(2);

      for (const { step } of arms) {
        expect(wallKeys.has(`${x + step.x},${y + step.y}`)).toBe(true);
      }
    }
  });
});
