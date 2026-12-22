import { withAlpha } from '../drawing/colour';
import { drawIcon, ICON_SIZE, type IconName } from '../drawing/icons';
import type { Figure } from '../play/activity';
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

/** How far the arrow beside a row of icons sticks out, which points to where its flying thing is. */
const ROW_ARROW_LENGTH = 4;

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

/** The side of the screen past which a flying thing is, or null if it is on the screen. */
type Side = 'left' | 'right' | 'top' | 'bottom' | null;

interface IconRow {
  id?: number;
  icons: IconName[];
  box: Box;
  side: Side;
}

function findSide([x, y]: Vector, { left, top, width, height }: Box): Side {
  if (x < left || x > left + width) {
    return x < left ? 'left' : 'right';
  }

  if (y < top || y > top + height) {
    return y < top ? 'top' : 'bottom';
  }

  return null;
}

/**
 * Where the icons above flying things go: inside the clear part of the view, and never on top of each other. The icons
 * of what isn't on the screen wait at the edge, with room for an arrow that points to it.
 */
function placeIconRows(): IconRow[] {
  const placed: IconRow[] = [];
  const propsWithIcons = (play.activity?.listFlyingProps?.() ?? []).filter(({ icons }) => icons?.length);

  if (!propsWithIcons.length) {
    return placed;
  }

  const area = getClearArea();
  const margin = EDGE_MARGIN + ROW_ARROW_LENGTH;

  for (const { id, x, y, z, icons = [] } of propsWithIcons) {
    const [screenX, screenY] = toScreen(x, y, z + FLYING_ICONS_HEIGHT);
    const width = icons.length * ICON_STEP + 3;
    const lastLeft = area.left + area.width - width - margin;
    const lastTop = area.top + area.height - ICON_ROW_HEIGHT - margin;
    const box: Box = {
      left: Math.round(clamp(screenX - width / 2, area.left + margin, lastLeft)),
      top: Math.round(clamp(screenY - ICON_ROW_HEIGHT, area.top + margin, lastTop)),
      width,
      height: ICON_ROW_HEIGHT,
    };
    const blockingBoxes = placed.map((other) => other.box).sort((first, second) => first.top - second.top);

    for (const other of blockingBoxes) {
      box.top = isOverlapping(box, other) ? other.top + other.height + 1 : box.top;
    }

    placed.push({ id, icons, box, side: findSide(toScreen(x, y, z), area) });
  }

  return placed;
}

