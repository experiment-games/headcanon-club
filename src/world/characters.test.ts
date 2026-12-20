import { beforeEach, describe, expect, it } from 'vitest';
import { findGuest, mika, player, poppy, sitOn, togglePlayerDance, updateCharacter, walkTo, wave } from './characters';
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
  Object.assign(player, {
    x: 0,
    y: 5,
    nextTile: null,
    stepProgress: 0,
    path: [],
    goal: null,
    seat: null,
    gesture: null,
  });
});

describe('findGuest', () => {
  it('finds the guest when the player has the same name', () => {
    player.name = poppy.name;

    expect(findGuest(poppy.name)).toBe(poppy);
  });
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

describe('gestures in a seat', () => {
  beforeEach(() => {
    sitOn(player, addFurniture('chair', 4, 5));
  });

  it('can wave without getting up', () => {
    walkUntilArrived();
    wave(player);

    expect(player.gesture).toBe('wave');
    expect(player.seat).not.toBeNull();
  });

  it('cannot dance, and stays seated', () => {
    walkUntilArrived();
    togglePlayerDance();

    expect(player.gesture).toBeNull();
    expect(player.seat).not.toBeNull();
  });

  it('stops dancing when sitting down', () => {
    togglePlayerDance();
    walkUntilArrived();

    expect(player.seat).not.toBeNull();
    expect(player.gesture).toBeNull();
  });
});

describe('carrying something', () => {
  it('holds out an arm, and lowers it afterwards', () => {
    player.heldProp = 'coffee';
    updateCharacter(player, 0.1);
    expect(player.armReach).toBeGreaterThan(0);
    expect(player.armReach).toBeLessThan(1);

    updateCharacter(player, 1);
    expect(player.armReach).toBe(1);

    player.heldProp = null;
    updateCharacter(player, 1);
    expect(player.armReach).toBe(0);
  });
});
