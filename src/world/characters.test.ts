import { beforeEach, describe, expect, it } from 'vitest';
import { mika, player, sitOn, updateCharacter, walkTo } from './characters';
import { addFurniture, rebuildTileMaps } from './room';
import { room } from './state';

function walkUntilArrived(): void {
  for (let i = 0; i < 1000 && (player.path.length || player.nextTile || player.goal); i++) {
    updateCharacter(player, 0.05);
  }
}

beforeEach(() => {
  room.furniture = [];
  rebuildTileMaps();
  Object.assign(player, { x: 0, y: 5, nextTile: null, stepProgress: 0, path: [], goal: null, seat: null });
});

describe('sitting down', () => {
  it('claims the seat on the way there', () => {
    const chair = addFurniture('chair', 4, 5);

    expect(sitOn(player, chair)).toBe(true);
    expect(sitOn(mika, chair)).toBe(false);

    walkUntilArrived();
    expect(player.seat?.furniture).toBe(chair);
  });

  it('gives up the seat when walking somewhere else before arriving', () => {
    const chair = addFurniture('chair', 4, 5);
    sitOn(player, chair);
    updateCharacter(player, 0.05);
    walkTo(player, 0, 9);

    expect(chair.occupants[0]).toBeNull();

    walkUntilArrived();
    expect(sitOn(player, chair)).toBe(true);
  });

  it('gives up the first seat when choosing another one', () => {
    const firstChair = addFurniture('chair', 4, 5);
    const secondChair = addFurniture('chair', 4, 8);
    sitOn(player, firstChair);
    sitOn(player, secondChair);

    expect(firstChair.occupants[0]).toBeNull();
    expect(secondChair.occupants[0]).toBe(player);
  });

  it('frees the seat when getting up', () => {
    const chair = addFurniture('chair', 4, 5);
    sitOn(player, chair);
    walkUntilArrived();
    walkTo(player, 0, 5);

    expect(player.seat).toBeNull();
    expect(chair.occupants[0]).toBeNull();
  });
});
