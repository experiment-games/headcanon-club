import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { BOT_LINES, pickBotLine } from './chat/botLines';
import { TOPICS } from './chat/phrases';
import { listPhrases, suggestPhrases } from './chat/suggest';
import { createRandomClothes, listGarments, WARDROBE } from './clothing/wardrobe';
import { CATALOGUE } from './furniture/catalogue';
import { ACTIVITIES, listActivities } from './play/activityList';
import { canPlayHere } from './play/runActivity';
import { listQuests, QUESTS } from './quests/questList';
import { createSaveData, restoreGame } from './save';
import {
  isActivityInClub,
  isItemInClub,
  isPlaceInClub,
  leaveOutThemes,
  restoreChoices,
  saveChoices,
} from './themeChoices';
import { FIXED_PLACES, type Theme, THEMES } from './themes';
import { THING_IDS } from './things';
import { createMapHere } from './treasure/treasureMap';
import { hasThing, isUnlocked, listUnlockables, pickUpThing } from './unlocks';
import { furnishPublicRooms, listOpenRooms, PUBLIC_ROOMS } from './world/publicRooms';
import { goToRoom } from './world/rooms';
import { castle, clubhouse, grounds, room } from './world/state';

const ALL_IDS = THEMES.map(({ id }) => id);
const PARTS = THEMES.map((theme): [string, Theme] => [theme.id, theme]);

function leaveOut(...ids: string[]): void {
  leaveOutThemes(ids);
  furnishPublicRooms();
}

beforeEach(() => restoreGame(null));

afterEach(() => {
  leaveOut();
  vi.unstubAllGlobals();
});

describe('the list of themes', () => {
  it('has every place in the club exactly once', () => {
    const places = [...FIXED_PLACES, ...THEMES.flatMap((theme) => theme.places)];

    expect(places.toSorted()).toEqual(PUBLIC_ROOMS.map(({ id }) => id).toSorted());
  });

  it('only has what exists', () => {
    const known = {
      activities: ACTIVITIES.map(({ id }) => id),
      topics: Object.keys(TOPICS),
      things: THING_IDS as string[],
      items: [...Object.keys(CATALOGUE), ...Object.keys(WARDROBE)],
    };

    for (const theme of THEMES) {
      for (const [kind, ids] of Object.entries(known)) {
        expect(theme[kind as keyof typeof known].filter((id) => !ids.includes(id))).toEqual([]);
      }
    }
  });

  it('has every activity together with the place where it is', () => {
    for (const { id, home } of ACTIVITIES) {
      const theme = THEMES.find(({ places }) => (places as string[]).includes(home.shape.id));

      expect(theme?.activities.includes(id) ?? true, id).toBe(true);
    }
  });

  it('has everything that gives a thing together with it', () => {
    leaveOut(...ALL_IDS);
    const givers = listOpenRooms().flatMap(({ room: { furniture } }) =>
      furniture.filter(({ type }) => CATALOGUE[type].givesThing),
    );

    expect(givers).toEqual([]);
    expect(THEMES.flatMap(({ things }) => things).toSorted()).toEqual(THING_IDS.toSorted());
  });

  it.each([
    ['machines', 'inventors'],
    ['sport', 'sport'],
  ])('has all furniture in the category %s', (category, id) => {
    const { items } = THEMES.find((theme) => theme.id === id)!;
    const ids = Object.values(CATALOGUE).filter((item) => item.category === category);

    expect(ids.map((item) => item.id).filter((itemId) => !items.includes(itemId))).toEqual([]);
  });
});

describe.each(PARTS)('the club without the theme %s', (id, theme) => {
  beforeEach(() => leaveOut(id));

  it('has no way into its places', () => {
    const closed = PUBLIC_ROOMS.filter((publicRoom) => theme.places.includes(publicRoom.id));
    const buildings = closed.map(({ building }) => building);
    const standing = listOpenRooms().flatMap(({ room: { furniture } }) => furniture.map(({ type }) => type));

    expect(listOpenRooms().filter((publicRoom) => closed.includes(publicRoom))).toEqual([]);
    expect(standing.filter((type) => buildings.includes(type) || theme.items.includes(type))).toEqual([]);
  });

  it('has nobody who talks about its places or what there is to do', () => {
    const closedNames = [
      ...PUBLIC_ROOMS.filter((publicRoom) => theme.places.includes(publicRoom.id)),
      ...ACTIVITIES.filter((activity) => theme.activities.includes(activity.id)),
    ].map(({ name }) => name.replace('The ', '').toLowerCase());
    const kinds = listOpenRooms().map(({ smallTalk }) => smallTalk);
    const lines = kinds.flatMap((kind) => Array.from({ length: 60 }, () => pickBotLine(kind)));
    const texts = [...listPhrases().map(({ text }) => text), ...lines].map((text) => text.toLowerCase());

    expect(texts.filter((text) => closedNames.some((name) => text.includes(name)))).toEqual([]);
    expect(listPhrases().filter(({ topic }) => theme.topics.includes(topic))).toEqual([]);
  });

  it('has no quest that needs it', () => {
    for (const { home, steps } of listQuests()) {
      const rooms = [home, ...steps.map((step) => step.room)];
      const activities = steps.flatMap(({ activity }) => activity ?? []);

      expect(rooms.every(({ shape }) => isPlaceInClub(shape.id))).toBe(true);
      expect(activities.every((activity) => isActivityInClub(activity.id))).toBe(true);
    }
  });

  it('has nobody who wears something of it', () => {
    const guests = listOpenRooms().flatMap(({ room: { characters } }) => characters);
    const clothes = [
      ...guests.filter(({ isPlayer }) => !isPlayer).flatMap(({ look }) => look?.clothes ?? []),
      ...Array.from({ length: 40 }, () => createRandomClothes()),
    ];
    const garments = clothes.flatMap((worn) => Object.values(worn).map((garment) => WARDROBE[garment.id]));

    expect(garments.length).toBeGreaterThan(0);
    expect(garments.filter((garment) => !isItemInClub(garment))).toEqual([]);
  });
});

