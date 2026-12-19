import { beforeEach, describe, expect, it } from 'vitest';
import { getCoins, restoreWallet } from '../../unlocks';
import { player } from '../../world/characters';
import { furnishPublicRooms } from '../../world/publicRooms';
import { goToRoom } from '../../world/rooms';
import { isInsideShape } from '../../world/roomShapes';
import { grounds, pirateCove, room } from '../../world/state';
import { getDoneCount, play, restorePlay } from '../playState';
import { findActivityAt, startActivity, stopActivity } from '../runActivity';
import { runFor, runUntil } from '../simulate';
import { RAFT_RACE } from './raftRace';

const getCloseUp = () => RAFT_RACE.getCloseUp!();
const listRafts = () => room.furniture.filter(({ type }) => type === 'raft');

beforeEach(() => {
  goToRoom(grounds);
  stopActivity();
  restorePlay(undefined);
  restoreWallet();
  furnishPublicRooms();
  goToRoom(pirateCove);
});

describe('the raft race', () => {
  it('opens once the player has stepped onto a raft, and ends on the beach', () => {
    expect(findActivityAt(listRafts()[0])).toBe(RAFT_RACE);
    startActivity(RAFT_RACE);
    expect(getCloseUp()).toBeNull();
    expect(RAFT_RACE.listLitTiles!()).toHaveLength(listRafts().length);

    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    expect(player).toMatchObject({ x: listRafts()[0].x, y: listRafts()[0].y });
    stopActivity();
    expect(getCloseUp()).toBeNull();
    expect(isInsideShape(room.shape, player.x, player.y)).toBe(true);
  });

  it('can start at every raft', () => {
    startActivity(RAFT_RACE);
    const raft = listRafts().at(-1)!;
    expect(RAFT_RACE.clickFurniture!(raft)).toBe(true);
    expect(runUntil(() => getCloseUp() !== null)).toBe(true);
    expect(player).toMatchObject({ x: raft.x, y: raft.y });
  });

  it('takes nobody along to another place', () => {
    startActivity(RAFT_RACE);
    runUntil(() => getCloseUp() !== null);
    goToRoom(grounds);

    expect([play.activity, getCloseUp()]).toEqual([null, null]);
    expect(player).toMatchObject(grounds.shape.door);
  });

  it('waits for the first click, and earns nothing for who lets go of the oar', () => {
    startActivity(RAFT_RACE, 'hard');
    runUntil(() => getCloseUp() !== null);
    runFor(10);
    expect(play.mistakeCount).toBe(0);

    getCloseUp()!.press();
    getCloseUp()!.pointAt({ x: -500, y: 0 });
    expect(runUntil(() => play.mistakeCount > 2)).toBe(true);
    runFor(60);
    expect([getCoins(), getDoneCount(RAFT_RACE)]).toEqual([0, 0]);
  });
});
