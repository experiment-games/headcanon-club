import type { IconName } from '../drawing/icons';
import { CATALOGUE } from '../furniture/catalogue';
import { getFootprint } from '../furniture/geometry';
import { createRoomImage } from '../rendering/background';
import type { RoomShape, Vector } from '../types';
import { GUESTHOUSE } from '../world/doors';
import { findPublicRoom, PUBLIC_ROOMS } from '../world/publicRooms';
import { createOwnRoom, getRoomName, isOwnRoom } from '../world/rooms';
import { ROOM_SHAPES } from '../world/roomShapes';
import { createRoom, grounds, ownRooms, room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { enterRoom } from './enterRoom';
import { createMapPicture, getMapPosition } from './mapPicture';
import { fillStylePicker, type Surface } from './stylePicker';

// The panel shows one screen at a time: the map, or the rooms of the player in the guesthouse. A new room goes from its shape to its walls and then its floor. The player
// is inside from the moment that the shape is picked, so that the colours can be seen in the room itself.

type Action = () => void;

/** Everywhere that the map leads to. */
interface Place {
  name: string;
  icon: IconName;
  isCurrent: boolean;
  /** Where its pin is on the grounds, in tiles. */
  position: Vector;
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
  picker.className = 'row large-swatches';
  fillStylePicker(picker, surface);
  showScreen(title, buttonText, onButtonClick, picker);
}

function showShapes(close: Action, isFromMap: boolean): void {
  const showFloors = () => showStyles('Floor', 'floor', 'Done', close);
  const showWalls = () => showStyles('Walls', 'wall', 'Next', showFloors);

  const createShapeCard = (shape: RoomShape) =>
    createCard(createRoomImage(createRoom(shape)), shape.name, () => {
      enterRoom(createOwnRoom(shape));
      showWalls();
    });

  const grid = createCardGrid(Object.values(ROOM_SHAPES).map(createShapeCard));
  showScreen('Pick a shape', 'Back', () => showGuesthouse(close, isFromMap), grid);
}

/** Shows the rooms of the player, and a way to make a new one. It goes back to the map for a player who came from there. */
export function showGuesthouse(close: Action, isFromMap = false): void {
  const roomCards = ownRooms.map((ownRoom) => {
    const card = createCard(createRoomImage(ownRoom), getRoomName(ownRoom), () => {
      enterRoom(ownRoom);
      close();
    });
    setPressed(card, ownRoom === room);

    return card;
  });

  const newRoomCard = createCard(createIcon('plus'), 'New room', () => showShapes(close, isFromMap));
  const goBack = isFromMap ? () => showMap(close) : close;
  showScreen('Guesthouse', isFromMap ? 'Back' : 'Done', goBack, createCardGrid([...roomCards, newRoomCard]));
}

/** The middle of a building on the grounds, or else of the square. */
function getPinPosition(type: string | null): Vector {
  const building = grounds.furniture.find((furniture) => furniture.type === type);
  const { width, depth } = grounds.shape;

  if (!building) {
    return [width / 2, depth / 2];
  }

  const size = getFootprint(CATALOGUE[building.type], building.rotation);

  return [building.x + size.width / 2, building.y + size.depth / 2];
}

function listPlaces(close: Action): Place[] {
  const publicPlaces = PUBLIC_ROOMS.map((publicRoom): Place => ({
    name: publicRoom.name.replace('The ', ''),
    icon: publicRoom.icon,
    isCurrent: findPublicRoom(room) === publicRoom,
    position: getPinPosition(publicRoom.building),
    go() {
      enterRoom(publicRoom.room);
      close();
    },
  }));

  const guesthouse: Place = {
    name: 'Guesthouse',
    icon: 'house',
    isCurrent: isOwnRoom(room),
    position: getPinPosition(GUESTHOUSE),
    go: () => showGuesthouse(close, true),
  };

  return [...publicPlaces, guesthouse];
}

/** Its name is on the card of the place, so screen readers can skip the pin. */
function createPin({ name, icon, isCurrent, position, go }: Place): HTMLElement {
  const { left, top } = getMapPosition(position);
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

/** Shows the grounds, with everything that the player can go to right away. */
export function showMap(close: Action): void {
  const places = listPlaces(close);
  const map = document.createElement('div');
  map.className = 'map';
  map.setAttribute('aria-hidden', 'true');
  map.append(createMapPicture(), ...places.map(createPin));

  const cards = places.map(({ name, icon, isCurrent, go }) => {
    const card = createCard(createIcon(icon), name, go);
    setPressed(card, isCurrent);

    return card;
  });

  const grid = createCardGrid(cards);
  grid.classList.add('places');
  showScreen('Map', 'Done', close, map, grid);
}
