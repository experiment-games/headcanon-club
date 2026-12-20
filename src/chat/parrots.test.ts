import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CATALOGUE } from '../furniture/catalogue';
import { isValidState } from '../furniture/states';
import { play, restorePlay } from '../play/playState';
import type { Activity, CloseUp } from '../play/activity';
import { takeDeeds } from '../quests/deeds';
import { QUESTS } from '../quests/questList';
import { countDoneSteps, startQuest, updateQuests } from '../quests/questProgress';
import type { Furniture } from '../types';
import { placeAt, player } from '../world/characters';
import { useFurniture } from '../world/furnitureActions';
import { furnishPublicRooms } from '../world/publicRooms';
import { addFurniture } from '../world/room';
import { findPlace, isReachable } from '../world/findPlace';
import { createOwnRoom, goToRoom } from '../world/rooms';
import { ROOM_SHAPES } from '../world/roomShapes';
import { clock, grounds, ownRooms, pirateCove, room } from '../world/state';
import { BOT_LINES } from './botLines';
import { showPieceBubble } from './bubbles';
import { updateParrots } from './parrots';
import { playerSay } from './playerSay';
import { PHRASES } from './suggest';

vi.mock('./bubbles', () => ({ showBubble: vi.fn(), showBotLine: vi.fn(), showPieceBubble: vi.fn() }));

const listSaid = () => vi.mocked(showPieceBubble).mock.calls.map(([, , text]) => text);
const listSpeakers = () => vi.mocked(showPieceBubble).mock.calls.map(([parrot]) => parrot);

function wait(seconds: number): void {
  for (let waited = 0; waited < seconds; waited += 0.1) {
    clock.now += 0.1;
    updateParrots();
  }
}

function findPiece(type: string): Furniture {
  return room.furniture.find((piece) => piece.type === type)!;
}

/** The phrase without the squawk behind it. */
function removeSquawk(text: string): string {
  return text.replace(/ (Squawk!|Arr!|Rraak!)$/, '');
}

beforeEach(() => {
  vi.useFakeTimers();
  goToRoom(grounds);
  ownRooms.length = 0;
  furnishPublicRooms();
  goToRoom(pirateCove);
  wait(10);

  // Forgets what was said before.
  playerSay('space');
  vi.clearAllMocks();
  const perch = findPiece('parrotPerch');
  placeAt(
    player,
    findPlace((tile) => Math.hypot(tile.x - perch.x, tile.y - perch.y) < 3 && isReachable(tile)),
  );
});

describe('a parrot', () => {
  it('says again what the player said, as a whole and after a moment', () => {
    playerSay('treasure_x');
    wait(1);
    expect(listSaid()).toEqual([]);
    wait(2);

    expect(listSaid().map(removeSquawk)).toEqual(['X marks the spot!']);
    expect(listSaid()[0]).not.toBe('X marks the spot!');
    wait(20);
    expect(listSaid()).toHaveLength(1);
  });

  it('only ever says a whole approved phrase, or a line of its own', () => {
    const texts = [...PHRASES.values()].map(({ text }) => text);

    for (const id of PHRASES.keys()) {
      playerSay(id);
      wait(3);
    }

    expect(listSaid().length).toBeGreaterThan(texts.length / 2);
    expect(listSaid().filter((text) => !texts.includes(removeSquawk(text)))).toEqual([]);
  });

  it('never repeats someone who is kind, says no or made a mistake, and forgets what it heard before', () => {
    const ids = ['space', 'stop', 'dislike', 'no', 'not_now', 'i_missed', 'i_lost', 'cant_dance', 'confused'];
    playerSay('treasure_x');

    for (const id of ids) {
      playerSay(id);
      wait(5);
      useFurniture(findPiece('parrotPerch'), player);
    }

    expect(listSaid()).toHaveLength(ids.length);
    expect(listSaid().every((text) => BOT_LINES.parrot.includes(text))).toBe(true);
  });

  it('does not hear who is far away, but remembers it for who asks', () => {
    const perch = findPiece('parrotPerch');
    placeAt(
      player,
      findPlace((tile) => Math.hypot(tile.x - perch.x, tile.y - perch.y) > 15 && isReachable(tile)),
    );
    playerSay('ahoy');
    wait(5);
    expect(listSaid()).toEqual([]);

    expect(useFurniture(findPiece('parrotPerch'), player)).toBe(true);
    expect(listSaid().map(removeSquawk)).toEqual(['Ahoy!']);
  });

  it('moves its beak for as long as it talks', () => {
    const perch = findPiece('parrotPerch');
    playerSay('ahoy');
    wait(2.2);
    expect(perch.state).toBe(1);
    wait(3);
    expect(perch.state).toBe(0);
  });

  it('is also on the rowing boat, at both ends', () => {
    for (const place of [pirateCove, grounds]) {
      goToRoom(place);
      vi.clearAllMocks();
      const boat = findPiece('rowingBoat');
      placeAt(player, { x: boat.x + 1, y: boat.y - 1 });
      playerSay('ahoy');
      wait(3);

      expect(listSpeakers()).toEqual([boat]);
    }
  });

  it('says nothing any more once the player has left', () => {
    playerSay('ahoy');
    goToRoom(grounds);
    wait(5);

    expect(listSaid()).toEqual([]);
  });

  it('stays quiet behind the close-up of a game', () => {
    play.activity = { getCloseUp: () => ({}) as CloseUp } as Activity;
    playerSay('ahoy');
    wait(5);
    play.activity = null;

    expect(listSaid()).toEqual([]);
  });

  it('waits for its turn when there are more of them, and not all of them talk', () => {
    goToRoom(createOwnRoom(ROOM_SHAPES.small));
    placeAt(player, { x: 3, y: 3 });
    const parrots = [1, 2, 4, 5].map((x) => addFurniture('parrotPerch', x, 1));
    playerSay('ahoy');
    wait(2.2);
    expect(listSaid()).toHaveLength(1);
    wait(5);

    expect(listSaid()).toHaveLength(3);
    expect(new Set(listSpeakers()).size).toBe(3);
    expect(listSpeakers().every((speaker) => parrots.includes(speaker))).toBe(true);
  });

  it('tells what it knows about a quest, until it has done so', () => {
    const perch = findPiece('parrotPerch');
    const quest = QUESTS.find(({ steps }) => steps.some(({ clue }) => clue))!;
    const { clue } = quest.steps[0];
    takeDeeds();
    startQuest(quest);
    updateQuests();
    playerSay('ahoy');
    wait(3);
    expect(listSaid()).toEqual([clue]);
    expect(countDoneSteps(quest)).toBe(0);

    updateQuests();
    expect(countDoneSteps(quest)).toBe(1);
    useFurniture(perch, player);
    expect(listSaid().map(removeSquawk)).toEqual([removeSquawk(clue!), 'Ahoy!']);
    restorePlay(undefined);
    updateQuests();
  });

  it('closes its beak in a room that was saved while it talked', () => {
    goToRoom(createOwnRoom(ROOM_SHAPES.small));
    const parrot = addFurniture('parrotPerch', 1, 1, 0, 1);
    expect(isValidState(CATALOGUE.parrotPerch, 1)).toBe(true);
    wait(0.2);

    expect(parrot.state).toBe(0);
  });
});
