export const LOOK_COLOURS = {
  skin: [
    { name: 'Light', colour: '#f6d7c0' },
    { name: 'Beige', colour: '#e8b48c' },
    { name: 'Tan', colour: '#c98d63' },
    { name: 'Brown', colour: '#8a5a3c' },
    { name: 'Dark brown', colour: '#5c3a28' },
  ],
  hair: [
    { name: 'Black', colour: '#2b2238' },
    { name: 'Brown', colour: '#3b2a1f' },
    { name: 'Red', colour: '#b5522f' },
    { name: 'Blond', colour: '#f4d35e' },
    { name: 'Pink', colour: '#d94f8a' },
    { name: 'Blue', colour: '#3fb8d9' },
    { name: 'Silver', colour: '#e9e6f2' },
  ],
};

/** Saved looks store the index of the style, so only add new ones at the end. */
export const HAIR_STYLES = ['Short', 'Long', 'Mohawk', 'Bun', 'Curls', 'Buzzcut', 'Shaven', 'Bald'] as const;
