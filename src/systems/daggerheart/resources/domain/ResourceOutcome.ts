import type { DaggerheartResourceKey, DaggerheartResourceState } from '@/systems/daggerheart/shared/domain';

/** Signed changes of the stored values: +1 hit point marks a slot, -1 clears one; +1 hope gains a Hope. */
export type DaggerheartResourceDeltas = Partial<Record<DaggerheartResourceKey, number>>;

export interface DaggerheartModifyResourcesOutcome {
  readonly actorId: string;
  readonly tokenId?: string;
  readonly before: DaggerheartResourceState;
  readonly after: DaggerheartResourceState;
}

export type DaggerheartFearAction = 'get' | 'add' | 'spend' | 'set';

export interface DaggerheartFearOutcome {
  readonly before: number;
  readonly value: number;
  readonly max: number;
}
