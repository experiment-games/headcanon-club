import { describe, expect, it } from 'vitest';
import { BODY_SHAPES, type BodyShape } from '../avatar/bodyShapes';
import { HAIR_STYLES, LOOK_COLOURS } from '../avatar/looks';
import { CLOTHING_COLOURS, CLOTHING_SLOTS, restoreClothes, WARDROBE, wear } from '../clothing/wardrobe';
import { FLOORS, WALLS } from '../drawing/palette';
import { CATALOGUE, isScenery } from '../furniture/catalogue';
import { isValidState } from '../furniture/states';
import { LANGUAGES } from '../languages/language';
import { texts } from '../languages/texts';
import { ACTIVITIES } from '../play/activityList';
import { LEVEL_NAMES } from '../play/level';
import { LIMIT_OPTIONS } from '../playTime';
import { QUESTS } from '../quests/questList';
import { BASS_LINES, BEATS, CHORD_RHYTHMS, TUNES } from '../songParts';
import { THEMES } from '../themes';
import type { Clothes } from '../types';
import { createWalletSave, restoreWallet } from '../unlocks';
import { PLACE_IDS } from '../world/places';
import { ROOM_SHAPES } from '../world/roomShapes';
import savedIds from './savedIds.json';

// The JSON file has what can be in the saves of players. Only add to it, and only at the end of a list of which the order
// counts. If something is missing from the game or has another place, players lose it or get something else instead. So change
// the game back then, and not the file.

const listIds = (things: readonly { id: string }[]) => things.map(({ id }) => id);

const listColours = (colours: readonly { colour: string }[]) => colours.map(({ colour }) => colour);

/** The names of styles by their keys in the files of the languages, because what players see can change. */
function listKeys(styles: { name: string }[], names: Record<string, string>): (string | undefined)[] {
  return styles.map(({ name }) => Object.keys(names).find((key) => names[key] === name));
}

function listSizes({ shoulders, waist, hips, thighs }: BodyShape): number[] {
  return [shoulders, waist, hips, thighs].flatMap(({ width, depth }) => [width, depth]);
}

function getDifference(first: BodyShape, second: BodyShape): number {
  const sizes = listSizes(second);

  return Math.hypot(...listSizes(first).map((size, i) => size - sizes[i]));
}

describe('what is saved by its id', () => {
  it.each<[string, readonly unknown[], readonly unknown[]]>([
    ['shapes of rooms', savedIds.roomShapes, Object.keys(ROOM_SHAPES)],
    ['places', savedIds.places, PLACE_IDS],
    ['themes', savedIds.themes, listIds(THEMES)],
    ['activities', savedIds.activities, listIds(ACTIVITIES)],
    ['levels', savedIds.levels, LEVEL_NAMES],
    ['languages', savedIds.languages, LANGUAGES],
    ['limits of the playing time', savedIds.timeLimits, LIMIT_OPTIONS],
    ['colours of skin', savedIds.colours.skin, listColours(LOOK_COLOURS.skin)],
    ['colours of hair', savedIds.colours.hair, listColours(LOOK_COLOURS.hair)],
    ['colours of clothing', savedIds.colours.clothing, listColours(CLOTHING_COLOURS)],
  ])('still has all %s', (_kind, saved, current) => {
    expect(saved.filter((id) => !current.includes(id))).toEqual([]);
  });

  it('still has all furniture, in every state', () => {
    const lost = Object.entries(savedIds.furniture).filter(([id, stateCount]) => {
      const definition = CATALOGUE[id];

      return !definition || isScenery(definition) || !isValidState(definition, stateCount - 1);
    });

    expect(lost).toEqual([]);
  });

  it.each(CLOTHING_SLOTS)('still lets players wear everything in the slot "%s"', (slot) => {
    for (const worn of savedIds.clothing[slot]) {
      const saved: Clothes = { ...wear({}), [slot]: worn };

      expect(restoreClothes(saved, () => true)[slot]).toEqual(worn);
    }
  });

  it('keeps everything unlocked', () => {
    restoreWallet({ coins: 0, unlocked: savedIds.unlocked });
    const { unlocked } = createWalletSave();
    restoreWallet();

    // What became free doesn't have to be unlocked.
    const isFree = (id: string) => {
      const item = CATALOGUE[id] ?? WARDROBE[id];

      return item && item.unlockPrice === undefined && item.foundAt === undefined;
    };

    expect(savedIds.unlocked.filter((id) => !unlocked.includes(id) && !isFree(id))).toEqual([]);
  });
});

describe('what is saved as a number', () => {
  it.each<[string, readonly unknown[], readonly unknown[]]>([
    ['hair styles', savedIds.hairStyles, HAIR_STYLES],
    ['floors', savedIds.floors, listKeys(FLOORS, texts.floors)],
    ['walls', savedIds.walls, listKeys(WALLS, texts.walls)],
  ])('has the %s in the same order', (_kind, saved, current) => {
    expect(current.slice(0, saved.length)).toEqual(saved);
  });

  it('has the body shapes in the same order', () => {
    // They have no names, and may change a little. Each still has to look the most like what it was.
    const places = savedIds.bodyShapes.map((saved) => {
      const differences = BODY_SHAPES.map((shape) => getDifference(saved, shape));

      return differences.indexOf(Math.min(...differences));
    });

    expect(places).toEqual(savedIds.bodyShapes.map((_shape, i) => i));
  });

  it.each([
    ['drums', savedIds.song.drums, BEATS],
    ['bass', savedIds.song.bass, BASS_LINES],
    ['chords', savedIds.song.chords, CHORD_RHYTHMS],
    ['tune', savedIds.song.tune, TUNES],
  ])('has the same %s in the songs of players', (_part, saved, current) => {
    expect(current.slice(0, saved.length)).toEqual(saved.map((version) => JSON.parse(version)));
  });
});

describe('the steps of quests', () => {
  it.each(Object.entries(savedIds.quests))('are the same in "%s"', (questId, savedSteps) => {
    const quest = QUESTS.find(({ id }) => id === questId);
    const stepTexts: Record<string, { task: string }> = texts.quests[questId as keyof typeof texts.quests].steps;
    const steps = quest?.steps.map(({ task }) => Object.keys(stepTexts).find((key) => stepTexts[key].task === task));

    expect(steps).toEqual(savedSteps);
  });
});
