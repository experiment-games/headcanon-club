import './editor.css';
import { removeAllBubbles } from '../chat/bubbles';
import { GROUNDS } from '../drawing/ground';
import { stopActivity } from '../play/runActivity';
import { paintBackground } from '../rendering/background';
import { panBy, setZoom, startPanning } from '../rendering/camera';
import { roomCanvas } from '../rendering/canvases';
import { overlays, resizeRoom } from '../rendering/renderRoom';
import { view } from '../rendering/view';
import { playBlip, playErrorBlip } from '../sound';
import type { Character, Point, Vector } from '../types';
import { cancelPlacement, deselect, removeSelected, rotate } from '../ui/buildPanel';
import { getElement } from '../ui/elements';
import { setMode } from '../ui/sidePanel';
import { uiState } from '../ui/uiState';
import { landNow } from '../world/flying';
import { placeAt, player, removeCharacter } from '../world/characters';
import { isPassable } from '../world/pathfinding';
import type { PlaceId } from '../world/places';
import { findPublicRoom, PUBLIC_ROOMS } from '../world/publicRooms';
import { goToRoom } from '../world/rooms';
import { createShape, GROUND_LETTERS, hasTile } from '../world/roomShapes';
import { season } from '../world/season';
import { clock, grounds, room, tileMaps } from '../world/state';
import { drawOverlay, getFloorAt, type MarkedTile, overlay, pickTile } from './overlay';
import { createPanel, removePanel, updatePanel } from './panel';
import { change, getData, listUnsavedIds, redo, save, showData, takeOverFurniture, undo } from './session';
import {
  type Change,
  getLevelAt,
  listBrushTiles,
  makeSteps,
  NOTHING,
  paintGround,
  setLevel,
  type StepLetter,
} from './terrain';

// Lets a developer change the public rooms in the game itself. It is only there while developing, see src/debug.ts. Moving
// furniture works like the build mode of players. This takes care of everything else.

export const TOOLS = ['objects', 'guests', 'ground', 'height', 'steps', 'door'] as const;

export type Tool = (typeof TOOLS)[number];

export type HeightAction = 'raise' | 'lower' | 'even';

export const editor = {
  tool: 'objects' as Tool,
  brushSize: 1,
  groundLetter: ',',
  heightAction: 'raise' as HeightAction,
  stepLetter: '>' as StepLetter,
  /** The name of the guest who is being moved. */
  heldGuest: null as string | null,
  message: '',
};

export const LARGEST_BRUSH = 7;

const LEFT_BUTTON = 0;
const ZOOMS = [1, 2, 3, 4];
const CLICK_DISTANCE = 5;
const KEY_PAN_DISTANCE = 90;

const CHANGE_COLOUR = '#ffc94d';
const REMOVE_COLOUR = '#ff7a6b';
const REFUSE_COLOUR = '#ee3a3a';
const FLOOR_COLOUR = '#d09a5e';
const DOOR_COLOUR = '#2fa59a';

/** What is painted until the mouse is let go, so that it is one change. */
interface Stroke {
  tiles: Map<string, Point>;
  /** The level that all of it gets. */
  level: number;
}

let stroke: Stroke | null = null;

/** Where the mouse started to move the view, with another button than the left one. */
let pan: { x: number; y: number; isDrag: boolean } | null = null;

/** The tile under the mouse. */
let hoveredTile: Point | null = null;

/** The time of day before the editor was opened. */
let clockBefore: { hour: number; isPaused: boolean } | null = null;

const stage = getElement('stage');

function isOpen(): boolean {
  return uiState.isEditing;
}

function getPosition({ clientX, clientY }: MouseEvent): Vector {
  const { left, top } = roomCanvas.getBoundingClientRect();

  return [(clientX - left) / view.scale, (clientY - top) / view.scale];
}

function showMessage(message: string): void {
  editor.message = message;
  updatePanel();
}

function usesBrush(): boolean {
  return ['ground', 'height', 'steps'].includes(editor.tool);
}

/** The level that a stroke from this tile gets. */
function chooseLevel(tile: Point): number {
  const level = getLevelAt(getData(), tile);

  return editor.heightAction === 'raise' ? level + 1 : editor.heightAction === 'lower' ? level - 1 : level;
}

function tryChange(tiles: Point[], level: number): Change {
  switch (editor.tool) {
    case 'ground':
      return paintGround(getData(), tiles, editor.groundLetter);
    case 'height':
      return setLevel(getData(), tiles, level);
    default:
      return makeSteps(getData(), tiles, editor.stepLetter);
  }
}

