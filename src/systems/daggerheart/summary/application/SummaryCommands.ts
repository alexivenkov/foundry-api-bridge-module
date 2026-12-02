import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';

export interface GetActorSummaryCommand {
  readonly target: DaggerheartActorTarget;
}
