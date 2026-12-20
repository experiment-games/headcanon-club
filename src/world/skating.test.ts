import { beforeEach, describe, expect, it } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { stopActivity } from '../play/runActivity';
import { runFor, runUntil } from '../play/simulate';
import { getLift } from './animation';
import { isStandingStill, placeAt, player, walkTo } from './characters';
import { furnishPublicRooms } from './publicRooms';
import { goToRoom } from './rooms';
import { canDoTrick, doTrick, getRailEnds, slideAlong } from './skating';
import { grounds, nightCity, room } from './state';

const listRails = () => room.furniture.filter(({ type }) => CATALOGUE[type].isRail);

beforeEach(() => {
  stopActivity();
  furnishPublicRooms();
  goToRoom(nightCity);
  player.isSkating = true;
  player.gesture = null;
});

describe('skating', () => {
  it('is faster than walking', () => {
    const measure = () => {
      const [rail] = listRails();
      const [start, end] = getRailEnds(rail);
      placeAt(player, start);
      walkTo(player, end.x + 1, end.y);
      let seconds = 0;
      runUntil(() => {
        seconds++;

        return isStandingStill(player);
      });

      return seconds;
    };

    const skating = measure();
    player.isSkating = false;

    expect(skating).toBeLessThan(measure());
  });

  it('has a trick that goes up and comes down again, only for who has skates on', () => {
    doTrick(player);
    expect(player.gesture).toBe('trick');
    expect(canDoTrick(player)).toBe(false);
    runFor(0.3);
    expect(getLift(player)).toBeGreaterThan(8);
    runFor(1);
    expect([player.gesture, Math.round(getLift(player))]).toEqual([null, 0]);

    player.isSkating = false;
    doTrick(player);
    expect(player.gesture).toBeNull();
  });

  it.each([nightCity, grounds])(
    'slides along every rail, from the nearest end to the other one: $shape.name',
    (place) => {
      goToRoom(place);
      player.isSkating = true;
      expect(listRails().length).toBeGreaterThan(0);

      for (const rail of listRails()) {
        const [start, end] = getRailEnds(rail);
        placeAt(player, end);
        expect(slideAlong(player, rail)).toBe(true);
        runUntil(() => player.railHeight !== null);
        runFor(0.4);
        expect(getLift(player)).toBe(player.railHeight);
        runUntil(() => isStandingStill(player));

        expect([player.x, player.y, player.railHeight]).toEqual([start.x, start.y, null]);
      }
    },
  );

  it('is needed to slide', () => {
    player.isSkating = false;

    expect(slideAlong(player, listRails()[0])).toBe(false);
  });
});
