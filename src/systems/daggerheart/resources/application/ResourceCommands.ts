import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { DaggerheartFearAction, DaggerheartResourceDeltas } from '@/systems/daggerheart/resources/domain';

export interface ModifyResourcesCommand {
  readonly target: DaggerheartActorTarget;
  readonly deltas: DaggerheartResourceDeltas;
}

export interface FearCommand {
  readonly action: DaggerheartFearAction;
  /** 0 for `get`. */
  readonly amount: number;
}
