import { CATALOGUE } from '../furniture/catalogue';
import { getInitialState } from '../furniture/states';
import { paintBackground } from '../rendering/background';
import { panBy, startPanning } from '../rendering/camera';
import { resizeRoom } from '../rendering/renderRoom';
import { view } from '../rendering/view';
import { projectPoint } from '../drawing/pixels';
import type { Point } from '../types';
import { uiState } from '../ui/uiState';
import { placeAt } from '../world/characters';
import { getPlaceData, type PlaceData, type PlaceId } from '../world/places';
import { findPublicRoom, type PublicRoom } from '../world/publicRooms';
import { createFurniture, rebuildTileMaps } from '../world/room';
import { layPublicWires } from '../wires/wires';
import { createShape } from '../world/roomShapes';
import { room } from '../world/state';

// Keeps what a developer changed in every public room, until it is saved. The room itself always shows the last change.

interface Version {
  data: PlaceData;
  /** How far everything has moved since the editor was opened, so that the view can stay where it is. */
  offset: Point;
}

interface Draft {
  current: Version;
  past: Version[];
  future: Version[];
  savedText: string;
}

const HISTORY_LENGTH = 200;

const drafts = new Map<PlaceId, Draft>();

/**
 * The order of the furniture by id, because moving a piece takes it out of the room and puts it back at the end. Also the
 * state of each piece, because the player can change that.
 */
let furnitureOrder = new Map<number, { index: number; state: number }>();

function getPublicRoom(): PublicRoom {
  const publicRoom = findPublicRoom(room);

  if (!publicRoom) {
    throw new Error('Only public rooms can be edited.');
  }

  return publicRoom;
}

function getDraft(): Draft {
  const { id } = getPublicRoom();
  let draft = drafts.get(id);

  if (!draft) {
    const data = getPlaceData(id);
    draft = { current: { data, offset: { x: 0, y: 0 } }, past: [], future: [], savedText: JSON.stringify(data) };
    drafts.set(id, draft);
  }

  return draft;
}

export function getData(): PlaceData {
  return getDraft().current.data;
}

export function canUndo(): boolean {
  return getDraft().past.length > 0;
}

export function canRedo(): boolean {
  return getDraft().future.length > 0;
}

function isUnsaved({ current, savedText }: Draft): boolean {
  return JSON.stringify(current.data) !== savedText;
}

/** The rooms with changes that are not in their files yet. */
export function listUnsavedIds(): PlaceId[] {
  return [...drafts].filter(([, draft]) => isUnsaved(draft)).map(([id]) => id);
}

function rememberFurnitureOrder(): void {
  furnitureOrder = new Map(room.furniture.map(({ id, state }, i) => [id, { index: i, state }]));
}

/** Makes the room look like its data, with every guest where they start. */
export function showData(): void {
  const { data } = getDraft().current;
  const publicRoom = getPublicRoom();
  uiState.selectedFurniture = null;
  uiState.placement = null;
  publicRoom.furniture = data.furniture;
  Object.assign(room, {
    shape: createShape(publicRoom.id, data),
    floor: data.floor,
    wall: data.wall,
    furniture: data.furniture.map((placement) => createFurniture(placement)),
  });
  rebuildTileMaps();
  layPublicWires(room);
  rememberFurnitureOrder();

  for (const [name, x, y, facing] of data.guests) {
    const guest = room.characters.find((character) => character.name === name);

    if (guest) {
      placeAt(guest, { x, y }, facing);
    }
  }

  paintBackground();
  resizeRoom();
}

/** Shows another version, without moving the view over the ground. */
function showVersion(previous: Version, next: Version): void {
  showData();
  const [x, y] = projectPoint([0, 0], next.offset.x - previous.offset.x, next.offset.y - previous.offset.y);

  if (x || y) {
    startPanning();
    panBy([-x * view.scale, -y * view.scale]);
  }
}

function remember(data: PlaceData, shift: Point): void {
  const draft = getDraft();
  const { offset } = draft.current;
  draft.past = [...draft.past, draft.current].slice(-HISTORY_LENGTH);
  draft.future = [];
  draft.current = { data, offset: { x: offset.x + shift.x, y: offset.y + shift.y } };
}

/** Changes the room. */
export function change(data: PlaceData, shift: Point = { x: 0, y: 0 }): void {
  const draft = getDraft();
  const previous = draft.current;

  if (JSON.stringify(previous.data) !== JSON.stringify(data)) {
    remember(data, shift);
    showVersion(previous, draft.current);
  }
}

/** Takes over what was done to the furniture in the room itself, if anything was. */
export function takeOverFurniture(): void {
  // A piece that is being moved is not in the room for a while.
  if (uiState.placement?.movedFurniture) {
    return;
  }

  const getOrder = (id: number) => furnitureOrder.get(id)?.index ?? Infinity;
  room.furniture.sort((first, second) => {
    const difference = getOrder(first.id) - getOrder(second.id);

    return Number.isNaN(difference) ? 0 : difference;
  });

  for (const piece of room.furniture) {
    piece.state = furnitureOrder.get(piece.id)?.state ?? getInitialState(CATALOGUE[piece.type]);
  }

  const { data } = getDraft().current;
  const furniture = room.furniture.map(({ type, x, y, rotation, state }): PlaceData['furniture'][number] =>
    state === getInitialState(CATALOGUE[type]) ? [type, x, y, rotation] : [type, x, y, rotation, state],
  );

  if (JSON.stringify(furniture) !== JSON.stringify(data.furniture)) {
    remember({ ...data, furniture }, { x: 0, y: 0 });
    getPublicRoom().furniture = furniture;
    rememberFurnitureOrder();
  }
}

function travelInTime(from: 'past' | 'future', to: 'past' | 'future'): void {
  const draft = getDraft();
  const version = draft[from].pop();

  if (version) {
    const previous = draft.current;
    draft[to].push(previous);
    draft.current = version;
    showVersion(previous, version);
  }
}

export function undo(): void {
  travelInTime('past', 'future');
}

export function redo(): void {
  travelInTime('future', 'past');
}

/** Writes all changed rooms to their files, through the development server. */
export async function save(): Promise<void> {
  for (const id of listUnsavedIds()) {
    const draft = drafts.get(id)!;
    const text = JSON.stringify(draft.current.data);
    const response = await fetch(`/__places/${id}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: text,
    });

    if (!response.ok) {
      throw new Error(`${draft.current.data.name} is not saved: ${await response.text()}`);
    }

    draft.savedText = text;
  }
}
