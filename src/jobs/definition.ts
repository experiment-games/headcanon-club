import type { PropName } from '../avatar/props';
import type { IconName } from '../drawing/icons';

/** Something that customers ask for. It is picked up at a workstation, which is a piece of furniture. */
export interface Product {
  id: string;
  icon: IconName;
  /** What it looks like in someone's hand. */
  prop: PropName;
  /** Key in the furniture catalogue. */
  stationType: string;
  /**
   * How high above the floor the icon of the workstation floats, in pixels. Keep it above the orders of customers who
   * sit in front of it.
   */
  stationHeight: number;
  /** How long it takes to make one. */
  prepareSeconds: number;
}

/** Everything that makes one job different from another. */
export interface JobDefinition {
  id: string;
  name: string;
  icon: IconName;
  products: Product[];
  /** Whether customers look for a seat, or stand around while they wait. */
  customersSit: boolean;
  /** How long customers stay after they got what they wanted. */
  staySeconds: number;
}