/** Draws an arrow beside a row of icons, which points to the side of the screen where its flying thing is. */
function drawRowArrow(context: Context2D, { left, top, width, height }: Box, side: Side): void {
  if (!side) {
    return;
  }

  const isAcross = side === 'left' || side === 'right';
  const middle = isAcross ? top + Math.floor(height / 2) : left + Math.floor(width / 2);
  const edges = { left: left - 1, right: left + width, top: top - 1, bottom: top + height };
  const direction = side === 'left' || side === 'top' ? -1 : 1;

  // Each step away from the row is narrower, for the outline and the arrow inside it.
  for (let step = 1; step <= ROW_ARROW_LENGTH; step++) {
    const along = edges[side] + direction * step;

    for (const [colour, halfWidth] of [
      [INK, ROW_ARROW_LENGTH - step],
      [HIGHLIGHT, ROW_ARROW_LENGTH - step - 1],
    ] as const) {
      if (halfWidth >= 0) {
        context.fillStyle = colour;
        const across = middle - halfWidth;
        const length = halfWidth * 2 + 1;
        context.fillRect(
          isAcross ? along : across,
          isAcross ? across : along,
          isAcross ? 1 : length,
          isAcross ? length : 1,
        );
      }
    }
  }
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

/** The size of the bar above a figure, inside its frame, in pixels. */
const FIGURE_BAR_WIDTH = 64;
const FIGURE_BAR_HEIGHT = 5;

/** A frame of brass around the bar, which is lighter at the top. */
const BAR_FRAME = '#e0a63c';
const BAR_FRAME_SHADE = '#a8702c';
const BAR_RIVET = '#f7d583';
const BAR_SHINE = '#9ff3e2';
const BAR_SHADE = '#2f9c8a';

/** How fast a bar slides to a new value: the share of the way that it goes in a second. */
const BAR_SPEED = 8;

/** What each bar shows right now, by the id of its figure, so that it slides instead of jumping. */
const shownBars = new Map<number, number>();
let lastBarTime = 0;

function slideBar(id: number, value: number, seconds: number): number {
  const shown = shownBars.get(id) ?? value;
  const next = shown + (value - shown) * Math.min(1, seconds * BAR_SPEED);
  shownBars.set(id, next);

  return next;
}

/** Draws a bar right above a figure, with how far along something is: a gauge in a frame of brass. */
function drawFigureBar(context: Context2D, figure: Figure, seconds: number): void {
  const { id, x, y, z, feetY, barHeight = feetY, barIcon, barSections = 1 } = figure;
  const value = slideBar(id, Math.max(0, Math.min(1, figure.bar ?? 0)), seconds);
  const [screenX, screenY] = toScreen(x + 0.5, y + 0.5, z);
  const left = Math.round(screenX) - FIGURE_BAR_WIDTH / 2;
  const top = Math.round(screenY) - barHeight - FIGURE_BAR_HEIGHT;
  const filled = Math.round(FIGURE_BAR_WIDTH * value);

  context.fillStyle = INK;
  context.fillRect(left - 3, top - 3, FIGURE_BAR_WIDTH + 6, FIGURE_BAR_HEIGHT + 6);
  context.fillStyle = BAR_FRAME;
  context.fillRect(left - 2, top - 2, FIGURE_BAR_WIDTH + 4, FIGURE_BAR_HEIGHT + 4);
  context.fillStyle = BAR_FRAME_SHADE;
  context.fillRect(left - 2, top + FIGURE_BAR_HEIGHT + 1, FIGURE_BAR_WIDTH + 4, 1);
  context.fillStyle = BAR_RIVET;
  context.fillRect(left - 2, top + 2, 1, 1);
  context.fillRect(left + FIGURE_BAR_WIDTH + 1, top + 2, 1, 1);

  context.fillStyle = INK;
  context.fillRect(left - 1, top - 1, FIGURE_BAR_WIDTH + 2, FIGURE_BAR_HEIGHT + 2);
  context.fillStyle = EMPTY;
  context.fillRect(left, top, FIGURE_BAR_WIDTH, FIGURE_BAR_HEIGHT);
  context.fillStyle = TARGET;
  context.fillRect(left, top, filled, FIGURE_BAR_HEIGHT);
  context.fillStyle = BAR_SHINE;
  context.fillRect(left, top, filled, 1);
  context.fillStyle = BAR_SHADE;
  context.fillRect(left, top + FIGURE_BAR_HEIGHT - 1, filled, 1);

  // A notch between the sections
  context.fillStyle = INK;

  for (let i = 1; i < barSections; i++) {
    context.fillRect(left + Math.round((FIGURE_BAR_WIDTH * i) / barSections), top, 1, FIGURE_BAR_HEIGHT);
  }

  if (barIcon) {
    const iconLeft = left - ICON_SIZE - 1;
    const iconTop = top + Math.floor((FIGURE_BAR_HEIGHT - ICON_SIZE) / 2);
    context.fillStyle = INK;
    context.fillRect(iconLeft - 2, iconTop - 2, ICON_SIZE + 4, ICON_SIZE + 4);
    context.fillStyle = BAR_FRAME;
    context.fillRect(iconLeft - 1, iconTop - 1, ICON_SIZE + 2, ICON_SIZE + 2);
    drawIcon(context, barIcon, iconLeft, iconTop);
  }
}

/** Draws the bars of figures, which can be about something that takes a while, such as fixing a big robot. */
function drawFigureBars(context: Context2D): void {
  const seconds = Math.max(0, clock.now - lastBarTime);
  lastBarTime = clock.now;
  const figures = (play.activity?.listFigures?.() ?? []).filter(({ bar }) => bar !== undefined);
  figures.forEach((figure) => drawFigureBar(context, figure, seconds));

  for (const id of shownBars.keys()) {
    if (!figures.some((figure) => figure.id === id)) {
      shownBars.delete(id);
    }
  }
}

export function drawActivityMarkers(context: Context2D): void {
  const markers = listMarkers();
  const aim = play.activity?.getAim?.();
  drawFigureBars(context);
  drawEffects(context);
  placeIconRows().forEach(({ icons, box, side }) => {
    drawIconRow(context, icons, box);
    drawRowArrow(context, box, side);
  });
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

/** The id of the flying thing whose icons are at a screen position, also when it isn't on the screen itself. */
export function findIconRowAt(position: Vector): number | undefined {
  const isNear = ({ left, top, width, height }: Box) =>
    isInBox(position, {
      left: left - ROW_ARROW_LENGTH,
      top: top - ROW_ARROW_LENGTH,
      width: width + ROW_ARROW_LENGTH * 2,
      height: height + ROW_ARROW_LENGTH * 2,
    });

  return placeIconRows().findLast(({ box }) => isNear(box))?.id;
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
