export const LOOK_COLOURS = {
  skin: ['#f6d7c0', '#e8b48c', '#c98d63', '#8a5a3c', '#5c3a28'],
  hair: ['#2b2238', '#3b2a1f', '#b5522f', '#f4d35e', '#d94f8a', '#3fb8d9', '#e9e6f2'],
  shirt: ['#3f7fe0', '#ff7a6b', '#4fd1b8', '#ffc94d', '#7b6cf6', '#f6efe2', '#2a2740', '#e2559a'],
  pants: ['#2a2740', '#2f376b', '#4a3b6b', '#6b4a2f', '#8d96b3', '#1f5c57'],
};

export type LookColour = keyof typeof LOOK_COLOURS;

export const LOOK_COLOUR_KEYS = Object.keys(LOOK_COLOURS) as LookColour[];

/** Saved looks store the index of the style, so only add new ones at the end. */
export const HAIR_STYLES = ['Short', 'Long', 'Mohawk', 'Beanie', 'Bun', 'Curls'] as const;
