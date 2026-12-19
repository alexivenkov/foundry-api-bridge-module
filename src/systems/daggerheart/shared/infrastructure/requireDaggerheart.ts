import { requireSystem } from '@/systems';
import { ValidationError } from '@/systems/shared/domain/errors';

/** The system line these commands are written against (daggerheart 2.x runs on Foundry 14). */
const SUPPORTED_MAJOR = 2;
const FIRST_SUPPORTED_FOUNDRY = 14;

interface DaggerheartVersionGlobals {
  system?: { version?: string };
  release?: { generation?: number };
}

/**
 * `requireSystem('daggerheart', …)` plus a version check: the system's
 * Foundry 13 line keeps another roll and action API (no `MoveContext`), so it
 * gets a clear refusal instead of a failure deep inside a roll.
 */
export function requireDaggerheart(operation: string): void {
  requireSystem('daggerheart', operation);
  const game = (globalThis as unknown as { game?: DaggerheartVersionGlobals }).game;
  const version = game?.system?.version ?? '';
  const major = Number.parseInt(version, 10);
  const generation = game?.release?.generation;
  if ((Number.isFinite(major) && major !== SUPPORTED_MAJOR) || (generation !== undefined && generation < FIRST_SUPPORTED_FOUNDRY)) {
    throw new ValidationError(
      `${operation} supports daggerheart 2.x on Foundry 14+; this world runs daggerheart ${version || 'unknown'} on Foundry ${String(generation ?? 'unknown')}`
    );
  }
}
