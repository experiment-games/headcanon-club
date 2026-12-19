import { CATALOGUE } from '../furniture/catalogue';
import { getCharm } from '../magic/charms';
import { walkToStation } from '../play/carrying';
import { showEffect } from '../play/effects';
import { isPlaying } from '../play/playState';
import { saveGame } from '../save';
import { playSlide, unlockAudio } from '../sound';
import { type ThingId, THINGS } from '../things';
import type { Furniture } from '../types';
import { pickUpThing } from '../unlocks';
import { player } from '../world/characters';
import { land, takeOff } from '../world/flying';
import { room } from '../world/state';
import { createIcon, getElement } from './elements';
import { uiState } from './uiState';
import { updateWand } from './wand';

// What the player holds, which is one thing at a time. Only that has controls on the screen, and only where it can be
// used. Everything else that they picked up waits in the You panel.

const handBar = getElement('handBar');
const flyButton = getElement('flyButton');
const flyLabel = getElement('flyLabel');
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

  if (!givesThing || isPlaying()) {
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

/** Shows the thing in the hand of the player. On a broom, it is under them instead. */
function updateProp(isFree: boolean): void {
  const broom = THINGS.broom.prop;

  if (isFree && heldThing === 'broom' && !player.isFlying) {
    player.heldProp = broom;
  } else if (player.heldProp === broom) {
    player.heldProp = null;
  }
}

/** Shows the controls of what the player holds, and lets a game or build mode go first. Called every frame. */
export function updateHand(): void {
  const isFree = !isPlaying() && uiState.mode !== 'build';
  const hasWand = isFree && heldThing === 'wand';
  const canFly = isFree && heldThing === 'broom' && room.shape.isOutdoors === true;
  updateWand(hasWand);
  updateProp(isFree);

  flyButton.hidden = !canFly;
  flyLabel.textContent = player.isFlying ? 'Land' : 'Fly';
  putAwayButton.hidden = !hasWand && !canFly;

  // Whoever is under a spell can always end it.
  handBar.hidden = putAwayButton.hidden && !(isFree && getCharm(player));
}

/** The function shows in a menu what the player holds, and runs every time that changes. */
export function setUpHand(show: () => void): void {
  showHeldThing = show;
  flyButton.prepend(createIcon('broom'));
  putAwayButton.append(createIcon('cross'));
  putAwayButton.onclick = putAway;

  flyButton.onclick = () => {
    unlockAudio();
    (player.isFlying ? stopFlying : startFlying)();
  };
}
