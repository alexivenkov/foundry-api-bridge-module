import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartUseActionOutcome, UseActionRequest } from '../UseActionOutcome';

/** Outbound port for using an item's or actor's action through `DHBaseAction#use`. */
export interface DaggerheartActionPort {
  useAction(target: DaggerheartActorTarget, request: UseActionRequest): Promise<DaggerheartUseActionOutcome>;
}