function getPaintColour(): string {
  if (editor.tool !== 'ground') {
    return CHANGE_COLOUR;
  }

  const ground = GROUND_LETTERS[editor.groundLetter];

  return ground ? GROUNDS[ground].colour : editor.groundLetter === NOTHING ? REMOVE_COLOUR : FLOOR_COLOUR;
}

/** Everything that a change makes different, as it is going to be. */
function listChangedTiles(result: Extract<Change, { data: unknown }>): MarkedTile[] {
  const { data, shift } = result;
  const next = createShape('preview', data);
  const colour = getPaintColour();
  const marked: MarkedTile[] = [];
  const before = room.shape;

  for (let y = Math.min(0, -shift.y); y < Math.max(before.depth, next.depth - shift.y); y++) {
    for (let x = Math.min(0, -shift.x); x < Math.max(before.width, next.width - shift.x); x++) {
      const place = { x: x + shift.x, y: y + shift.y };
      const letter = next.tiles[place.y]?.[place.x] ?? NOTHING;
      const letterBefore = before.tiles[y]?.[x] ?? NOTHING;
      const floor = letter === NOTHING ? getFloorAt({ x, y }) : next.floors[place.y][place.x];
      const isMoved =
        letter !== NOTHING && letterBefore !== NOTHING && JSON.stringify(floor) !== JSON.stringify(before.floors[y][x]);

      if (letter !== letterBefore || isMoved) {
        marked.push({ tile: { x, y }, floor, colour });
      }
    }
  }

  return marked;
}

function markTiles(tiles: Point[], colour: string): MarkedTile[] {
  return tiles.map((tile) => ({ tile, floor: getFloorAt(tile), colour }));
}

/** Shows what the tool would do where the mouse is, or what the stroke does so far. */
function showPreview(): void {
  overlay.areLevelsShown = editor.tool === 'height' || editor.tool === 'steps';
  overlay.isGridShown = editor.tool !== 'objects';
  overlay.tiles = editor.tool === 'door' ? markTiles([room.shape.door], DOOR_COLOUR) : [];

  if (!hoveredTile) {
    return;
  }

  if (!usesBrush()) {
    if (editor.tool !== 'objects') {
      overlay.tiles.push(...markTiles([hoveredTile], '#fffdf6'));
    }

    return;
  }

  const brush = listBrushTiles(hoveredTile, editor.brushSize);
  const tiles = stroke ? [...stroke.tiles.values()] : brush;
  const result = tryChange(tiles, stroke?.level ?? chooseLevel(hoveredTile));

  if ('refusal' in result) {
    overlay.tiles = markTiles(tiles, REFUSE_COLOUR);
    showMessage(result.refusal);
  } else {
    overlay.tiles = [...markTiles(brush, '#fffdf6'), ...listChangedTiles(result)];
    showMessage('');
  }
}

function addToStroke(tile: Point): void {
  for (const { x, y } of listBrushTiles(tile, editor.brushSize)) {
    stroke?.tiles.set(`${x},${y}`, { x, y });
  }
}

function finishStroke(): void {
  if (!stroke) {
    return;
  }

  const result = tryChange([...stroke.tiles.values()], stroke.level);
  stroke = null;

  if ('refusal' in result) {
    playErrorBlip();
    showMessage(result.refusal);
  } else {
    change(result.data, result.shift);
    playBlip(700, 0.04);
  }

  // The place can have moved under the mouse.
  hoveredTile = null;
  showPreview();
  updatePanel();
}

function findGuestAt(tile: Point): Character | undefined {
  const guest = uiState.hoveredItem?.character;

  return guest ?? room.characters.find(({ x, y }) => x === tile.x && y === tile.y);
}

function putGuest(name: string, { x, y }: Point): void {
  const guest = room.characters.find((character) => character.name === name);
  const isTaken = room.characters.some((other) => other !== guest && other.x === x && other.y === y);

  if (!guest || isTaken || !isPassable(x, y, guest.isFlying)) {
    playErrorBlip();

    return;
  }

  const data = getData();
  editor.heldGuest = null;
  change({
    ...data,
    guests: data.guests.map(([other, oldX, oldY, facing]) =>
      other === name ? [other, x, y, facing] : [other, oldX, oldY, facing],
    ),
  });
  playBlip(700, 0.06);
}

function turnGuest(name: string): void {
  const data = getData();
  change({
    ...data,
    guests: data.guests.map(([other, x, y, facing]) => [other, x, y, other === name ? (facing + 1) % 8 : facing]),
  });
  playBlip(600, 0.05);
}

function clickWithGuests(tile: Point): void {
  if (editor.heldGuest) {
    putGuest(editor.heldGuest, tile);
  } else {
    editor.heldGuest = findGuestAt(tile)?.name ?? null;
  }

  updatePanel();
}

