import type { Context2D } from '../types';

/** Icons are square, and drawn as text: one letter per pixel, with a dot for nothing. */
export const ICON_SIZE = 9;

const ICON_COLOURS: Record<string, string> = {
  k: '#1b1730', // ink
  w: '#fffdf6', // white
  a: '#8d96b3', // grey
  r: '#ee5a5a', // red
  y: '#ffc94d', // yellow
  n: '#a8683a', // brown
  t: '#4fd1b8', // teal
  b: '#5ec8ff', // blue
  p: '#f08bb8', // pink
};

const ICONS = {
  coffee: [
    '..a.a....',
    '...a.a...',
    '.........',
    'rrrrrrr..',
    'rnnnnnrr.',
    'rrrrrrr.r',
    'rrrrrrrr.',
    '.rrrrr...',
    'aaaaaaa..',
  ],
  cake: [
    '....r....',
    '...rr....',
    '..wwww...',
    '.wwwwwww.',
    'wwwwwwwww',
    'npnpnpnpn',
    'nnnnnnnnn',
    'wwwwwwwww',
    'nnnnnnnnn',
  ],
  book: [
    '.bbbbbbb.',
    '.bbbbbbb.',
    '.bbyyybb.',
    '.bbyyybb.',
    '.bbbbbbb.',
    '.bbbbbbb.',
    '.bbbbbbb.',
    '.wwwwwww.',
    '.bbbbbbb.',
  ],
  comic: [
    'yyyyyyyyy',
    'yrrrywwwy',
    'yrrrywkwy',
    'yrrrywwwy',
    'yyyyyyyyy',
    'ytttttpty',
    'ytttppppy',
    'ytttttpty',
    'yyyyyyyyy',
  ],
  happy: [
    '..yyyyy..',
    '.yyyyyyy.',
    'yykyyykyy',
    'yykyyykyy',
    'yyyyyyyyy',
    'ykyyyyyky',
    'yykkkkkyy',
    '.yyyyyyy.',
    '..yyyyy..',
  ],
  coin: [
    '..yyyyy..',
    '.yyyyyyy.',
    'yyynnnyyy',
    'yynnyyyyy',
    'yynnyyyyy',
    'yynnyyyyy',
    'yyynnnyyy',
    '.yyyyyyy.',
    '..yyyyy..',
  ],
  asterisk: [
    '...www...',
    '...www...',
    'ww.www.ww',
    'wwwwwwwww',
    '..wwwww..',
    'wwwwwwwww',
    'ww.www.ww',
    '...www...',
    '...www...',
  ],
  check: [
    '.........',
    '.......tt',
    '......ttt',
    'tt...ttt.',
    'ttt.ttt..',
    '.ttttt...',
    '..ttt....',
    '...t.....',
    '.........',
  ],
  plus: [
    '.........',
    '...yyy...',
    '...yyy...',
    '.yyyyyyy.',
    '.yyyyyyy.',
    '.yyyyyyy.',
    '...yyy...',
    '...yyy...',
    '.........',
  ],
  hand: [
    '...y.y...',
    '.y.y.y...',
    '.y.y.y.y.',
    '.y.y.y.y.',
    '.yyyyyyy.',
    'yyyyyyyy.',
    '.yyyyyyy.',
    '..yyyyy..',
    '...yyy...',
  ],
  note: [
    '...pppppp',
    '...pppppp',
    '...p....p',
    '...p....p',
    '...p....p',
    '.ppp..ppp',
    'pppp.pppp',
    'pppp.pppp',
    '.pp...pp.',
  ],
  hammer: [
    '..aaaaa..',
    '.aaaaaaa.',
    'aaaaaaaa.',
    'aa..nn...',
    '....nn...',
    '....nn...',
    '....nn...',
    '....nn...',
    '....nn...',
  ],
  shirt: [
    '.bb...bb.',
    'bbbb.bbbb',
    'bbbbbbbbb',
    'bbbbbbbbb',
    'b.bbbbb.b',
    '..bbbbb..',
    '..bbbbb..',
    '..bbbbb..',
    '..bbbbb..',
  ],
  briefcase: [
    '...aaa...',
    '..a...a..',
    'nnnnnnnnn',
    'nnnnnnnnn',
    'nnnnwnnnn',
    'wwwwwwwww',
    'nnnnwnnnn',
    'nnnnnnnnn',
    'nnnnnnnnn',
  ],
  padlock: [
    '.aaaa....',
    'aa..aa...',
    'a....a...',
    '.....a...',
    '.ttttttt.',
    '.tttkttt.',
    '.tttkttt.',
    '.ttttttt.',
    '.ttttttt.',
  ],
  house: [
    '....r....',
    '...rrr...',
    '..rrrrr..',
    '.rrrrrrr.',
    'rrrrrrrrr',
    '.wwwwwww.',
    '.wbwwnnw.',
    '.wwwwnnw.',
    '.wwwwnnw.',
  ],
  rotate: [
    '...www..w',
    '.ww...w.w',
    '.w.....ww',
    'w....wwww',
    'w........',
    'w.......w',
    '.w.....w.',
    '.ww...ww.',
    '...www...',
  ],
  move: [
    '....w....',
    '...www...',
    '....w....',
    '.w..w..w.',
    'wwwwwwwww',
    '.w..w..w.',
    '....w....',
    '...www...',
    '....w....',
  ],
  remove: [
    '...rrr...',
    'rrrrrrrrr',
    '.........',
    '.rrrrrrr.',
    '.r.r.r.r.',
    '.r.r.r.r.',
    '.r.r.r.r.',
    '.r.r.r.r.',
    '.rrrrrrr.',
  ],
};

export type IconName = keyof typeof ICONS;

export const ICON_NAMES = Object.keys(ICONS) as IconName[];

export function drawIcon(context: Context2D, name: IconName, left: number, top: number): void {
  ICONS[name].forEach((row, y) => {
    [...row].forEach((letter, x) => {
      if (letter !== '.') {
        context.fillStyle = ICON_COLOURS[letter];
        context.fillRect(left + x, top + y, 1, 1);
      }
    });
  });
}

/** Lists what is wrong with an icon's pixels. */
export function findIconProblems(name: IconName): string[] {
  const rows = ICONS[name];
  const wrongRows = rows.filter((row) => row.length !== ICON_SIZE);
  const unknownLetters = [...rows.join('')].filter((letter) => letter !== '.' && !ICON_COLOURS[letter]);

  return [...(rows.length === ICON_SIZE ? [] : [`${rows.length} rows`]), ...wrongRows, ...unknownLetters];
}
