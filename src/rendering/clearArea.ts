import type { Area } from '../drawing/paint';
import { getElement } from '../ui/elements';
import { view } from './view';

const brand = getElement('brand');
const playBar = getElement('playBar');
const toolbar = getElement('toolbar');

/** The part of the view between what is at the top of the screen and the toolbar, in low-resolution pixels. */
export function getClearArea(): Area {
  const bottoms = [brand, playBar].map(({ offsetTop, offsetHeight }) => offsetTop + offsetHeight);
  const top = Math.max(...bottoms) / view.scale;

  return { left: 0, top, width: view.width, height: toolbar.offsetTop / view.scale - top };
}
