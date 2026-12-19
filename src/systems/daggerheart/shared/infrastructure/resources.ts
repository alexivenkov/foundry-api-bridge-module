import type { DaggerheartResourceKey, DaggerheartResourceState } from '@/systems/daggerheart/shared/domain';
import type { FoundryDhActor, FoundryDhResource } from './foundryDaggerheartTypes';

function num(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function sourceOf(actor: FoundryDhActor, key: DaggerheartResourceKey): FoundryDhResource | undefined {
  if (key === 'armor') {
    return actor.type === 'character' ? actor.system.armorScore : undefined;
  }
  return actor.system.resources?.[key];
}

/** A snapshot copied out of the live document, so the "before" state survives the update. */
export function readDaggerheartResources(actor: FoundryDhActor): DaggerheartResourceState {
  const state: { -readonly [K in keyof DaggerheartResourceState]: DaggerheartResourceState[K] } = {};
  for (const key of ['hitPoints', 'stress', 'hope', 'armor'] as const) {
    const source = sourceOf(actor, key);
    if (source !== undefined && typeof source.max === 'number') {
      state[key] = { value: num(source.value), max: num(source.max) };
    }
  }
  return state;
}

export type ExpectedResources = Partial<Record<DaggerheartResourceKey, number>>;

/** `before` plus the signed deltas the system was handed, clamped the way `modifyResource` clamps. */
export function expectedAfter(
  before: DaggerheartResourceState,
  updates: readonly { key: string; value: number }[]
): ExpectedResources {
  const expected: ExpectedResources = {};
  for (const update of updates) {
    const key = update.key as DaggerheartResourceKey;
    const current = before[key];
    if (current === undefined) {
      continue;
    }
    const base = expected[key] ?? current.value;
    expected[key] = Math.max(0, Math.min(current.max, base + update.value));
  }
  return expected;
}

const SETTLE_ATTEMPTS = 40;
const SETTLE_INTERVAL_MS = 25;

function matches(actor: FoundryDhActor, expected: ExpectedResources): boolean {
  const state = readDaggerheartResources(actor);
  return Object.entries(expected).every(([key, value]) => state[key as DaggerheartResourceKey]?.value === value);
}

/**
 * `DhActor#modifyResource` starts its document updates inside a `forEach`
 * without awaiting them, so its promise resolves before the actor changed.
 * This waits (one second at most) until the actor shows the values the call
 * was expected to produce. When another rule changed the outcome the wait
 * simply runs out and the caller reports what the actor really holds.
 */
export async function settleDaggerheartResources(actor: FoundryDhActor, expected: ExpectedResources): Promise<void> {
  for (let attempt = 0; attempt < SETTLE_ATTEMPTS; attempt++) {
    if (matches(actor, expected)) {
      return;
    }
    await new Promise<void>((resolve) => setTimeout(resolve, SETTLE_INTERVAL_MS));
  }
}
