import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';

export interface SetConditionCommand {
  readonly target: DaggerheartActorTarget;
  readonly condition: string;
  readonly active: boolean;
}
