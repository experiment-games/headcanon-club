import { createSpriteCanvas } from '../drawing/canvas';
import { fillPolygon, projectPoint } from '../drawing/pixels';
import { CATALOGUE } from '../furniture/catalogue';
import { listShadowOutlines } from '../furniture/shadowShape';
import { getVariant } from '../furniture/states';
import { getFurnitureLift, listShownPieces } from '../magic/enchantments';
import type { Context2D, Furniture } from '../types';
import { room } from '../world/state';
import { getSurroundings } from './surroundings';
import { toScreen } from './view';

const COLOUR = '#140e32';
const ALPHA = 0.3;

/** How high a piece has to be for its whole shadow, in pixels. Below that, the shadow is lighter. */
const FULL_HEIGHT = 8;

interface Shadow {
  canvas: HTMLCanvasElement;
  /** Where the back corner of the piece is on the canvas. */
  originX: number;
  originY: number;
}

const shadowCache = new Map<string, Shadow | null>();

/** All parts are drawn in one solid colour, or they would be darker where they overlap. */
function createShadow({ type, rotation }: Furniture, variant: number): Shadow | null {
  const definition = CATALOGUE[type];

  if (definition.isFlat || definition.isOnWall) {
    return null;
  }

  const outlines = listShadowOutlines(definition, rotation, variant).map((outline) =>
    outline.map(([x, y]) => projectPoint([0, 0], x, y)),
  );
  const points = outlines.flat();
  const left = Math.floor(Math.min(...points.map(([x]) => x)));
  const right = Math.ceil(Math.max(...points.map(([x]) => x)));
  const top = Math.floor(Math.min(...points.map(([, y]) => y)));
  const bottom = Math.ceil(Math.max(...points.map(([, y]) => y)));
  const { canvas, context } = createSpriteCanvas(right - left, bottom - top);

  for (const outline of outlines) {
    fillPolygon(
      context,
      outline.map(([x, y]) => [x - left, y - top]),
      COLOUR,
    );
  }

  return { canvas, originX: -left, originY: -top };
}

function getShadow(piece: Furniture): Shadow | null {
  const { type, rotation, state } = piece;
  const variant = getVariant(CATALOGUE[type], state, getSurroundings());
  const key = [type, rotation, variant].join('|');
  let shadow = shadowCache.get(key);

  if (shadow === undefined) {
    shadow = createShadow(piece, variant);
    shadowCache.set(key, shadow);
  }

  return shadow;
}

/** Draws a shadow on the floor under every piece that is in the air, in the shape of what it looks like now. */
export function drawFloatingShadows(context: Context2D): void {
  for (const furniture of room.furniture) {
    const lift = getFurnitureLift(furniture);

    for (const piece of lift ? listShownPieces(furniture) : []) {
      const shadow = getShadow(piece);

      if (shadow) {
        const [x, y] = toScreen(piece.x, piece.y);
        context.globalAlpha = ALPHA * Math.min(1, lift / FULL_HEIGHT);
        context.drawImage(shadow.canvas, x - shadow.originX, y - shadow.originY);
        context.globalAlpha = 1;
      }
    }
  }
}
