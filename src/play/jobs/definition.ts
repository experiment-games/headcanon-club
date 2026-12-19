import type { IconName } from '../../drawing/icons';
import type { Product } from '../carrying';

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
