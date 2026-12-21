import type { IconName } from '../../drawing/icons';
import type { Character, Furniture, Room } from '../../types';
import type { FlyingProp, Marker } from '../activity';
import type { Product } from '../carrying';

/** For products that take more than one step to make. */
export interface Kitchen {
  /** The workstations that it needs, besides those where products are picked up. */
  stationTypes: string[];
  /** How much longer customers wait than in a job without a kitchen, because making something takes longer. */
  patienceFactor: number;
  /** Starts with everything empty. */
  reset: () => void;
  update: () => void;
  /** Returns false for a piece that isn't a part of it. */
  clickFurniture: (furniture: Furniture) => boolean;
  /** Shows what can be used, and what to do next for a player who is new to this. */
  listMarkers: (wanted: Product[]) => Marker[];
  listFlyingProps: () => FlyingProp[];
}

/** Everything that makes one job different from another. */
export interface JobDefinition {
  id: string;
  name: string;
  icon: IconName;
  /** The public room with all workstations for it. */
  home: Room;
  products: Product[];
  /** Without this, the player gets every product right away at its workstation. */
  kitchen?: Kitchen;
  /** Whether the player has to remember what someone ordered from medium on, or ask again. At very hard, every job does that. */
  hidesOrders?: true;
  /** Whether customers look for a seat, or stand around while they wait. */
  customersSit: boolean;
  /** How long customers stay after they got what they wanted. */
  staySeconds: number;
  /** What a customer does with what they just got. */
  onServed?: (customer: Character) => void;
}
