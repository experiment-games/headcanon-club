import type { Sculptor } from '../../drawing/solids';
import type { Point3D, Vector } from '../../types';

// What the lens of a robot in the scrapyard shows: whole pixels, so that a look reads the same from every side.

export type Eye = 'look' | 'glow' | 'swirl' | 'happy' | 'squint' | 'wide';

export const PUPIL = '#1d1b30';
const SHINE = '#ffffff';

/** A picture of five by five pixels around the middle of a lens. A hash is a dark pixel. */
type Picture = string[];

/** A curl that looks like it spins when it is turned a quarter in every frame. */
const SWIRL: Picture = ['.###.', '....#', '.##.#', '.#..#', '..##.'];

/** A closed eye that smiles. */
const SMILE: Picture = ['.....', '.###.', '#...#', '.....', '.....'];

/** An eye that is squeezed shut. */
const SQUEEZE: Picture = ['.....', '.....', '#####', '.....', '.....'];

const BLINK: Picture = ['.....', '.....', '.###.', '.....', '.....'];

function turnQuarter(picture: Picture): Picture {
  return picture.map((_row, y) => Array.from(picture, (_value, x) => picture[picture.length - 1 - x][y]).join(''));
}

const SWIRLS: Picture[] = [SWIRL];

while (SWIRLS.length < 4) {
  SWIRLS.push(turnQuarter(SWIRLS.at(-1)!));
}

export interface EyeState {
  eye: Eye;
  /** Where the pupil is, in pixels from the middle. */
  pupil: Vector;
  frame: number;
  isBlinking: boolean;
}

type MarkPainter = Pick<Sculptor, 'addMark'>;

function addPicture({ addMark }: MarkPainter, face: Point3D, picture: Picture): void {
  picture.forEach((row, y) => {
    [...row].forEach((pixel, x) => {
      if (pixel === '#') {
        addMark(face, 1, 1, PUPIL, [x - 2, y - 2]);
      }
    });
  });
}

/** A dark pupil of a number of pixels wide and high, with a shine in its upper corner. */
function addPupil({ addMark }: MarkPainter, face: Point3D, size: number, [x, y]: Vector): void {
  const start = -Math.floor(size / 2);
  addMark(face, size, size, PUPIL, [x + start, y + start]);
  addMark(face, 1, 1, SHINE, [x + start, y + start]);
}

/** Paints a look on the face of a lens, which has to be the shape that was started last. */
export function addEyeMarks(painter: MarkPainter, face: Point3D, state: EyeState): void {
  const { eye, pupil, frame, isBlinking } = state;

  if (isBlinking && (eye === 'look' || eye === 'wide')) {
    addPicture(painter, face, BLINK);

    return;
  }

  switch (eye) {
    case 'look':
      addPupil(painter, face, 3, pupil);
      break;
    case 'glow':
    case 'wide':
      addPupil(painter, face, 2, pupil);
      break;
    case 'squint':
      addPicture(painter, face, SQUEEZE);
      break;
    case 'swirl':
      addPicture(painter, face, SWIRLS[frame % SWIRLS.length]);
      break;
    case 'happy':
      addPicture(painter, face, SMILE);
      break;
  }
}
