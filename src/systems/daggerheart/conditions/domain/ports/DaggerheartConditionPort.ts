import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartSetConditionOutcome } from '../ConditionOutcome';

/** Outbound port for conditions through `DhActor#toggleStatusEffect`. */
export interface DaggerheartConditionPort {
  setCondition(
    target: DaggerheartActorTarget,
    condition: string,
    active: boolean
  ): Promise<DaggerheartSetConditionOutcome>;
}
