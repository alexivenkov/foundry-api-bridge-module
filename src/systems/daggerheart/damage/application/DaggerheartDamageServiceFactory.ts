import type { DaggerheartDamagePort } from '@/systems/daggerheart/damage/domain';
import { DaggerheartDamageService } from './DaggerheartDamageService';

export interface DaggerheartDamageServiceDependencies {
  readonly damage: DaggerheartDamagePort;
}

export function createDaggerheartDamageService(deps: DaggerheartDamageServiceDependencies): DaggerheartDamageService {
  return new DaggerheartDamageService(deps.damage);
}
