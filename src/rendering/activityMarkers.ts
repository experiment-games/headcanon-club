import { withAlpha } from '../drawing/colour';
import { drawIcon, type IconName } from '../drawing/icons';
import { getMiddle } from '../furniture/middle';
import type { Aim, Marker } from '../play/activity';
import { EFFECT_SECONDS, effects } from '../play/effects';
import { play } from '../play/playState';
import { listQuestMarkers } from '../quests/questProgress';
import type { Character, Context2D, Furniture, Vector } from '../types';
import { getLift } from '../world/animation';
import { getHeight, player } from '../world/characters';
import { clock } from '../world/state';
import { getClearArea } from './clearArea';
import { fillTile, getCharacterPosition, getTileCorner, toScreen } from './view';

// Everything that activities and quests show in the room.

interface Box {
  left: number;
  top: number;
  width: number;
  height: number;
}

const INK = '#1b1730';
const PAPER = '#fffdf6';
const HIGHLIGHT = '#ffc94d';
const EMPTY = '#3d3870';
const TARGET = '#4fd1b8';
const WARNING = '#ee5a5a';
const BALLOON_SIZE = 15;
const TAG_SIZE = 13;
const ICON_ROW_HEIGHT = 14;

/** From one icon in a row to the next. */
const ICON_STEP = 11;

/** How high the icons of something that flies are above its bottom. */
const FLYING_ICONS_HEIGHT = 13;

const AIM_BAR_WIDTH = 61;
const AIM_BAR_HEIGHT = 7;

/** Space between a marker and the edge of the screen, for its outline and the tip of a balloon. */
const EDGE_MARGIN = 4;

/** How far an arrow sticks out above its marker. */
const ARROW_HEIGHT = 11;

/** How far the bar with someone's patience sticks out above their balloon. */
const PATIENCE_HEIGHT = 4;

/** Below this, the bar has the colour of a warning. */
const LOW_PATIENCE = 0.35;

/** How high markers float above the feet or seat of an avatar, and the bar above the feet of the player, in pixels. */
const AVATAR_MARKER_HEIGHT = 38;
const AIM_BAR_LIFT = 66;

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}

function listMarkers(): Marker[] {
  return [...(play.activity?.listMarkers?.() ?? []), ...listQuestMarkers()];
}

export function isCharacter(target: Character | Furniture): target is Character {
  return 'path' in target;
}

function getPatienceHeight({ patience }: Marker): number {
  return patience === undefined ? 0 : PATIENCE_HEIGHT;
}

/** The point that a marker floats above. */
function getAnchor({ target, height = 0 }: Marker): Vector {
  if (isCharacter(target)) {
    const [x, y] = getCharacterPosition(target);

    const markerHeight = target.kind === 'avatar' ? AVATAR_MARKER_HEIGHT + getLift(target) : getHeight(target);

    return [Math.round(x), Math.round(y - markerHeight)];
  }

  const middle = getMiddle(target);
  const [x, y] = toScreen(middle.x + 0.5, middle.y + 0.5, height);

  return [Math.round(x), Math.round(y)];
}

/**
 * Where a marker is in the view. What the player needs can be in a part of the room that isn't on the screen. Its marker
 * then waits at the edge on that side, where it can be clicked as well.
 */
function getBox(marker: Marker): Box {
  const [x, y] = getAnchor(marker);
  const size = marker.kind === 'source' ? TAG_SIZE : BALLOON_SIZE;
  const box = { left: x - Math.floor(size / 2), top: y - size, width: size, height: size };

  if (marker.kind === 'result' || marker.staysInPlace) {
    return box;
  }

  const { left, top, width, height } = getClearArea();
  const firstTop = top + EDGE_MARGIN + getPatienceHeight(marker) + (marker.hasArrow ? ARROW_HEIGHT : 0);
  box.left = Math.round(clamp(box.left, left + EDGE_MARGIN, left + width - size - EDGE_MARGIN));
  box.top = Math.round(clamp(box.top, firstTop, top + height - size - EDGE_MARGIN));

  return box;
}

/** Draws a bar that gets shorter while someone waits. */
function drawPatience(context: Context2D, patience: number, left: number, top: number): void {
  context.fillStyle = INK;
  context.fillRect(left, top, BALLOON_SIZE, PATIENCE_HEIGHT);
  context.fillStyle = EMPTY;
  context.fillRect(left + 1, top + 1, BALLOON_SIZE - 2, 2);
  context.fillStyle = patience < LOW_PATIENCE ? WARNING : TARGET;
  context.fillRect(left + 1, top + 1, Math.ceil((BALLOON_SIZE - 2) * patience), 2);
}

