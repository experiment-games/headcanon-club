import { ANIMAL_SIZE, getAnimalSprite, getFrogSprite } from '../avatar/animalSprites';
import { AVATAR_SIZE, getAvatarSprites } from '../avatar/avatarSprites';
import { getPropSprite, PROP_SIZE } from '../avatar/propSprites';
import { getVacuumSprite, VACUUM_FRAME_COUNT, VACUUM_SIZE } from '../avatar/vacuumSprites';
import { CATALOGUE } from '../furniture/catalogue';
import { projectPoint } from '../drawing/pixels';
import type { FurnitureDefinition, Surroundings } from '../furniture/definition';
import { getFurnitureSprites } from '../furniture/furnitureSprites';
import { getFootprint } from '../furniture/geometry';
import { getVariant } from '../furniture/states';
import { getCharmColour, isFrog } from '../magic/charms';
import { getFurnitureLift, getGlow, getWakefulness, listShownPieces } from '../magic/enchantments';
import type { Figure, FlyingProp } from '../play/activity';
import { play } from '../play/playState';
import type { AnimalLook, Character, Context2D, Furniture, Look, RoomShape, Sprite, Vector } from '../types';
import { getPlacementSpot } from '../ui/placementSpot';
import { uiState } from '../ui/uiState';
import { getLift, getShownFacing } from '../world/animation';
import { getPosition, player } from '../world/characters';
import { getFloorHeight } from '../world/roomShapes';
import { clock, room } from '../world/state';
import { getNewState } from '../world/teleporters';
import { getColouredCanvas } from './colouredCanvas';
import { getEyesSprite, getFace } from './eyes';
import { prepareFlatFurniture } from './flatFurniture';
import { getAnimalStance, getHopHeight, getStance } from './stance';
import type { Step } from './steps';
import { getSurroundings } from './surroundings';
import { getCharacterPosition, toScreen, view } from './view';
import { prepareWallFurniture } from './wallFurniture';

/** A sprite with its place in the drawing order. */
export interface DrawItem {
  /** Higher is closer to the camera: x + y in tiles. */
  depth: number;
  sprite: Sprite;
  x: number;
  y: number;
  furniture?: Furniture;
  character?: Character;
  /** The id of a figure of the activity. */
  figure?: number;
  /** Whether a click goes through it, to what is behind it. */
  ignoresClicks?: boolean;
  /** Preview of furniture that is being placed. */
  isPreview?: boolean;
}

// These keep things on the same tile in order: legs behind a seat, furniture, vacuum or animal, avatar, front of the furniture.
const LEGS_BEHIND_SEAT_DEPTH_OFFSET = -0.01;
const LOW_CHARACTER_DEPTH_OFFSET = 0.005;
/** Brings who slides along a rail in front of the next piece of it. */
const RAIL_DEPTH_OFFSET = 1;

const AVATAR_DEPTH_OFFSET = 0.01;
const LAYER_DEPTH_OFFSET = 0.02;
const EYES_DEPTH_OFFSET = 0.001;

/** The colour of a piece that glows, how much of it there is, and in how many steps it gets there. */
const GLOW_COLOUR = '#ffe9a6';
const GLOW_SHARE = 0.3;
const GLOW_STEPS = 4;

/** How high above the feet of the player a piece that is awake looks, in pixels. */
const PLAYER_FACE_HEIGHT = 32;

/** How far to a side the player has to be before eyes turn there, in pixels. */
const LOOK_DISTANCE = 12;

/** For the front of something that people walk into. They pass it halfway the step from the next tile. */
const DOORWAY_DEPTH_OFFSET = 0.5;

let lastDrawList: DrawItem[] = [];

export function getFrame({ frameCount = 1, framesPerSecond = 0 }: FurnitureDefinition): number {
  return Math.floor(clock.now * framesPerSecond) % frameCount;
}

