import { pickRandom } from '../random';

// A name is two picked words, because a typed name could be used to share contact details.

const FIRST_NAMES_TEXT = `
  Brave Breezy Clever Cosmic Curious Dizzy Gentle Jolly Lucky Mellow
  Merry Mighty Nimble Quiet Sleepy Snowy Sparkly Speedy Sunny Wandering
`;

const LAST_NAMES_TEXT = `
  Axolotl Badger Bumblebee Capybara Fox Gecko Hedgehog Heron Koala Llama
  Moose Otter Owl Panda Penguin Puffin Rabbit Raccoon Turtle Walrus
`;

export const FIRST_NAMES = FIRST_NAMES_TEXT.trim().split(/\s+/);
export const LAST_NAMES = LAST_NAMES_TEXT.trim().split(/\s+/);

export function createRandomName(): string {
  return `${pickRandom(FIRST_NAMES)} ${pickRandom(LAST_NAMES)}`;
}

export function isValidName(name: unknown): boolean {
  const [firstName, lastName, ...otherWords] = String(name).split(' ');

  return FIRST_NAMES.includes(firstName) && LAST_NAMES.includes(lastName) && otherWords.length === 0;
}
