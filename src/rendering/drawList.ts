import type { Pose } from '../avatar/avatarParts';
import { AVATAR_SIZE, getAvatarSprite } from '../avatar/avatarSprites';
import { getVacuumSprite, VACUUM_FRAME_COUNT, VACUUM_SIZE } from '../avatar/vacuumSprites';
import { CATALOGUE, type FurnitureDefinition } from '../furniture/catalogue';
import { type FurnitureSprite, getFurnitureSprite, LAYERS } from '../furniture/furnitureSprites';
import { getFootprint } from '../furniture/geometry';
import type { Character, Context2D, Furniture, Look, Sprite } from '../types';
import { uiState } from '../ui/uiState';
import { getPosition } from '../world/characters';
import { characters, clock, room } from '../world/state';
import { getCharacterPosition, toScreen } from './view';

/** A sprite, or a vertical slice of one, with its place in the drawing order. */
export interface DrawItem {
  /** Higher is closer to the camera: x + y in tiles. */
  depth: number;
  sprite: Sprite;
  x: number;
  y: number;
  sliceStart: number;
  sliceEnd: number;
  furniture?: Furniture;
  character?: Character;
  /** Preview of furniture that is being placed. */
  isPreview?: boolean;
}

// These keep things on the same tile in order: furniture, vacuum, avatar, front of the furniture.
const VACUUM_DEPTH_OFFSET = 0.005;
const AVATAR_DEPTH_OFFSET = 0.01;
const LAYER_DEPTH_OFFSET = 0.02;

let lastDrawList: DrawItem[] = [];

function getDisplayState(furniture: Furniture, definition: FurnitureDefinition): number {
  if (definition.action === 'toggleMusic') {
    return room.musicOn ? 1 : 0;
  }

  return definition.hasState ? furniture.state : 0;
}

function getFrame(definition: FurnitureDefinition): number {
  const { frameCount, framesPerSecond = 0, action } = definition;
  const isStill = !frameCount || (action === 'toggleMusic' && !room.musicOn);

  return isStill ? 0 : Math.floor(clock.now * framesPerSecond) % frameCount;
}

/** Cuts sprites that are two tiles long in half, so that each tile can be sorted by its own depth. */
function sliceSprite(sprite: FurnitureSprite, depth: number): Pick<DrawItem, 'depth' | 'sliceStart' | 'sliceEnd'>[] {
  const { originX, width, footprintWidth, footprintDepth } = sprite;

  if (footprintWidth !== 2 && footprintDepth !== 2) {
    return [{ depth, sliceStart: 0, sliceEnd: width }];
  }

  const isLeftInFront = footprintDepth === 2;

  return [
    { depth: depth + (isLeftInFront ? 1 : 0), sliceStart: 0, sliceEnd: originX },
    { depth: depth + (isLeftInFront ? 0 : 1), sliceStart: originX, sliceEnd: width },
  ];
}

function createFurnitureItems(furniture: Furniture): DrawItem[] {
  const definition = CATALOGUE[furniture.type];

  if (definition.isFlat) {
    return [];
  }

  const { x, y, rotation } = furniture;
  const [screenX, screenY] = toScreen(x, y);
  const state = getDisplayState(furniture, definition);
  const frame = getFrame(definition);

  return LAYERS.flatMap((layer) => {
    const sprite = getFurnitureSprite(definition, rotation, state, frame, layer);

    if (!sprite) {
      return [];
    }

    return sliceSprite(sprite, x + y + layer * LAYER_DEPTH_OFFSET).map((slice) => ({
      ...slice,
      sprite,
      x: screenX - sprite.originX,
      y: screenY - sprite.originY,
      furniture,
    }));
  });
}

function getPose(character: Character): { pose: Pose; frame: number } {
  const { animationTime } = character;

  if (character.seat) {
    return { pose: 'sit', frame: 0 };
  }

  if (character.nextTile) {
    return { pose: 'walk', frame: Math.floor(animationTime * 8) % 4 };
  }

  if (character.gesture === 'dance') {
    return { pose: 'dance', frame: Math.floor(room.musicOn ? clock.beat * 2 : animationTime * 4) % 4 };
  }

  if (character.gesture === 'wave') {
    return { pose: 'wave', frame: Math.floor(animationTime * 6) % 2 };
  }

  // Blink now and then
  return { pose: 'stand', frame: animationTime % 3.7 < 0.13 ? 1 : 0 };
}

