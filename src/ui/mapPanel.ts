import type { IconName } from '../drawing/icons';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { listActivities } from '../play/activityList';
import { GROUNDS_LANDMARK } from '../rendering/journeyPath';
import { createRoomPicture } from '../rendering/roomPicture';
import type { Room, RoomShape, Vector } from '../types';
import { getExit, getPlaceOutside, GUESTHOUSE } from '../world/doors';
import { findPublicRoom, listOpenRooms, type PublicRoom } from '../world/publicRooms';
import { createOwnRoom, getRoomName, isOwnRoom } from '../world/rooms';
import { ROOM_SHAPES } from '../world/roomShapes';
import { createRoom, ownRooms, room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { enterRoom } from './enterRoom';
import { createMapPicture, getPinPositions, type MapPosition } from './mapPicture';
import { openParentScreen } from './parentScreen';
import { fillStylePicker, type Surface } from './stylePicker';

// The panel shows one screen at a time: the map, or the rooms of the player in the guesthouse. A new room goes from its
// shape to its walls and then its floor. The player is inside from the moment that the shape is picked, so that the
// colours can be seen in the room itself.

type Action = () => void;

/** Everywhere that the map leads to. */
interface Place {
  name: string;
  icon: IconName;
  isCurrent: boolean;
  /** Where its pin is on the map, in tiles. Null for a place that is somewhere else. */
  position: Vector | null;
  go: Action;
}

const mapTitle = getElement('mapTitle');
const mapPanelButton = getElement('mapPanelButton');
const mapScreen = getElement('mapScreen');

function showScreen(title: string, buttonText: string, onButtonClick: Action, ...content: HTMLElement[]): void {
  mapTitle.textContent = title;
  mapPanelButton.textContent = buttonText;
  mapPanelButton.onclick = onButtonClick;
  mapScreen.replaceChildren(...content);
  mapScreen.scrollTop = 0;
}

function createCard(picture: HTMLElement, name: string, onClick: Action): HTMLElement {
  const label = document.createElement('b');
  label.textContent = name;

  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'choice-card';
  card.append(picture, label);
  card.onclick = onClick;

  return card;
}

function createCardGrid(cards: HTMLElement[]): HTMLElement {
  const grid = document.createElement('div');
  grid.className = 'choice-grid';
  grid.append(...cards);

  return grid;
}

function showStyles(title: string, surface: Surface, buttonText: string, onButtonClick: Action): void {
  const picker = document.createElement('div');
  picker.className = 'swatches';
  fillStylePicker(picker, surface);
  showScreen(title, buttonText, onButtonClick, picker);
}

function showShapes(close: Action, isFromMap: boolean): void {
  const showFloors = () => showStyles('Floor', 'floor', 'Done', close);
  const showWalls = () => showStyles('Walls', 'wall', 'Next', showFloors);

  const createShapeCard = (shape: RoomShape) =>
    createCard(createRoomPicture(createRoom(shape)), shape.name, () => {
      enterRoom(createOwnRoom(shape));
      showWalls();
    });

  const grid = createCardGrid(Object.values(ROOM_SHAPES).map(createShapeCard));
  showScreen('Pick a shape', 'Back', () => showGuesthouse(close, isFromMap), grid);
}

/** Shows what can be played in a room, as it is furnished now. */
function createActivityIcons(playRoom: Room): HTMLElement {
  const icons = document.createElement('span');
  icons.className = 'room-activities';

  for (const { name, icon, hasFurnitureFor } of listActivities()) {
    if (hasFurnitureFor?.(playRoom)) {
      const label = document.createElement('span');
      label.title = name;
      label.setAttribute('role', 'img');
      label.setAttribute('aria-label', name);
      label.append(createIcon(icon));
      icons.append(label);
    }
  }

  return icons;
}

/** Shows the rooms of the player, and a way to make a new one. It goes back to the map for a player who came from there. */
export function showGuesthouse(close: Action, isFromMap = false): void {
  const roomCards = ownRooms.map((ownRoom) => {
    const card = createCard(createRoomPicture(ownRoom), getRoomName(ownRoom), () => {
      enterRoom(ownRoom);
      close();
    });
    card.append(createActivityIcons(ownRoom));
    setPressed(card, ownRoom === room);

    return card;
  });

  const newRoomCard = createCard(createIcon('plus'), 'New room', () => showShapes(close, isFromMap));
  const goBack = isFromMap ? () => showMap(close) : close;
  showScreen('My rooms', isFromMap ? 'Back' : 'Done', goBack, createCardGrid([...roomCards, newRoomCard]));
}

/** The middle of a building or gate on the map. Null if it stands somewhere else. */
function findMiddle(mapRoom: Room, type: string | null): Vector | null {
  const building = mapRoom.furniture.find((furniture) => furniture.type === type);

  if (!building) {
    return null;
  }

  const size = getFootprint(CATALOGUE[building.type], building.rotation);

  return [building.x + size.width / 2, building.y + size.depth / 2];
}

/**
 * Where a public room is on the map. The place that the map shows is at its fountain, or in the middle if it has none. The
 * place that its gate leads back to is at that gate.
 */
function getPinPosition(mapRoom: Room, { room: publicRoom, building }: PublicRoom): Vector | null {
  if (publicRoom === mapRoom) {
    return findMiddle(mapRoom, GROUNDS_LANDMARK) ?? [mapRoom.shape.width / 2, mapRoom.shape.depth / 2];
  }

  const gate = findPublicRoom(mapRoom)?.building ?? null;

  return findMiddle(mapRoom, gate && getExit(mapRoom).room === publicRoom ? gate : building);
}

function listPublicPlaces(close: Action, mapRoom: Room): Place[] {
  return listOpenRooms().map((publicRoom): Place => ({
    name: publicRoom.name.replace('The ', ''),
    icon: publicRoom.icon,
    isCurrent: findPublicRoom(room) === publicRoom,
    position: getPinPosition(mapRoom, publicRoom),
    go() {
      enterRoom(publicRoom.room);
      close();
    },
  }));
}

/** The guesthouse, named after what the player has there. */
function createOwnRoomsPlace(close: Action, mapRoom: Room): Place {
  return {
    name: 'My rooms',
    icon: 'house',
    isCurrent: isOwnRoom(room),
    position: findMiddle(mapRoom, GUESTHOUSE),
    go: () => showGuesthouse(close, true),
  };
}

/** Its name is on the card of the place, so screen readers can skip the pin. */
function createPin({ name, icon, isCurrent, go }: Place, { left, top }: MapPosition): HTMLElement {
  const pin = document.createElement('button');
  pin.type = 'button';
  pin.className = 'map-pin';
  pin.title = name;
  pin.tabIndex = -1;
  pin.style.left = `${left * 100}%`;
  pin.style.top = `${top * 100}%`;
  pin.append(createIcon(icon));
  pin.onclick = go;
  setPressed(pin, isCurrent);

  return pin;
}

function createPlaceCard({ name, icon, isCurrent, go }: Place): HTMLElement {
  const card = createCard(createIcon(icon), name, go);
  setPressed(card, isCurrent);

  return card;
}

/** A wide card, because it stands apart from the places that everyone shares. */
function createOwnRoomsCard(place: Place): HTMLElement {
  const card = createPlaceCard(place);
  card.classList.add('own-rooms');

  return card;
}

function createHeading(text: string): HTMLElement {
  const heading = document.createElement('h3');
  heading.textContent = text;

  return heading;
}

/** The way to what parents choose. It is at the very end, because players don't need it. */
function createParentsButton(): HTMLElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'button parents-button';
  button.textContent = 'For parents';
  button.onclick = () => openParentScreen();

  return button;
}

/** Shows the place outside where the player is, and everything that they can go to right away. */
export function showMap(close: Action): void {
  const mapRoom = getPlaceOutside(room);
  const publicPlaces = listPublicPlaces(close, mapRoom);
  const ownRoomsPlace = createOwnRoomsPlace(close, mapRoom);
  const map = document.createElement('div');
  map.className = 'map';
  map.setAttribute('aria-hidden', 'true');
  const pinnedPlaces = [...publicPlaces, ownRoomsPlace].filter(({ position }) => position);
  const pinPositions = getPinPositions(
    mapRoom.shape,
    pinnedPlaces.map(({ position }) => position!),
  );
  const pins = pinnedPlaces.map((place, i) => createPin(place, pinPositions[i]));
  map.append(createMapPicture(mapRoom.shape), ...pins);

  const grid = createCardGrid(publicPlaces.map(createPlaceCard));
  grid.classList.add('places');
  const ownRoomsCard = createOwnRoomsCard(ownRoomsPlace);
  const places = document.createElement('div');
  places.className = 'map-places';
  places.append(map, createHeading('Guesthouse'), ownRoomsCard, createHeading('Club'), grid);
  showScreen(getRoomName(mapRoom), 'Done', close, places, createParentsButton());
}
