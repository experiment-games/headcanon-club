import { texts } from '../languages/texts';

export const LOOK_COLOURS = {
  skin: [
    { name: texts.skinColours.light, colour: '#f6d7c0' },
    { name: texts.skinColours.beige, colour: '#e8b48c' },
    { name: texts.skinColours.tan, colour: '#c98d63' },
    { name: texts.skinColours.brown, colour: '#8a5a3c' },
    { name: texts.skinColours.darkBrown, colour: '#5c3a28' },
  ],
  hair: [
    { name: texts.hairColours.black, colour: '#2b2238' },
    { name: texts.hairColours.brown, colour: '#3b2a1f' },
    { name: texts.hairColours.red, colour: '#b5522f' },
    { name: texts.hairColours.blond, colour: '#f4d35e' },
    { name: texts.hairColours.pink, colour: '#d94f8a' },
    { name: texts.hairColours.blue, colour: '#3fb8d9' },
    { name: texts.hairColours.silver, colour: '#e9e6f2' },
  ],
};

/** Saved looks store the index of the style, so only add new ones at the end. */
export const HAIR_STYLES = ['short', 'long', 'mohawk', 'bun', 'curls', 'buzzcut', 'shaven', 'bald'] as const;
