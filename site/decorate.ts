import { AVATAR_SIZE, getAvatarSprites } from '../src/avatar/avatarSprites';
import { STANDING_STILL, type Stance } from '../src/avatar/posture';
import { wear } from '../src/clothing/wardrobe';
import { getContext } from '../src/drawing/canvas';
import type { IconName } from '../src/drawing/icons';
import type { Look } from '../src/types';
import { createIcon } from '../src/ui/elements';
import './header';
import './languageMenu';
import { sharpenPictures } from './sharpen';

// Draws the people and icons on the pages with the code of the game itself, so that they always look the same.

const FRONT = 1;
const WAVING: Stance = { ...STANDING_STILL, pose: 'wave', blend: 4, frame: 2 };

const LOOKS: Record<string, Look> = {
  dinosaur: {
    body: 1,
    skin: '#8a5a3c',
    hair: '#2b2238',
    style: 4,
    clothes: wear({ dinosaurHoodie: '#6cc873', trousers: '#2f376b' }),
  },
  wizard: {
    body: 3,
    skin: '#f6d7c0',
    hair: '#b5522f',
    style: 1,
    clothes: wear({ wizardHat: '#7b6cf6', robe: '#7b6cf6' }),
  },
  pirate: {
    body: 0,
    skin: '#c98d63',
    hair: '#2b2238',
    style: 0,
    clothes: wear({ pirateHat: '#2a2740', eyePatch: '#2a2740', captainCoat: '#ee5a5a', seaBoots: '#6b4a2f' }),
  },
  cat: {
    body: 2,
    skin: '#5c3a28',
    hair: '#d94f8a',
    style: 3,
    clothes: wear({ catEars: '#e2559a', starJumper: '#4fd1b8', skirt: '#ffc94d' }),
  },
  astronaut: {
    body: 0,
    skin: '#e8b48c',
    hair: '#f4d35e',
    style: 5,
    clothes: wear({ spaceSuit: '#f6efe2', backpack: '#ff7a6b' }),
  },
  butterfly: {
    body: 3,
    skin: '#e8b48c',
    hair: '#3fb8d9',
    style: 1,
    clothes: wear({ butterflyWings: '#e2559a', rainbowJumper: '#ee5a5a', tutu: '#e2559a' }),
  },
  skater: {
    body: 1,
    skin: '#f6d7c0',
    hair: '#f4d35e',
    style: 0,
    clothes: wear({ beanie: '#ee5a5a', hoodie: '#3f7fe0', shorts: '#ee5a5a', trainers: '#ffc94d' }),
  },
  dancer: {
    body: 2,
    skin: '#8a5a3c',
    hair: '#2b2238',
    style: 2,
    clothes: wear({ headphones: '#ffc94d', stripedShirt: '#ee5a5a', trousers: '#3f7fe0' }),
  },
};

/** The part of the sprite of an avatar that has the person in it, with room for a raised hand or a tall hat. */
const PERSON = { top: 2, height: 54 };

function drawPerson(canvas: HTMLCanvasElement): void {
  const { person = '', pose } = canvas.dataset;
  const { body } = getAvatarSprites(LOOKS[person], FRONT, pose === 'wave' ? WAVING : STANDING_STILL);
  canvas.width = AVATAR_SIZE.width;
  canvas.height = PERSON.height;
  getContext(canvas).drawImage(body.canvas, 0, -PERSON.top);
}

/** Draws everything inside an element that asks for a person or an icon. */
export function decorate(parent: ParentNode): void {
  parent.querySelectorAll<HTMLCanvasElement>('canvas[data-person]').forEach(drawPerson);

  for (const place of parent.querySelectorAll<HTMLElement>('[data-icon]')) {
    place.replaceChildren(createIcon(place.dataset.icon as IconName));
  }

  sharpenPictures(parent);
}

decorate(document);
