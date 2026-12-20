import type { PropName } from '../../avatar/props';
import { getMiddle } from '../../furniture/middle';
import { playSlide } from '../../sound';
import type { Furniture } from '../../types';
import { player, raiseArms } from '../../world/characters';
import { clock } from '../../world/state';
import type { FlyingProp } from '../activity';

// Kitchens where the player throws what they need from its own place into a blender or a bowl.

const THROW_SECONDS = 0.45;
const THROW_HEIGHT = 24;

/** Where something starts, and where it falls into the other piece, in pixels above the floor. */
const THROW_FROM = 26;
const THROW_TO = 34;

interface Throwable {
  prop: PropName;
}

export function createThrower<Part extends Throwable>() {
  let thrown: { part: Part; station: Furniture; startedAt: number } | null = null;

  return {
    isBusy: () => thrown !== null,

    clear() {
      thrown = null;
    },

    throwFrom(station: Furniture, part: Part) {
      thrown = { part, station, startedAt: clock.now };
      raiseArms(player, THROW_SECONDS);
      playSlide(420, 760, 0.18);
    },

    /** What has just landed, once. */
    takeLanded(): Part | null {
      if (!thrown || clock.now - thrown.startedAt < THROW_SECONDS) {
        return null;
      }

      const { part } = thrown;
      thrown = null;

      return part;
    },

    listFlyingProps(target: Furniture | undefined): FlyingProp[] {
      if (!thrown || !target) {
        return [];
      }

      const share = Math.min(1, (clock.now - thrown.startedAt) / THROW_SECONDS);
      const from = getMiddle(thrown.station);
      const to = getMiddle(target);

      return [
        {
          prop: thrown.part.prop,
          x: from.x + (to.x - from.x) * share,
          y: from.y + (to.y - from.y) * share,
          z: THROW_FROM + (THROW_TO - THROW_FROM) * share + Math.sin(share * Math.PI) * THROW_HEIGHT,
        },
      ];
    },
  };
}
