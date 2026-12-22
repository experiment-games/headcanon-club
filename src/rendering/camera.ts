import { projectPoint } from '../drawing/pixels';
import { play } from '../play/playState';
import type { Point, Point3D, Vector } from '../types';
import { getFloorUnder, getPosition, player } from '../world/characters';
import { getFloorHeight } from '../world/roomShapes';
import { clock, room } from '../world/state';
import { createGlide } from './glide';
import type { Bounds } from './roomBounds';
import { fitRoom, getFocusOn, getMiddleY, type Stage } from './roomFit';
import { isCalm } from '../settings';
import { view } from './view';

// Decides which part of a room is in the view, if it doesn't fit. Positions are in low-resolution pixels from tile 0,0.

/** How high above the feet of the player the view looks. */
const EYE_HEIGHT = 20;

const glide = createGlide();
/** What the view has to fit, since the last time that the window or the room changed. */
let layout: { stage: Stage; bounds: Bounds } | null = null;

/** How large everything is while a developer edits a room. Null for the size that players get. */
let zoom: number | null = null;

/** Where the view looks in build mode after dragging the room, and where it looked when the drag started. */
let pannedFocus: Vector | null = null;
let panStart: Vector = [0, 0];

/** The player, and what they have to see for an activity. */
function getWatchedFocus(stage: Stage): Vector {
  const [x, y] = getPosition(player);
  const focus = projectPoint([0, 0], x + 0.5, y + 0.5, getFloorUnder(player) + EYE_HEIGHT);
  const project = (sight: Point3D) =>
    projectPoint([0, 0], sight.x, sight.y, sight.z + getFloorHeight(room.shape, sight.x, sight.y));
  const sights = (play.activity?.listSights?.() ?? []).map(project);
  const main = play.activity?.getMainSight?.();

  return sights.length ? getFocusOn(sights, focus, stage, view.scale, main ? project(main) : null) : focus;
}

/** Moves the view along with the player, if the room is too large to fit in it. Called every frame. */
export function updateCamera(): void {
  if (!layout) {
    return;
  }

  const { stage, bounds } = layout;
  const target = pannedFocus ?? getWatchedFocus(stage);
  const isDirect = pannedFocus !== null || isCalm();
  const focus = isDirect ? glide.snapTo(target, clock.now) : glide.follow(target, clock.now, view.width);
  Object.assign(view, fitRoom(stage, bounds, focus, zoom));
}

/** Shows a room, or the same one in a window with another size. */
export function setUpCamera(stage: Stage, bounds: Bounds): void {
  layout = { stage, bounds };
  glide.snapTo(pannedFocus ?? getWatchedFocus(stage), clock.now);
  updateCamera();
}

/** Starts from what is in the middle now, which is not always the player. */
export function startPanning(): void {
  if (layout) {
    const { stage } = layout;
    const middleX = stage.free.width / 2;
    const middleY = getMiddleY(stage, view.scale);
    panStart = [middleX / view.scale - view.originX, middleY / view.scale - view.originY];
    pannedFocus = panStart;
  }
}

/** Moves the room along with the pointer, by the distance in CSS pixels since the start. */
export function panBy([x, y]: Vector): void {
  pannedFocus = [panStart[0] - x / view.scale, panStart[1] - y / view.scale];
}

/** Shows everything at another scale. The canvas has to be resized after this. */
export function setZoom(scale: number | null): void {
  zoom = scale;
}

/** Looks at the middle of a tile of the current room, until stopPanning(). */
export function lookAtTile({ x, y }: Point): void {
  pannedFocus = projectPoint([0, 0], x + 0.5, y + 0.5, getFloorHeight(room.shape, x + 0.5, y + 0.5));
}

/** Goes back to the player. */
export function stopPanning(): void {
  pannedFocus = null;
}