/** Draws a balloon with what is needed here, or how it went. */
function drawBalloon(context: Context2D, marker: Marker): void {
  const { left, top } = getBox(marker);
  context.fillStyle = INK;
  context.fillRect(left + 1, top, BALLOON_SIZE - 2, BALLOON_SIZE);
  context.fillRect(left, top + 1, BALLOON_SIZE, BALLOON_SIZE - 2);
  context.fillRect(left + 6, top + BALLOON_SIZE, 3, 2);
  context.fillStyle = PAPER;
  context.fillRect(left + 1, top + 1, BALLOON_SIZE - 2, BALLOON_SIZE - 2);
  context.fillRect(left + 7, top + BALLOON_SIZE - 1, 1, 2);
  drawIcon(context, marker.icon, left + 3, top + 3);

  if (marker.patience !== undefined) {
    drawPatience(context, marker.patience, left, top - PATIENCE_HEIGHT);
  }
}

/** Draws a tag with what can be picked up here, and how far along that is. */
function drawSource(context: Context2D, marker: Marker): void {
  const { icon, isHinted, progress } = marker;
  const { left, top } = getBox(marker);
  const shake = isHinted ? Math.floor(clock.now * 8) % 2 : 0;
  context.fillStyle = INK;
  context.fillRect(left - 1, top - shake, TAG_SIZE + 2, TAG_SIZE);
  context.fillRect(left, top - 1 - shake, TAG_SIZE, TAG_SIZE + 2);
  context.fillStyle = isHinted ? HIGHLIGHT : EMPTY;
  context.fillRect(left, top - shake, TAG_SIZE, TAG_SIZE);
  drawIcon(context, icon, left + 2, top + 2 - shake);

  if (progress !== undefined) {
    context.fillStyle = INK;
    context.fillRect(left - 1, top + TAG_SIZE + 1, TAG_SIZE + 2, 4);
    context.fillStyle = HIGHLIGHT;
    context.fillRect(left, top + TAG_SIZE + 2, Math.ceil(TAG_SIZE * progress), 2);
  }
}

function drawEffects(context: Context2D): void {
  for (const { icon, x, y, height, createdAt } of effects) {
    const progress = (clock.now - createdAt) / EFFECT_SECONDS;
    const [screenX, screenY] = toScreen(x + 0.5, y + 0.5, height + progress * 14);
    context.globalAlpha = Math.max(0, Math.min(1, 2 - progress * 2));
    drawIcon(context, icon, Math.round(screenX) - 4, Math.round(screenY));
    context.globalAlpha = 1;
  }
}

/** Draws an arrow that bounces above whatever should be clicked next. */
function drawArrow(context: Context2D, marker: Marker): void {
  const { left, top, width } = getBox(marker);
  const centre = left + Math.floor(width / 2);
  const arrowTop = top - getPatienceHeight(marker) - 9 - (Math.floor(clock.now * 4) % 2) * 2;

  // Each row has half its width in pixels, for the outline and the arrow inside it.
  [2, 2, 2, 4, 4, 3, 2, 1].forEach((halfWidth, i) => {
    context.fillStyle = INK;
    context.fillRect(centre - halfWidth, arrowTop + i, halfWidth * 2 + 1, 1);

    if (i > 0 && halfWidth > 1) {
      context.fillStyle = HIGHLIGHT;
      context.fillRect(centre - halfWidth + 1, arrowTop + i, halfWidth * 2 - 1, 1);
    }
  });
}

/** Draws a bar above the player, with the part where the marker should be in green. */
function drawAim(context: Context2D, { position, targetStart, targetEnd }: Aim): void {
  const [x, y] = getCharacterPosition(player);
  const left = Math.round(x) - Math.floor(AIM_BAR_WIDTH / 2);
  const top = Math.round(y) - AIM_BAR_LIFT;
  const getLeft = (amount: number) => left + Math.round(amount * (AIM_BAR_WIDTH - 1));
  context.fillStyle = INK;
  context.fillRect(left - 2, top - 1, AIM_BAR_WIDTH + 4, AIM_BAR_HEIGHT + 2);
  context.fillRect(left - 1, top - 2, AIM_BAR_WIDTH + 2, AIM_BAR_HEIGHT + 4);
  context.fillStyle = EMPTY;
  context.fillRect(left, top, AIM_BAR_WIDTH, AIM_BAR_HEIGHT);
  context.fillStyle = TARGET;
  context.fillRect(getLeft(targetStart), top, getLeft(targetEnd) - getLeft(targetStart) + 1, AIM_BAR_HEIGHT);

  context.fillStyle = INK;
  context.fillRect(getLeft(position) - 2, top - 3, 5, AIM_BAR_HEIGHT + 6);
  context.fillStyle = PAPER;
  context.fillRect(getLeft(position) - 1, top - 2, 3, AIM_BAR_HEIGHT + 4);
}

