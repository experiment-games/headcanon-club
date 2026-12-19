import { CATALOGUE } from '../furniture/catalogue';
import type { FurnitureDefinition } from '../furniture/definition';
import type { Furniture } from '../types';
import { clock } from '../world/state';
import { pickRandom } from '../random';
import { createLookPieces, listLooks, suits } from './change';
import { SPELL_IDS, type SpellId } from './spells';

// What spells do to furniture. They only change how a piece looks, and wear off: nobody can change a public room, and
// nobody should come home to a room that someone else has enchanted. That is also why they aren't saved.

/** How long a spell lasts. */
export const SPELL_SECONDS = 20;

/** How long a piece takes to get into a spell, and back out of it. */
const CHANGE_SECONDS = 0.8;

/** How high a piece floats, and how far it bobs up and down, in pixels. */
const FLOAT_HEIGHT = 14;
const BOB_HEIGHT = 2;
const BOB_SPEED = 2;

/** A piece that is awake hops twice, and then has a look around. */
const HOP_HEIGHT = 5;
const HOP_SECONDS = 0.4;
const HOPS_IN_A_ROW = 2;
const HOP_CYCLE_SECONDS = 2;

/** Which way a piece looks during each cycle, compared to how it was placed. It turns in the middle of a hop. */
const TURNS = [0, 1, 0, 3];

interface Enchantment {
  startedAt: number;
  endsAt: number;
  /** What a piece looks like after the spell Change. A server would have to send the id of it along with the spell. */
  look?: FurnitureDefinition;
}

const enchantments = new Map<Furniture, Map<SpellId, Enchantment>>();

function findEnchantment(furniture: Furniture, spell: SpellId): Enchantment | undefined {
  const enchantment = enchantments.get(furniture)?.get(spell);

  return enchantment && enchantment.endsAt > clock.now ? enchantment : undefined;
}

function getSecondsLeft({ endsAt }: Enchantment): number {
  return endsAt - clock.now;
}

function getAge({ startedAt }: Enchantment): number {
  return clock.now - startedAt;
}

/** How far a piece is into a spell, from 0 to 1. Starts slowly and ends slowly. */
function getStrength(furniture: Furniture, spell: SpellId): number {
  const enchantment = findEnchantment(furniture, spell);

  if (!enchantment) {
    return 0;
  }

  const amount = Math.min(1, getAge(enchantment) / CHANGE_SECONDS, getSecondsLeft(enchantment) / CHANGE_SECONDS);

  return amount * amount * (3 - 2 * amount);
}

/** Spells work on everything that stands on the floor, but not on someone, or on a building, a gate or a teleporter. */
export function canEnchant({ type }: Furniture): boolean {
  const { isFlat, isOnWall, entrance, isBuilding, isTeleporter, isAlive } = CATALOGUE[type];

  return !isFlat && !isOnWall && !entrance && !isBuilding && !isTeleporter && !isAlive;
}

/** Casts a spell on a piece, or ends it if the piece was already under it. Returns whether the spell is on now. */
export function castSpell(spell: SpellId, furniture: Furniture): boolean {
  const current = findEnchantment(furniture, spell);

  if (current && getSecondsLeft(current) > CHANGE_SECONDS) {
    // A piece that is still on its way up goes back from where it is.
    current.endsAt = clock.now + Math.min(CHANGE_SECONDS, getAge(current));

    return false;
  }

  const spells = enchantments.get(furniture) ?? new Map<SpellId, Enchantment>();
  const startedAt = clock.now - (current ? getSecondsLeft(current) : 0);
  const look = spell === 'change' ? (current?.look ?? pickRandom(listLooks(furniture))) : undefined;
  spells.set(spell, { startedAt, endsAt: clock.now + SPELL_SECONDS, look });
  enchantments.set(furniture, spells);

  return true;
}

/** Keeps a spell on a piece for as long as this is called every frame. Casting the same spell still ends it. */
export function keepSpell(spell: SpellId, furniture: Furniture): void {
  const current = findEnchantment(furniture, spell);

  if (current) {
    current.endsAt = clock.now + SPELL_SECONDS;
  } else {
    castSpell(spell, furniture);
  }
}

/** The spells that a piece is under, for how long already, and for how long still, in seconds. */
export function listActiveSpells(furniture: Furniture): { spell: SpellId; age: number; secondsLeft: number }[] {
  return SPELL_IDS.flatMap((spell) => {
    const enchantment = findEnchantment(furniture, spell);

    return enchantment ? [{ spell, age: getAge(enchantment), secondsLeft: getSecondsLeft(enchantment) }] : [];
  });
}

export function removeOldEnchantments(): void {
  for (const furniture of enchantments.keys()) {
    if (!listActiveSpells(furniture).length) {
      enchantments.delete(furniture);
    }
  }
}

/** Puts everything back on its feet right away. */
export function removeAllEnchantments(): void {
  enchantments.clear();
}

function getFloatHeight(furniture: Furniture): number {
  const enchantment = findEnchantment(furniture, 'float');
  const bob = enchantment ? Math.sin(getAge(enchantment) * BOB_SPEED) * BOB_HEIGHT : 0;

  return getStrength(furniture, 'float') * (FLOAT_HEIGHT + bob);
}

function getHopHeight(furniture: Furniture): number {
  const enchantment = findEnchantment(furniture, 'wake');

  if (!enchantment) {
    return 0;
  }

  const hops = (getAge(enchantment) % HOP_CYCLE_SECONDS) / HOP_SECONDS;

  return hops < HOPS_IN_A_ROW ? getStrength(furniture, 'wake') * HOP_HEIGHT * Math.abs(Math.sin(hops * Math.PI)) : 0;
}

/** How far a piece is above the floor, in whole pixels. */
export function getFurnitureLift(furniture: Furniture): number {
  return Math.round(Math.max(getFloatHeight(furniture), getHopHeight(furniture)));
}

/** How awake a piece is, from 0 (an ordinary thing) to 1. */
export function getWakefulness(furniture: Furniture): number {
  return getStrength(furniture, 'wake');
}

/**
 * Which way a piece is drawn. One that is awake turns around to look at things, unless someone sits on it, or it would
 * need other tiles for that.
 */
export function getShownRotation(furniture: Furniture): number {
  const { type, rotation, occupants } = furniture;
  const { width, depth } = CATALOGUE[type];
  const enchantment = findEnchantment(furniture, 'wake');
  const isFree = width === 1 && depth === 1 && !occupants.some(Boolean);

  if (!enchantment || !isFree || getSecondsLeft(enchantment) < CHANGE_SECONDS) {
    return rotation;
  }

  const cycle = Math.floor((getAge(enchantment) - HOP_SECONDS / 2) / HOP_CYCLE_SECONDS) + 1;

  return (rotation + TURNS[cycle % TURNS.length]) % 4;
}

/** How much a piece glows, from 0 to 1. */
export function getGlow(furniture: Furniture): number {
  return getStrength(furniture, 'glow');
}

/**
 * What to draw for a piece: itself, or what it was changed into. A large piece can look like several small ones. They
 * are turned the way the piece is now, and the game has to do everything else with the piece itself.
 */
export function listShownPieces(furniture: Furniture): Furniture[] {
  const look = findEnchantment(furniture, 'change')?.look;
  const isChanged = look !== undefined && getStrength(furniture, 'change') > 0.5 && suits(furniture, look);
  const rotation = getShownRotation(furniture);

  if (!isChanged && rotation === furniture.rotation) {
    return [furniture];
  }

  return (isChanged ? createLookPieces(furniture, look) : [furniture]).map((piece) => ({ ...piece, rotation }));
}