describe('the club without any theme', () => {
  beforeEach(() => leaveOut(...ALL_IDS));

  it('still has places, something to do and something to say', () => {
    expect(listOpenRooms().map(({ id }) => id)).toEqual(FIXED_PLACES);
    expect(listActivities().map(({ id }) => id)).toEqual(['cafe', 'bookshop', 'garden', 'animalShelter']);
    expect(listPhrases().length).toBeGreaterThan(100);

    for (const kind of ['grounds', 'general', 'greenhouse', 'shelter'] as const) {
      expect(new Set(Array.from({ length: 200 }, () => pickBotLine(kind))).size).toBeGreaterThan(4);
    }
  });

  it('still has something to wear in every slot that nobody can go without', () => {
    for (const slot of ['top', 'bottoms', 'shoes'] as const) {
      expect(listGarments(slot).filter(isUnlocked).length).toBeGreaterThan(2);
    }
  });

  it('only sells what is there', () => {
    expect(listUnlockables().length).toBeGreaterThan(0);
    expect(listUnlockables().filter((item) => !isItemInClub(item))).toEqual([]);
  });
});

describe('leaving out a theme', () => {
  it('also leaves out what is a part of it', () => {
    leaveOut('magic');

    expect(isPlaceInClub('dragonNursery')).toBe(false);
  });

  it('hides its phrases from a search', () => {
    expect(suggestPhrases('castle')).not.toEqual([]);
    leaveOut('magic');

    expect(suggestPhrases('castle')).toEqual([]);
  });

  it('never makes a treasure map of its places', () => {
    leaveOut('magic');

    expect(listOpenRooms().some((publicRoom) => publicRoom.room === castle)).toBe(false);
    expect(createMapHere('easy', null)).not.toBeNull();
  });

  it('stops a game on a piece that is still in a room', () => {
    const arcade = ACTIVITIES.find(({ id }) => id === 'spaceVisitors')!;
    goToRoom(clubhouse);
    expect(canPlayHere(arcade)).toBe(true);

    leaveOut('arcade');
    expect(canPlayHere(arcade)).toBe(false);
  });

  it('keeps what the player has for when it comes back', () => {
    pickUpThing('wand');
    leaveOut('magic');
    expect(hasThing('wand')).toBe(false);

    const saved = createSaveData();
    restoreGame(saved);
    leaveOut();
    expect(hasThing('wand')).toBe(true);
  });

  it('brings a player who was there back to the grounds', () => {
    goToRoom(castle);
    const saved = createSaveData();
    leaveOutThemes(['magic']);
    restoreGame(saved);

    expect(room).toBe(grounds);
  });

  it('leaves everything as it is for who changes nothing', () => {
    expect(listOpenRooms()).toEqual(PUBLIC_ROOMS);
    expect(listActivities()).toEqual(ACTIVITIES);
    expect(listQuests()).toEqual(QUESTS);
    expect(Object.values(BOT_LINES).every((lines) => lines.length > 0)).toBe(true);
  });
});

describe('the choices of a parent', () => {
  beforeEach(() => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key) ?? null,
      setItem: (key: string, value: string) => items.set(key, value),
    });
  });

  it('are asked for once', () => {
    expect(restoreChoices()).toBe(false);
    saveChoices([], null);

    expect(restoreChoices()).toBe(true);
  });

  it('are still there the next time', () => {
    saveChoices(['sport', 'unknown'], '1234');
    leaveOutThemes([]);
    restoreChoices();

    expect(isPlaceInClub('gym')).toBe(false);
    expect(isPlaceInClub('castle')).toBe(true);
  });
});