/** Draws light on the tiles that matter now. It lies on the floor, so it goes before everything that stands there. */
export function drawLitTiles(context: Context2D): void {
  const pulse = Math.floor(clock.now * 3) % 2;

  for (const { tile, colour } of play.activity?.listLitTiles?.() ?? []) {
    if (colour) {
      fillTile(context, tile, 14, colour);
      fillTile(context, tile, 10 - pulse * 2, withAlpha('#ffffff', 0.6));
    } else {
      fillTile(context, tile, 16, 'rgba(20,16,44,.45)');
    }
  }

  play.activity?.drawOnFloor?.(context, getTileCorner);
}

function isOverlapping(first: Box, second: Box): boolean {
  return (
    first.left < second.left + second.width &&
    second.left < first.left + first.width &&
    first.top < second.top + second.height &&
    second.top < first.top + first.height
  );
}

/** Where the icons above flying things go: inside the clear part of the view, and never on top of each other. */
function placeIconRows(): { icons: IconName[]; box: Box }[] {
  const placed: { icons: IconName[]; box: Box }[] = [];
  const propsWithIcons = (play.activity?.listFlyingProps?.() ?? []).filter(({ icons }) => icons?.length);

  if (!propsWithIcons.length) {
    return placed;
  }

  const area = getClearArea();

  for (const { x, y, z, icons = [] } of propsWithIcons) {
    const [screenX, screenY] = toScreen(x, y, z + FLYING_ICONS_HEIGHT);
    const width = icons.length * ICON_STEP + 3;
    const lastLeft = area.left + area.width - width - EDGE_MARGIN;
    const lastTop = area.top + area.height - ICON_ROW_HEIGHT - EDGE_MARGIN;
    const box: Box = {
      left: Math.round(clamp(screenX - width / 2, area.left + EDGE_MARGIN, lastLeft)),
      top: Math.round(clamp(screenY - ICON_ROW_HEIGHT, area.top + EDGE_MARGIN, lastTop)),
      width,
      height: ICON_ROW_HEIGHT,
    };
    const blockingBoxes = placed.map((other) => other.box).sort((first, second) => first.top - second.top);

    for (const other of blockingBoxes) {
      box.top = isOverlapping(box, other) ? other.top + other.height + 1 : box.top;
    }

    placed.push({ icons, box });
  }

  return placed;
}

/** Draws a row of icons, with light behind the first one because that is what the player needs now. */
function drawIconRow(context: Context2D, icons: IconName[], { left, top, width, height }: Box): void {
  context.fillStyle = INK;
  context.fillRect(left - 1, top, width + 2, height);
  context.fillRect(left, top - 1, width, height + 2);
  context.fillStyle = EMPTY;
  context.fillRect(left, top, width, height);
  context.fillStyle = INK;
  context.fillRect(left + 1, top + 1, ICON_STEP, height - 2);
  context.fillStyle = HIGHLIGHT;
  context.fillRect(left + 1, top + height - 2, ICON_STEP, 1);

  icons.forEach((icon, i) => {
    context.globalAlpha = i ? 0.6 : 1;
    drawIcon(context, icon, left + 2 + i * ICON_STEP, top + 2);
  });
  context.globalAlpha = 1;
}

export function drawActivityMarkers(context: Context2D): void {
  const markers = listMarkers();
  const aim = play.activity?.getAim?.();
  drawEffects(context);
  placeIconRows().forEach(({ icons, box }) => drawIconRow(context, icons, box));
  markers.filter(({ kind }) => kind === 'source').forEach((marker) => drawSource(context, marker));
  markers.filter(({ kind }) => kind !== 'source').forEach((marker) => drawBalloon(context, marker));
  markers.filter(({ hasArrow }) => hasArrow).forEach((marker) => drawArrow(context, marker));

  if (aim) {
    drawAim(context, aim);
  }
}

function isInBox([x, y]: Vector, { left, top, width, height }: Box): boolean {
  return x >= left - 1 && x <= left + width && y >= top - 1 && y <= top + height + 1;
}

/**
 * What the marker at a screen position belongs to. A wish can cover a source, and then it depends on what the player is
 * carrying which one is meant.
 */
export function findMarkerTargetAt(position: Vector): Character | Furniture | undefined {
  const markers = listMarkers().filter((marker) => marker.kind !== 'result' && isInBox(position, getBox(marker)));
  const readyMarker = markers.findLast(({ isReady }) => isReady);
  const sourceMarker = markers.findLast(({ kind }) => kind === 'source');

  return (readyMarker ?? sourceMarker ?? markers.at(-1))?.target;
}
