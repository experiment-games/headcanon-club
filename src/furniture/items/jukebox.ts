import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

const CASING = '#d9503f';

/** The colours of the lights while music plays, per frame. */
const LIGHT_COLOURS = ['#ffc94d', '#ff5fa2', '#5ec8ff'];

export default {
  name: 'Jukebox',
  category: 'fun',
  searchWords: 'music song radio party',
  width: 1,
  depth: 1,
  frameCount: 3,
  framesPerSecond: 4,
  getVariant: (_state, { musicOn }) => (musicOn ? 1 : 0),
  interaction: {
    use: ({ room, setMusic }) => setMusic(!room.musicOn),
  },
  onRemove({ room, setMusic }) {
    if (!room.furniture.some(({ type }) => type === 'jukebox')) {
      setMusic(false);
    }
  },
  getLight: (_jukebox, { musicOn }) => (musicOn ? { z: 18, radius: 64, colour: '#ff5fa2', intensity: 0.9 } : null),
  build({ startShape, addBox, addMark }, isPlaying, frame) {
    const getLightColour = (i: number) => (isPlaying ? LIGHT_COLOURS[(frame + i) % LIGHT_COLOURS.length] : '#57507f');
    const light = { isGlowing: Boolean(isPlaying) };

    // Casing, with a round top made of three steps
    startShape();
    addBox(0.16, 0.12, 0, 0.82, 0.88, 3, COLOURS.dark);
    startShape();
    addBox(0.18, 0.14, 3, 0.78, 0.86, 26, CASING);
    addBox(0.18, 0.14, 26, 0.78, 0.86, 31, CASING, { taper: [0, 0.07] });
    addBox(0.18, 0.21, 31, 0.78, 0.79, 34, CASING, { taper: [0, 0.14] });

    // Lights along the front
    startShape();
    addBox(0.78, 0.17, 4, 0.82, 0.25, 26, getLightColour(0), light);
    addBox(0.78, 0.75, 4, 0.82, 0.83, 26, getLightColour(0), light);
    addBox(0.78, 0.17, 26, 0.82, 0.83, 29, getLightColour(1), { ...light, taper: [0, 0.06] });

    // Window with records
    startShape();
    addBox(0.78, 0.29, 15, 0.81, 0.71, 24, isPlaying ? '#fff3c4' : '#8f86b8', light);
    addMark({ x: 0.81, y: 0.5, z: 19.5 }, 4, 4, COLOURS.dark);
    addMark({ x: 0.81, y: 0.5, z: 19.5 }, 2, 2, getLightColour(2));

    // Speaker
    startShape();
    addBox(0.78, 0.29, 4, 0.81, 0.71, 13, COLOURS.dark);

    for (const z of [6, 8.5, 11]) {
      addMark({ x: 0.81, y: 0.5, z }, 5, 1, COLOURS.mustard);
    }

    startShape();
    addBox(0.4, 0.42, 34, 0.6, 0.58, 36, COLOURS.mustard, { bevel: 0.03 });
  },
} satisfies SolidDefinition;
