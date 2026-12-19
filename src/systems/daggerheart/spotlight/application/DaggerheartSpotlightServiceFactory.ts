import type { DaggerheartSpotlightPort } from '@/systems/daggerheart/spotlight/domain';
import { DaggerheartSpotlightService } from './DaggerheartSpotlightService';

export interface DaggerheartSpotlightServiceDependencies {
  readonly spotlight: DaggerheartSpotlightPort;
}

export function createDaggerheartSpotlightService(deps: DaggerheartSpotlightServiceDependencies): DaggerheartSpotlightService {
  return new DaggerheartSpotlightService(deps.spotlight);
}