/** The sprites of a piece that stands on the floor. There are none for anything else. */
function createFurnitureItems(
  furniture: Furniture,
  origin: Vector,
  shape: RoomShape,
  surroundings: Surroundings,
  getFrameOf: (definition: FurnitureDefinition) => number,
): DrawItem[] {
  return listShownPieces(furniture).flatMap(({ type, x, y, rotation, state }) => {
    const definition = CATALOGUE[type];

    if (definition.isFlat || definition.isOnWall) {
      return [];
    }

    const height = getFloorHeight(shape, x, y) + getFurnitureLift(furniture);
    const [screenX, screenY] = projectPoint(origin, x, y, height);
    const variant = getVariant(definition, state, surroundings);
    const layerDepthOffset = definition.isTeleporter ? DOORWAY_DEPTH_OFFSET : LAYER_DEPTH_OFFSET;

    return getFurnitureSprites(definition, rotation, variant, getFrameOf(definition), surroundings.hasSnow).map(
      (sprite) => ({
        depth: x + y + sprite.tileDepth + sprite.layer * layerDepthOffset,
        sprite: lightUp(sprite, getGlow(furniture)),
        x: screenX - sprite.originX,
        y: screenY - sprite.originY,
        furniture,
      }),
    );
  });
}

/** Gives a sprite the warm colour of something that glows, in a few steps. */
function lightUp(sprite: Sprite, glow: number): Sprite {
  const share = (Math.round(glow * GLOW_STEPS) / GLOW_STEPS) * GLOW_SHARE;

  return share ? { ...sprite, canvas: getColouredCanvas(sprite.canvas, GLOW_COLOUR, share) } : sprite;
}

/** Which way to look for something at a distance, as -1, 0 or 1. */
function getLook(distance: number): number {
  return Math.abs(distance) < LOOK_DISTANCE ? 0 : Math.sign(distance);
}

/** The eyes of a piece that is awake, which follow the player. If it looks like several things, all of them have eyes. */
function createEyesItems(furniture: Furniture, surroundings: Surroundings): DrawItem[] {
  const wakefulness = getWakefulness(furniture);

  return wakefulness
    ? listShownPieces(furniture).flatMap((piece) => createEyesItem(furniture, piece, wakefulness, surroundings))
    : [];
}

function createEyesItem(
  furniture: Furniture,
  { type, x, y, rotation, state }: Furniture,
  wakefulness: number,
  surroundings: Surroundings,
): DrawItem | never[] {
  const definition = CATALOGUE[type];

  if (definition.isFlat || definition.isOnWall) {
    return [];
  }

  const { hasSnow } = surroundings;
  const variant = getVariant(definition, state, surroundings);
  const sprites = getFurnitureSprites(definition, rotation, variant, getFrame(definition), hasSnow);
  const face = getFace([type, rotation, variant, hasSnow].join('|'), sprites);
  const [screenX, screenY] = toScreen(x, y, getFurnitureLift(furniture));
  const left = screenX + face.left;
  const top = screenY + face.top;
  const [playerX, playerY] = getCharacterPosition(player);
  const look: Vector = [getLook(playerX - left), getLook(playerY - PLAYER_FACE_HEIGHT - top)];

  return {
    depth: x + y + face.tileDepth + face.layer * LAYER_DEPTH_OFFSET + EYES_DEPTH_OFFSET,
    sprite: getEyesSprite(look, wakefulness, surroundings.now + x),
    x: left,
    y: top,
    furniture,
  };
}

function createVacuumItem(vacuum: Character): DrawItem {
  const [tileX, tileY] = getPosition(vacuum);
  const [screenX, screenY] = getCharacterPosition(vacuum);
  const sprite = getVacuumSprite(getShownFacing(vacuum), Math.floor(clock.now * 2) % VACUUM_FRAME_COUNT);

  return {
    depth: tileX + tileY + LOW_CHARACTER_DEPTH_OFFSET,
    sprite,
    x: Math.round(screenX) - VACUUM_SIZE.feetX,
    y: Math.round(screenY) - VACUUM_SIZE.feetY,
    character: vacuum,
  };
}

function createAnimalItem(animal: Character, look: AnimalLook): DrawItem {
  const [tileX, tileY] = getPosition(animal);
  const [screenX, screenY] = getCharacterPosition(animal);

  return {
    depth: tileX + tileY + LOW_CHARACTER_DEPTH_OFFSET,
    sprite: getAnimalSprite(look, getShownFacing(animal), getAnimalStance(animal)),
    x: Math.round(screenX) - ANIMAL_SIZE.feetX,
    y: Math.round(screenY - getHopHeight(animal)) - ANIMAL_SIZE.feetY,
    character: animal,
  };
}

