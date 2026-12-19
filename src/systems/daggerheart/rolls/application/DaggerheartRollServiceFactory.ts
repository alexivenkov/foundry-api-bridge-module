import type { DaggerheartRollPort } from '@/systems/daggerheart/rolls/domain';
import { DaggerheartRollService } from './DaggerheartRollService';

export interface DaggerheartRollServiceDependencies {
  readonly rolls: DaggerheartRollPort;
}

export function createDaggerheartRollService(deps: DaggerheartRollServiceDependencies): DaggerheartRollService {
  return new DaggerheartRollService(deps.rolls);
}
