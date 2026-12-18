import { COLOURS } from '../../drawing/palette';
import type { SolidDefinition } from '../definition';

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
  build({ addBox }, isPlaying, frame) {
    const casing = '#d9503f';
    const screen = isPlaying ? ['#ffc94d', '#ff5fa2', '#5ec8ff'][frame] : '#2a2740';
    addBox(0.18, 0.14, 0, 0.8, 0.86, 26, casing);
    addBox(0.24, 0.2, 26, 0.74, 0.8, 31, casing);
    addBox(0.32, 0.28, 31, 0.66, 0.72, 34, COLOURS.mustard);
    addBox(0.8, 0.24, 12, 0.84, 0.76, 24, screen);
    addBox(0.8, 0.24, 4, 0.84, 0.76, 10, isPlaying ? '#fff3c4' : '#57507f');
  },
} satisfies SolidDefinition;