function createVacuumItem(vacuum: Character): DrawItem {
  const [tileX, tileY] = getPosition(vacuum);
  const [screenX, screenY] = getCharacterPosition(vacuum);
  const sprite = getVacuumSprite(vacuum.facing, Math.floor(clock.now * 2) % VACUUM_FRAME_COUNT);

  return {
    depth: tileX + tileY + VACUUM_DEPTH_OFFSET,
    sprite,
    x: Math.round(screenX) - VACUUM_SIZE.feetX,
    y: Math.round(screenY) - VACUUM_SIZE.feetY,
    sliceStart: 0,
    sliceEnd: sprite.width,
    character: vacuum,
  };
}

export function getSeatHeight(character: Character): number {
  return character.seat ? (CATALOGUE[character.seat.furniture.type].seatHeight ?? 0) : 0;
}

function createAvatarItem(character: Character, look: Look): DrawItem {
  const [tileX, tileY] = getPosition(character);
  const [screenX, screenY] = getCharacterPosition(character);
  const { pose, frame } = getPose(character);
  const sprite = getAvatarSprite(look, character.facing, pose, frame);

  return {
    depth: tileX + tileY + AVATAR_DEPTH_OFFSET,
    sprite,
    x: Math.round(screenX) - AVATAR_SIZE.feetX,
    y: Math.round(screenY - getSeatHeight(character) - AVATAR_SIZE.feetY),
    sliceStart: 0,
    sliceEnd: sprite.width,
    character,
  };
}

/** The furniture that is being placed, under the mouse. */
function createPreviewItems(): DrawItem[] {
  const { placement, hoveredTile } = uiState;

  if (!placement || !hoveredTile) {
    return [];
  }

  const definition = CATALOGUE[placement.type];

  if (definition.isFlat) {
    return [];
  }

  const { width, depth } = getFootprint(definition, placement.rotation);
  const [screenX, screenY] = toScreen(hoveredTile.x, hoveredTile.y);
  const state = definition.action === 'toggleMusic' ? 0 : 1;

  return LAYERS.flatMap((layer) => {
    const sprite = getFurnitureSprite(definition, placement.rotation, state, 0, layer);

    if (!sprite) {
      return [];
    }

    return {
      depth: hoveredTile.x + hoveredTile.y + width + depth - 1.5 + layer * LAYER_DEPTH_OFFSET,
      sprite,
      x: screenX - sprite.originX,
      y: screenY - sprite.originY,
      sliceStart: 0,
      sliceEnd: sprite.width,
      isPreview: true,
    };
  });
}

/** Draws everything that stands in the room, from back to front. */
export function drawStandingItems(context: Context2D): void {
  const characterItems = characters.map((character) =>
    character.look ? createAvatarItem(character, character.look) : createVacuumItem(character),
  );
  lastDrawList = [...room.furniture.flatMap(createFurnitureItems), ...characterItems, ...createPreviewItems()];
  lastDrawList.sort((first, second) => first.depth - second.depth);

  for (const { sprite, x, y, sliceStart, sliceEnd, isPreview } of lastDrawList) {
    const width = sliceEnd - sliceStart;
    context.globalAlpha = isPreview ? 0.65 : 1;
    context.drawImage(sprite.canvas, sliceStart, 0, width, sprite.height, x + sliceStart, y, width, sprite.height);
  }

  context.globalAlpha = 1;
}

/** Finds what is drawn on top at a screen position. */
export function findItemAt(screenX: number, screenY: number): DrawItem | null {
  const item = lastDrawList.findLast(({ sprite, x, y, sliceStart, sliceEnd, isPreview }) => {
    const spriteX = Math.floor(screenX) - x;
    const spriteY = Math.floor(screenY) - y;
    const isInside = spriteX >= sliceStart && spriteX < sliceEnd && spriteY >= 0 && spriteY < sprite.height;

    return !isPreview && isInside && sprite.mask[spriteY * sprite.width + spriteX] > 0;
  });

  return item ?? null;
}
