import type { DaggerheartActionPort } from '@/systems/daggerheart/actions/domain';
import { DaggerheartActionService } from './DaggerheartActionService';

export interface DaggerheartActionServiceDependencies {
  readonly actions: DaggerheartActionPort;
}

export function createDaggerheartActionService(deps: DaggerheartActionServiceDependencies): DaggerheartActionService {
  return new DaggerheartActionService(deps.actions);
}
