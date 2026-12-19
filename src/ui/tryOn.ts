import { putOn } from '../avatar/lookParts';
import { type Garment, WARDROBE } from '../clothing/wardrobe';
import { CATALOGUE } from '../furniture/catalogue';
import { walkUpTo } from '../play/carrying';
import { showEffect } from '../play/effects';
import { saveGame } from '../save';
import { playSlide } from '../sound';
import type { Furniture } from '../types';
import { pickUp } from '../unlocks';
import { player } from '../world/characters';
import { setMode } from './sidePanel';
import { choosePart } from './youPanel';

/** Puts something on that the player has, and lets them pick its colours. */
export function wearNow(garment: Garment): void {
  Object.assign(player.look, putOn(player.look, garment));
  showEffect(player, 'star');
  playSlide(440, 990, 0.3);
  choosePart(garment.slot);
  setMode('you');
  saveGame();
}

/**
 * Walks to a stand with clothing, puts it on, and lets the player pick its colours. From then on, they can wear it
 * anywhere. Returns false if this piece is something else.
 */
export function tryOnAt(stand: Furniture): boolean {
  const { givesGarment } = CATALOGUE[stand.type];

  if (!givesGarment) {
    return false;
  }

  const garment = WARDROBE[givesGarment];

  walkUpTo(stand, () => {
    pickUp(garment);
    wearNow(garment);
  });

  return true;
}