/** Someone who was turned into a frog. */
function createFrogItem(character: Character, look: Look): DrawItem {
  const [tileX, tileY] = getPosition(character);
  const [screenX, screenY] = getCharacterPosition(character);

  return {
    depth: tileX + tileY + AVATAR_DEPTH_OFFSET,
    sprite: getFrogSprite(look, getShownFacing(character), getAnimalStance(character)),
    x: Math.round(screenX) - ANIMAL_SIZE.feetX,
    y: Math.round(screenY - getLift(character)) - ANIMAL_SIZE.feetY,
    character,
  };
}

/** How much of the colour of a charm there is. */
export const CHARM_SHARE = 0.5;

/** Gives someone the colour that the cauldron gave them, if it did. */
function colourItems(items: DrawItem[], character: Character): DrawItem[] {
  const colour = getCharmColour(character);

  return colour
    ? items.map((item) => ({
        ...item,
        sprite: { ...item.sprite, canvas: getColouredCanvas(item.sprite.canvas, colour, CHARM_SHARE) },
      }))
    : items;
}

function createCharacterItems(character: Character): DrawItem[] {
  const { look } = character;

  if (look) {
    const items = isFrog(character) ? [createFrogItem(character, look)] : createAvatarItems(character, look);

    return colourItems(items, character);
  }

  return [character.animal ? createAnimalItem(character, character.animal) : createVacuumItem(character)];
}

function createAvatarItems(character: Character, look: Look): DrawItem[] {
  const [tileX, tileY] = getPosition(character);
  const [screenX, screenY] = getCharacterPosition(character);
  const { body, hangingLegs } = getAvatarSprites(look, getShownFacing(character), getStance(character));
  const isOnRail = character.railHeight !== null;
  const tileDepth = tileX + tileY + (isOnRail ? RAIL_DEPTH_OFFSET : 0);

  const bodyItem: DrawItem = {
    depth: tileDepth + AVATAR_DEPTH_OFFSET,
    sprite: body,
    x: Math.round(screenX) - AVATAR_SIZE.feetX,
    y: Math.round(screenY - getLift(character) - AVATAR_SIZE.feetY),
    character,
  };

  if (!hangingLegs) {
    return [bodyItem];
  }

  // Seats only turn in steps of 90 degrees, so these are the two facings away from the camera.
  const isFacingAway = character.facing >= 4;
  const legsDepthOffset = isFacingAway ? LEGS_BEHIND_SEAT_DEPTH_OFFSET : AVATAR_DEPTH_OFFSET;

  return [{ ...bodyItem, depth: tileDepth + legsDepthOffset, sprite: hangingLegs }, bodyItem];
}

function createFlyingItem({ prop, x, y, z }: FlyingProp): DrawItem {
  const [screenX, screenY] = toScreen(x, y, z);

  return {
    // This is where it really is, and not the back corner of its tile like for everything else.
    depth: x + y - 1 + LAYER_DEPTH_OFFSET,
    sprite: getPropSprite(prop),
    x: Math.round(screenX) - PROP_SIZE.feetX,
    y: Math.round(screenY) - PROP_SIZE.feetY,
  };
}

function createFigureItem({ id, sprite, feetX, feetY, x, y, z, ignoresClicks }: Figure): DrawItem {
  const [screenX, screenY] = toScreen(x + 0.5, y + 0.5, z);

  return {
    depth: x + y + LOW_CHARACTER_DEPTH_OFFSET,
    sprite,
    x: Math.round(screenX) - feetX,
    y: Math.round(screenY) - feetY,
    figure: id,
    ignoresClicks,
  };
}

/** The furniture that is being placed. */
function createPreviewItems(): DrawItem[] {
  const { placement } = uiState;
  const spot = getPlacementSpot();

  if (!placement || !spot) {
    return [];
  }

  const definition = CATALOGUE[placement.type];

  if (definition.isFlat || definition.isOnWall) {
    return [];
  }

  const { width, depth } = getFootprint(definition, placement.rotation);
  const [screenX, screenY] = toScreen(spot.x, spot.y);
  const state = placement.movedFurniture?.state ?? getNewState(definition);
  const variant = getVariant(definition, state, getSurroundings());

  return getFurnitureSprites(definition, placement.rotation, variant, 0).map((sprite) => ({
    depth: spot.x + spot.y + width + depth - 1.5,
    sprite,
    x: screenX - sprite.originX,
    y: screenY - sprite.originY,
    isPreview: true,
  }));
}

