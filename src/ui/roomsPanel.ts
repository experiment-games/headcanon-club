import { removeAllBubbles } from '../chat/bubbles';
import { createRoomImage } from '../rendering/background';
import { resizeRoom } from '../rendering/renderRoom';
import { saveGame } from '../save';
import type { Room, RoomShape } from '../types';
import { createOwnRoom, getRoomName, goToRoom, listRooms } from '../world/rooms';
import { ROOM_SHAPES } from '../world/roomShapes';
import { createRoom, room } from '../world/state';
import { createIcon, getElement, setPressed } from './elements';
import { fillStylePicker, type Surface } from './stylePicker';
import { uiState } from './uiState';

// The panel shows one screen at a time. A new room goes from its shape to its walls and then its floor. The player
// is inside from the moment that the shape is picked, so that the colours can be seen in the room itself.

type Action = () => void;

const roomsTitle = getElement('roomsTitle');
const roomsButton = getElement('roomsPanelButton');
const roomsScreen = getElement('roomsScreen');

function showScreen(title: string, buttonText: string, onButtonClick: Action, content: HTMLElement): void {
  roomsTitle.textContent = title;
  roomsButton.textContent = buttonText;
  roomsButton.onclick = onButtonClick;
  roomsScreen.replaceChildren(content);
}

function enterRoom(newRoom: Room): void {
  goToRoom(newRoom);
  removeAllBubbles();
  Object.assign(uiState, { hoveredTile: null, hoveredWallPoint: null, hoveredItem: null });
  getElement('hint').style.opacity = '0';
  resizeRoom();
  saveGame();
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

function showShapes(close: Action): void {
  const showFloors = () => showStyles('Floor', 'floor', 'Done', close);
  const showWalls = () => showStyles('Walls', 'wall', 'Next', showFloors);

  const createShapeCard = (shape: RoomShape) =>
    createCard(createRoomImage(createRoom(shape)), shape.name, () => {
      enterRoom(createOwnRoom(shape));
      showWalls();
    });

  const grid = createCardGrid(Object.values(ROOM_SHAPES).map(createShapeCard));
  showScreen('Pick a shape', 'Back', () => showRooms(close), grid);
}

/** Shows all rooms that the player can go to, and a way to make a new one. */
export function showRooms(close: Action): void {
  const roomCards = listRooms().map((listedRoom) => {
    const card = createCard(createRoomImage(listedRoom), getRoomName(listedRoom), () => {
      enterRoom(listedRoom);
      close();
    });
    setPressed(card, listedRoom === room);

    return card;
  });

  const newRoomCard = createCard(createIcon('plus'), 'New room', () => showShapes(close));
  showScreen('Rooms', 'Done', close, createCardGrid([...roomCards, newRoomCard]));
}
