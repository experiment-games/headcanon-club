import { type Theme, THEMES } from './themes';
import type { ThingId } from './things';

// Which themes are in the club. Parents choose that, and everything starts in it. What they leave out is gone, but what the
// player already unlocked or built stays saved, for when it comes back. The game has to start again after a change, because
// many menus are only made once.

const STORAGE_KEY = 'headcanon-club.choices.v1';

/** The stored format. It is apart from the game, so that one can be lost without the other. */
interface ChoicesSave {
  version: 1;
  /** Ids of themes. */
  closed: string[];
  /** Four digits, or null. It only keeps children out, because anyone can read or empty what a browser saves. */
  code: string | null;
}

/** Anything in the catalogue or the wardrobe. */
interface Item {
  id: string;
  foundAt?: string;
  collectedWith?: string;
}

const TREASURE_ACTIVITY = 'treasureMaps';

let closedIds = new Set<string>();
let code: string | null = null;

/** Everything that is gone, from all themes that are. */
let gone = collect([]);

function collect(themes: Theme[]) {
  const words = themes.flatMap((theme) => theme.words);

  return {
    places: new Set<string>(themes.flatMap((theme) => theme.places)),
    activities: new Set(themes.flatMap((theme) => theme.activities)),
    topics: new Set(themes.flatMap((theme) => theme.topics)),
    things: new Set<string>(themes.flatMap((theme) => theme.things)),
    items: new Set(themes.flatMap((theme) => theme.items)),
    words: words.length ? new RegExp(`\\b(${words.join('|')})`, 'i') : null,
  };
}

/** Whether a theme was left out itself, instead of the one that it is a part of. */
export function isLeftOut({ id }: Theme): boolean {
  return closedIds.has(id);
}

function isGone(theme: Theme): boolean {
  const whole = THEMES.find(({ id }) => id === theme.partOf);

  return isLeftOut(theme) || (whole !== undefined && isGone(whole));
}

/** Leaves out these themes, and has all others in the club. */
export function leaveOutThemes(ids: string[]): void {
  closedIds = new Set(ids.filter((id) => THEMES.some((theme) => theme.id === id)));
  gone = collect(THEMES.filter(isGone));
}

export function isPlaceInClub(id: string): boolean {
  return !gone.places.has(id);
}

export function isActivityInClub(id: string): boolean {
  return !gone.activities.has(id);
}

export function isThingInClub(id: ThingId): boolean {
  return !gone.things.has(id);
}

/** Whether a piece of furniture or clothing is there, also if players can't have it. */
export function isItemInClub({ id, foundAt, collectedWith }: Item): boolean {
  const activity = foundAt === 'treasure' ? TREASURE_ACTIVITY : collectedWith;

  return !gone.items.has(id) && (activity === undefined || isActivityInClub(activity));
}

/** Whether someone can say this, without talking about something that isn't there. Needs the English text. */
export function isSaidInClub(text: string, topic?: string): boolean {
  return !gone.words?.test(text) && (topic === undefined || !gone.topics.has(topic));
}

export function isCode(text: string): boolean {
  return /^\d{4}$/.test(text);
}

export function getCode(): string | null {
  return code;
}

/** Keeps the choices of a parent. They count from the next time that the game starts. */
export function saveChoices(closed: string[], newCode: string | null): void {
  const choices: ChoicesSave = { version: 1, closed, code: newCode };
  leaveOutThemes(closed);
  code = newCode;

  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(choices));
  } catch {
    // Storage can be full or blocked. The choices then only count until the page closes.
  }
}

function readSave(): ChoicesSave | null {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null') as ChoicesSave | null;
  } catch {
    return null;
  }
}

/** Reads the choices. Returns whether there were any, which is also the case for a parent who changed nothing. */
export function restoreChoices(): boolean {
  const saved = readSave();

  if (saved?.version !== 1 || !Array.isArray(saved.closed)) {
    return false;
  }

  leaveOutThemes(saved.closed);
  code = saved.code !== null && isCode(String(saved.code)) ? saved.code : null;

  return true;
}