function putDoor({ x, y }: Point): void {
  if (hasTile(room.shape, x, y) && !tileMaps.solid[y][x]) {
    change({ ...getData(), door: [x, y] });
    playBlip(700, 0.06);
  } else {
    playErrorBlip();
  }
}

/** Uses the tool, unless it is the one for furniture. That works like it does for players. */
function handlePress(event: PointerEvent): void {
  if (!isOpen() || event.target !== roomCanvas) {
    return;
  }

  if (event.button !== LEFT_BUTTON) {
    event.stopPropagation();
    pan = { x: event.clientX, y: event.clientY, isDrag: false };
    roomCanvas.setPointerCapture(event.pointerId);

    return;
  }

  if (editor.tool === 'objects') {
    return;
  }

  event.stopPropagation();
  const tile = pickTile(...getPosition(event));
  hoveredTile = tile;

  if (usesBrush()) {
    stroke = { tiles: new Map(), level: chooseLevel(tile) };
    roomCanvas.setPointerCapture(event.pointerId);
    addToStroke(tile);
  } else if (editor.tool === 'guests') {
    clickWithGuests(tile);
  } else {
    putDoor(tile);
  }

  showPreview();
}

function handleMove(event: PointerEvent): void {
  if (!isOpen() || event.target !== roomCanvas) {
    return;
  }

  if (pan) {
    const distance: Vector = [event.clientX - pan.x, event.clientY - pan.y];

    if (!pan.isDrag && Math.hypot(...distance) > CLICK_DISTANCE) {
      pan.isDrag = true;
      startPanning();
    }

    if (pan.isDrag) {
      panBy(distance);
    }

    return;
  }

  const tile = pickTile(...getPosition(event));

  if (tile.x !== hoveredTile?.x || tile.y !== hoveredTile.y) {
    hoveredTile = tile;

    if (stroke) {
      addToStroke(tile);
    }

    showPreview();
  }
}

function handleRelease(event: PointerEvent): void {
  if (!isOpen()) {
    return;
  }

  if (pan && event.button !== LEFT_BUTTON) {
    event.stopPropagation();

    if (!pan.isDrag) {
      letGo();
    }

    pan = null;
  } else if (stroke) {
    event.stopPropagation();
    finishStroke();
  }

  // The furniture changes in the handlers of the game, which come after this.
  setTimeout(takeOver);
}

function takeOver(): void {
  if (isOpen()) {
    takeOverFurniture();
    updatePanel();
  }
}

/** Lets go of everything that is being placed or was selected. */
function letGo(): void {
  editor.heldGuest = null;
  stroke = null;

  if (uiState.placement) {
    cancelPlacement();
  } else {
    deselect();
  }

  showPreview();
  updatePanel();
}

function handleWheel(event: WheelEvent): void {
  if (isOpen() && event.target === roomCanvas) {
    event.preventDefault();
    zoomBy(event.deltaY < 0 ? 1 : -1);
  }
}

export function zoomBy(step: number): void {
  const index = ZOOMS.indexOf(view.scale);
  startPanning();
  setZoom(ZOOMS[Math.max(0, Math.min(ZOOMS.length - 1, index + step))]);
  resizeRoom();
}

export function chooseTool(tool: Tool): void {
  letGo();
  editor.tool = tool;
  editor.message = '';
  showPreview();
  updatePanel();
}

export function setBrushSize(size: number): void {
  editor.brushSize = Math.max(1, Math.min(LARGEST_BRUSH, size));
  showPreview();
  updatePanel();
}

/** Looks at a tile, such as one with a problem. */
export function lookAt({ x, y }: Point): void {
  const { width, depth } = room.shape;
  overlay.tiles = markTiles([{ x, y }], REFUSE_COLOUR);
  startPanning();
  const { left, top } = roomCanvas.getBoundingClientRect();
  const panel = getElement('placeEditor').getBoundingClientRect();
  const middle: Vector = [(panel.left - left) / 2, (innerHeight - top) / 2];
  const column = Math.max(0, Math.min(width, x)) - Math.max(0, Math.min(depth, y));
  const row = x + y + 1;
  const height = getFloorAt({ x, y }).height;
  panBy([
    middle[0] - (view.originX + column * 16) * view.scale,
    middle[1] - (view.originY + row * 8 - height) * view.scale,
  ]);
}

export function toggleSeason(): void {
  season.isWinter = !season.isWinter;

  // The ground only gets painted again for another shape.
  showData();
  updatePanel();
}

export function toggleNight(): void {
  clock.hour = clock.hour === 12 ? 22 : 12;
  updatePanel();
}

export async function saveChanges(): Promise<void> {
  try {
    await save();
    playBlip(880, 0.08);
    showMessage('');
  } catch (error) {
    playErrorBlip();
    showMessage(String(error));
  }
}

