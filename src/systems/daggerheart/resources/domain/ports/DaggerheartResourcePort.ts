import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type {
  DaggerheartFearAction,
  DaggerheartFearOutcome,
  DaggerheartModifyResourcesOutcome,
  DaggerheartResourceDeltas
} from '../ResourceOutcome';

/** Outbound port for actor resources (`DhActor#modifyResource`) and the GM's Fear pool. */
export interface DaggerheartResourcePort {
  modifyResources(
    target: DaggerheartActorTarget,
    deltas: DaggerheartResourceDeltas
  ): Promise<DaggerheartModifyResourcesOutcome>;
  fear(action: DaggerheartFearAction, amount: number): Promise<DaggerheartFearOutcome>;
}
