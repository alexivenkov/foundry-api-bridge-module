import type { DaggerheartResourcePort } from '@/systems/daggerheart/resources/domain';
import { DaggerheartResourceService } from './DaggerheartResourceService';

export interface DaggerheartResourceServiceDependencies {
  readonly resources: DaggerheartResourcePort;
}

export function createDaggerheartResourceService(deps: DaggerheartResourceServiceDependencies): DaggerheartResourceService {
  return new DaggerheartResourceService(deps.resources);
}