export function undoChange(): void {
  letGo();
  editor.message = '';
  undo();
  showPreview();
  updatePanel();
}

export function redoChange(): void {
  letGo();
  editor.message = '';
  redo();
  showPreview();
  updatePanel();
}

const PAN_KEYS: Record<string, Vector> = {
  ArrowLeft: [1, 0],
  ArrowRight: [-1, 0],
  ArrowUp: [0, 1],
  ArrowDown: [0, -1],
};

/** Every key is for the editor while it is open. Returns false for those that it doesn't use. */
function useKey({ key, ctrlKey, metaKey, shiftKey }: KeyboardEvent): boolean {
  const letter = key.toLowerCase();

  if (ctrlKey || metaKey) {
    if (letter === 's') {
      void saveChanges();
    } else if (letter === 'y' || (letter === 'z' && shiftKey)) {
      redoChange();
    } else if (letter === 'z') {
      undoChange();
    } else {
      return false;
    }

    return true;
  }

  const tool = TOOLS[Number(key) - 1];

  if (tool) {
    chooseTool(tool);
  } else if (PAN_KEYS[key]) {
    startPanning();
    panBy([PAN_KEYS[key][0] * KEY_PAN_DISTANCE, PAN_KEYS[key][1] * KEY_PAN_DISTANCE]);
  } else if (letter === 'r') {
    const guest = editor.heldGuest ?? (editor.tool === 'guests' && hoveredTile && findGuestAt(hoveredTile)?.name);

    if (guest) {
      turnGuest(guest);
    } else {
      rotate();
    }
  } else if (key === 'Delete' || key === 'Backspace') {
    removeSelected();
  } else if (key === '[' || key === ']') {
    setBrushSize(editor.brushSize + (key === ']' ? 1 : -1));
  } else if (key === 'Escape') {
    letGo();
  } else {
    return false;
  }

  return true;
}

function handleKey(event: KeyboardEvent): void {
  const isInField = ['INPUT', 'SELECT'].includes((event.target as HTMLElement).tagName);
  const isShortcut = event.ctrlKey || event.metaKey;

  if (!isOpen() || event.key === 'F2') {
    return;
  }

  // The keys of players do nothing now.
  event.stopPropagation();

  if ((!isInField || isShortcut) && useKey(event)) {
    event.preventDefault();
    setTimeout(takeOver);
  }
}

function warnAboutChanges(event: BeforeUnloadEvent): void {
  if (listUnsavedIds().length) {
    event.preventDefault();
  }
}

/** Goes to another public room, to edit that one. */
export function editRoom(id: PlaceId): void {
  letGo();
  goToRoom(PUBLIC_ROOMS.find((publicRoom) => publicRoom.id === id)!.room);
  removeCharacter(player);
  removeAllBubbles();
  hoveredTile = null;
  showData();
  startPanning();
  showPreview();
  updatePanel();
}

let isSetUp = false;

function setUp(): void {
  if (isSetUp) {
    return;
  }

  isSetUp = true;

  // On the stage and before the game gets them, so that the game never has to know about the editor.
  stage.addEventListener('pointerdown', handlePress, { capture: true });
  stage.addEventListener('pointermove', handleMove, { capture: true });
  stage.addEventListener('pointerup', handleRelease, { capture: true });
  stage.addEventListener('click', () => setTimeout(takeOver), { capture: true });
  stage.addEventListener('wheel', handleWheel, { passive: false });
  addEventListener('keydown', handleKey, { capture: true });
  addEventListener('beforeunload', warnAboutChanges);
}

function openEditor(): void {
  setUp();
  stopActivity();
  setMode(null);
  landNow(player);
  clockBefore = { hour: clock.hour, isPaused: clock.isPaused };
  Object.assign(clock, { hour: 12, isPaused: true });
  Object.assign(uiState, { isEditing: true, mode: 'build' });
  stage.classList.add('editing');
  roomCanvas.classList.remove('walk');
  createPanel(stage);
  overlays.add(drawOverlay);
  editRoom((findPublicRoom(room) ?? findPublicRoom(grounds)!).id);
}

/** Goes back to the game, with all changes in it. Those that aren't saved are still there when the editor opens again. */
export function closeEditor(): void {
  letGo();
  overlays.delete(drawOverlay);
  removePanel();
  stage.classList.remove('editing');
  Object.assign(clock, clockBefore);
  uiState.isEditing = false;
  setZoom(null);
  setMode(null);
  placeAt(player, room.shape.door);
  room.characters.push(player);
  paintBackground();
  resizeRoom();
}

export function toggleEditor(): void {
  if (isOpen()) {
    closeEditor();
  } else {
    openEditor();
  }
}