function isInView({ sprite, x, y }: DrawItem): boolean {
  return x < view.width && y < view.height && x + sprite.width > 0 && y + sprite.height > 0;
}

function sortItems(items: DrawItem[]): DrawItem[] {
  return items.sort((first, second) => first.depth - second.depth);
}

/** Draws all furniture that stands on the floor of any room, for a picture of it. */
export function drawPicturedSolidFurniture(
  context: Context2D,
  origin: Vector,
  shape: RoomShape,
  furniture: Furniture[],
  surroundings: Surroundings,
): void {
  const items = furniture.flatMap((piece) => createFurnitureItems(piece, origin, shape, surroundings, () => 0));

  for (const { sprite, x, y } of sortItems(items)) {
    context.drawImage(sprite.canvas, x, y);
  }
}

/** Makes the sprites of a piece for every frame of its animation, because a large one takes long. */
function listFrameSteps(piece: Furniture): Step[] {
  const { frameCount = 1 } = CATALOGUE[piece.type];

  return Array.from(
    { length: frameCount },
    (_value, frame) => () => void createFurnitureItems(piece, [0, 0], room.shape, getSurroundings(), () => frame),
  );
}

/** Makes the pictures of everything that is in the current room, so that its first frame doesn't have to. */
export function listSpriteSteps(): Step[] {
  return [
    prepareWallFurniture,
    prepareFlatFurniture,
    ...room.furniture.flatMap(listFrameSteps),
    ...room.characters.map((character) => () => void createCharacterItems(character)),
  ];
}

/** Draws everything that stands in the current room, from back to front. */
export function drawStandingItems(context: Context2D): void {
  const flyingItems = (play.activity?.listFlyingProps?.() ?? []).map(createFlyingItem);
  const figureItems = (play.activity?.listFigures?.() ?? []).map(createFigureItem);
  const origin: Vector = [view.originX, view.originY];
  const surroundings = getSurroundings();
  const items = [
    ...room.furniture.flatMap((piece) => [
      ...createFurnitureItems(piece, origin, room.shape, surroundings, getFrame),
      ...createEyesItems(piece, surroundings),
    ]),
    ...room.characters.flatMap(createCharacterItems),
    ...flyingItems,
    ...figureItems,
    ...createPreviewItems(),
  ];
  lastDrawList = sortItems(items.filter(isInView));

  drawStandingItemsAgain(context);
}

/** Draws the same once more, for something that has to know what they cover. */
export function drawStandingItemsAgain(context: Context2D): void {
  for (const { sprite, x, y, isPreview } of lastDrawList) {
    context.globalAlpha = isPreview ? 0.65 : 1;
    context.drawImage(sprite.canvas, x, y);
  }

  context.globalAlpha = 1;
}

function isDrawnAt({ sprite, x, y }: DrawItem, screenX: number, screenY: number): boolean {
  const spriteX = Math.floor(screenX) - x;
  const spriteY = Math.floor(screenY) - y;
  const isInside = spriteX >= 0 && spriteX < sprite.width && spriteY >= 0 && spriteY < sprite.height;

  return isInside && sprite.mask[spriteY * sprite.width + spriteX] > 0;
}

/** Finds what is drawn on top at a screen position. */
export function findItemAt(screenX: number, screenY: number): DrawItem | null {
  return (
    lastDrawList.findLast((item) => !item.isPreview && !item.ignoresClicks && isDrawnAt(item, screenX, screenY)) ?? null
  );
}

/** What stood in the view of the current room in the last frame, from back to front. */
export function listDrawnItems(): readonly DrawItem[] {
  return lastDrawList;
}

/** Whether the furniture that is being placed is at a screen position, also behind something else. */
export function isPreviewAt(screenX: number, screenY: number): boolean {
  return lastDrawList.some((item) => item.isPreview && isDrawnAt(item, screenX, screenY));
}
