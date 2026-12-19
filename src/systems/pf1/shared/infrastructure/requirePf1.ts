import { requireSystem } from '@/systems';
import { ValidationError } from '@/systems/shared/domain/errors';

/** The newest pf1 line these commands are written against: 11.x (Foundry 12–13) and 12.x (Foundry 14). */
const SUPPORTED_MAJOR = 12;

interface Pf1VersionGlobals {
  system?: { version?: string };
}

function pf1Major(): number {
  const game = (globalThis as unknown as { game?: Pf1VersionGlobals }).game;
  return Number.parseInt(game?.system?.version ?? '', 10);
}

/**
 * `requireSystem('pf1', …)` plus a version check, so a world on a pf1 line
 * newer than the ones these gateways read gets a clear refusal instead of a
 * confusing failure deep inside a roll.
 */
export function requirePf1(operation: string): void {
  requireSystem('pf1', operation);
  const major = pf1Major();
  if (Number.isFinite(major) && major > SUPPORTED_MAJOR) {
    const version = (globalThis as unknown as { game?: Pf1VersionGlobals }).game?.system?.version ?? '';
    throw new ValidationError(`${operation} supports pf1 11.x and 12.x; this world runs pf1 ${version}`);
  }
}

/**
 * pf1 12 renamed the `rollMode` option `messageMode`. `pf1.const.messageMode`
 * only exists from pf1 12 on, which also catches development builds that
 * still report 11.x; the version string covers a world without the global.
 */
export function isPf1V12(): boolean {
  const pf1 = (globalThis as unknown as { pf1?: { const?: { messageMode?: unknown } } }).pf1;
  if (pf1?.const?.messageMode !== undefined) {
    return true;
  }
  const major = pf1Major();
  return Number.isFinite(major) && major >= 12;
}

const MESSAGE_MODES: Record<string, string> = {
  publicroll: 'public',
  gmroll: 'gm',
  blindroll: 'blind',
  selfroll: 'self'
};

/**
 * The roll-mode option in the shape the running pf1 reads: `rollMode` on 11.x,
 * `messageMode` on 12.x, whose `d20Roll` drops `rollMode` without mapping it.
 */
export function rollModeOption(rollMode: string): { rollMode: string } | { messageMode: string } {
  return isPf1V12() ? { messageMode: MESSAGE_MODES[rollMode] ?? rollMode } : { rollMode };
}
