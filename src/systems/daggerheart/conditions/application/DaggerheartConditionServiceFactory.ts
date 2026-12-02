import type { DaggerheartConditionPort } from '@/systems/daggerheart/conditions/domain';
import { DaggerheartConditionService } from './DaggerheartConditionService';

export interface DaggerheartConditionServiceDependencies {
  readonly conditions: DaggerheartConditionPort;
}

export function createDaggerheartConditionService(deps: DaggerheartConditionServiceDependencies): DaggerheartConditionService {
  return new DaggerheartConditionService(deps.conditions);
}
