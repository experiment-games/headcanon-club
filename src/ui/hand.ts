import { CATALOGUE } from '../furniture/catalogue';
import { getCharm } from '../magic/charms';
import { walkToStation } from '../play/carrying';
import { showEffect } from '../play/effects';
import { isPlaying } from '../play/playState';
import { saveGame } from '../save';
import { playSlide, unlockAudio } from '../sound';
import type { PropName } from '../avatar/props';
import { texts } from '../languages/texts';
import { isThingInClub } from '../themeChoices';
import { type ThingId, THINGS } from '../things';
import type { Furniture } from '../types';
import { pickUpThing } from '../unlocks';
import { player } from '../world/characters';
import { land, takeOff } from '../world/flying';
import { canDoTrick, doTrick } from '../world/skating';
import { room } from '../world/state';
import { createIcon, getElement, setText } from './elements';
import { uiState } from './uiState';
import { updateSpool } from './spool';
import { updateWand } from './wand';

// What the player holds, which is one thing at a time. Only that has controls on the screen, and only where it can be
// used. Everything else that they picked up waits in the You panel.

const handBar = getElement('handBar');
const flyButton = getElement('flyButton');
const flyLabel = getElement('flyLabel');
const digButton = getElement('digButton');
const mapsButton = getElement('mapsButton');
const trickButton = getElement('trickButton');
const putAwayButton = getElement('putAwayButton');
const youButton = getElement('youButton');

let heldThing: ThingId | null = null;
let showHeldThing = (): void => {};

export function getHeldThing(): ThingId | null {
  return heldThing;
}

function startFlying(): void {
  takeOff(player);
  playSlide(260, 780, 0.4);
}

function stopFlying(): void {
  land(player);
  playSlide(620, 260, 0.35);
}

/** Takes something in the hand instead of what is in it now, or nothing for null. A broom takes off right away. */
export function holdThing(thing: ThingId | null): void {
  if (thing === heldThing) {
    return;
  }

  if (player.isFlying) {
    stopFlying();
  }

  heldThing = thing;

  if (thing === 'broom' && room.shape.isOutdoors && !isPlaying()) {
    startFlying();
  }

  showHeldThing();
}

/** Puts away what the player holds, and shows where it went. Returns false if their hands are empty. */
export function putAway(): boolean {
  if (!heldThing) {
    return false;
  }

  holdThing(null);
  youButton.classList.remove('noticed');
  // Without reading the size in between, the browser doesn't start the animation again.
  void youButton.offsetWidth;
  youButton.classList.add('noticed');

  return true;
}

/**
 * Walks to a place where everyone can pick up a thing and takes one, or brings it back. Returns false if this piece is
 * something else.
 */
export function takeThingAt(source: Furniture): boolean {
  const { givesThing } = CATALOGUE[source.type];

  if (!givesThing || !isThingInClub(givesThing) || isPlaying()) {
    return false;
  }

  walkToStation(source, () => {
    if (heldThing === givesThing) {
      holdThing(null);

      return;
    }

    pickUpThing(givesThing);
    showEffect(player, 'star');
    holdThing(givesThing);
    saveGame();
  });

  return true;
}

/** What is in the hand of the player now because of this. The wand takes care of itself. */
let shownProp: PropName | null = null;

/** Jumps and turns around in the air, for who has skates on. */
export function doPlayerTrick(): void {
  if (canDoTrick(player)) {
    unlockAudio();
    doTrick(player);
    playSlide(380, 900, 0.22);
  }
}

/** Shows the thing in the hand of the player. A broom that flies is under them instead, like skates always are. */
function updateProp(isFree: boolean): void {
  const isShown = isFree && heldThing !== null && heldThing !== 'wand' && !player.isFlying;
  const prop = isShown ? THINGS[heldThing!].prop : null;

  if (shownProp !== prop && player.heldProp === shownProp) {
    player.heldProp = null;
  }

  shownProp = prop;
  player.heldProp = prop ?? player.heldProp;
}

/** Shows the controls of what the player holds, and lets a game or build mode go first. Called every frame. */
export function updateHand(): void {
  const isFree = !isPlaying() && uiState.mode !== 'build';
  const hasWand = isFree && heldThing === 'wand';
  const hasSpool = isFree && heldThing === 'spool';
  const isOutside = isFree && room.shape.isOutdoors === true;
  const canFly = isOutside && heldThing === 'broom';
  const canDig = isOutside && heldThing === 'shovel';
  player.isSkating = isOutside && heldThing === 'skates';
  updateWand(hasWand);
  updateSpool(hasSpool);
  updateProp(isFree);

  flyButton.hidden = !canFly;
  setText(flyLabel, player.isFlying ? texts.menus.land : texts.menus.fly);
  digButton.hidden = !canDig;
  mapsButton.hidden = !canDig;
  trickButton.hidden = !player.isSkating;
  putAwayButton.hidden = !hasWand && !hasSpool && !canFly && !canDig && !player.isSkating;

  // Whoever is under a spell can always end it.
  handBar.hidden = putAwayButton.hidden && !(isFree && getCharm(player));
}

interface HandActions {
  /** Shows in a menu what the player holds, every time that changes. */
  show: () => void;
  dig: () => void;
  openMaps: () => void;
}

export function setUpHand({ show, dig, openMaps }: HandActions): void {
  showHeldThing = show;
  digButton.prepend(createIcon('shovel'));
  digButton.onclick = dig;
  mapsButton.prepend(createIcon('treasureMap'));
  mapsButton.onclick = openMaps;
  flyButton.prepend(createIcon('broom'));
  trickButton.prepend(createIcon('skates'));
  trickButton.onclick = doPlayerTrick;
  putAwayButton.append(createIcon('cross'));
  putAwayButton.onclick = putAway;

  flyButton.onclick = () => {
    unlockAudio();
    (player.isFlying ? stopFlying : startFlying)();
  };
}
