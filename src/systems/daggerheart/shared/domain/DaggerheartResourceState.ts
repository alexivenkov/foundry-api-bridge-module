import type { DaggerheartResourceKey } from './DaggerheartKeys';

export interface DaggerheartResourceValue {
  /** Marked slots for hit points, stress and armor; held Hope for hope. */
  readonly value: number;
  readonly max: number;
}

/** Only the resources the actor has: adversaries have no hope or armor, environments have none. */
export type DaggerheartResourceState = Partial<Record<DaggerheartResourceKey, DaggerheartResourceValue>>;
