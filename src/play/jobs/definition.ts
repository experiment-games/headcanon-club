import type { IconName } from '../../drawing/icons';
import type { Character, Room } from '../../types';
import type { Product } from '../carrying';

/** Everything that makes one job different from another. */
export interface JobDefinition {
  id: string;
  name: string;
  icon: IconName;
  /** The public room with all workstations for it. */
  home: Room;
  products: Product[];
  /** Whether customers look for a seat, or stand around while they wait. */
  customersSit: boolean;
  /** How long customers stay after they got what they wanted. */
  staySeconds: number;
  /** What a customer does with what they just got. */
  onServed?: (customer: Character) => void;
}
