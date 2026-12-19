import { CATALOGUE } from '../furniture/catalogue';
import { getCoveredTiles } from '../furniture/geometry';
import { showEffect } from '../play/effects';
import { saveGame } from '../save';
import { playSlide, unlockAudio } from '../sound';
import type { Furniture } from '../types';
import { hasBroom, pickUpBroom } from '../unlocks';
import { player, walkTo } from '../world/characters';
import { land, takeOff } from '../world/flying';
import { room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { putWandAway } from './wand';

// The broom of the player. They take one from the shed once, and can fly with it in every place outside after that.

const broomButton = getElement('broomButton');
const wandButton = getElement('wandButton');

function startFlying(): void {
  // Both hands are on the broom.
  putWandAway();
  takeOff(player);
  playSlide(260, 780, 0.4);
}

function stopFlying(): void {
  land(player);
  playSlide(620, 260, 0.35);
}

function toggleFlying(): void {
  unlockAudio();

  if (player.isFlying) {
    stopFlying();
  } else {
    startFlying();
  }
}

/** Walks to a shed and takes off with one of its brooms, or brings it back. Returns false if this is something else. */
export function takeBroomAt(shed: Furniture): boolean {
  const definition = CATALOGUE[shed.type];

  if (!definition.hasBrooms || !definition.useTile) {
    return false;
  }

  const [tile] = getCoveredTiles(definition, shed.x, shed.y, shed.rotation, [definition.useTile]);

  return walkTo(player, tile.x, tile.y, {
    onArrive() {
      if (player.isFlying) {
        stopFlying();

        return;
      }

      pickUpBroom();
      showEffect(player, 'star');
      startFlying();
      saveGame();
    },
  });
}

/** Shows the broom where it can be used. The wand waits until the player is back on the ground. Called every frame. */
export function updateBroom(): void {
  broomButton.hidden = !hasBroom() || !room.shape.isOutdoors;
  wandButton.hidden = player.isFlying;
  setPressed(broomButton, player.isFlying);
}

export function setUpBroom(): void {
  broomButton.prepend(createIcon('broom'));
  broomButton.onclick = toggleFlying;
}
