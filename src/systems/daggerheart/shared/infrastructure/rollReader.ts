import { RollResolutionError } from '@/systems/shared/domain/errors';
import type {
  DaggerheartAdvantageMode,
  DaggerheartDieOutcome,
  DaggerheartModifierOutcome,
  DaggerheartRollOutcome
} from '@/systems/daggerheart/shared/domain';
import type { FoundryDhDie, FoundryDhMoveContext, FoundryDhRoll } from './foundryDaggerheartTypes';

export const ROLL_CANCELLED = 'Roll was cancelled (a module hook refused it or the system could not build it)';

/** `D20Roll.ADV_MODE` of the system. */
export const ADVANTAGE_MODE: Record<DaggerheartAdvantageMode, number> = { advantage: 1, disadvantage: -1 };

function dieOf(die: FoundryDhDie | null | undefined): DaggerheartDieOutcome | undefined {
  if (!die || typeof die.total !== 'number') {
    return undefined;
  }
  return { faces: typeof die.faces === 'number' ? die.faces : 0, value: die.total };
}

function modifiersOf(context: FoundryDhMoveContext): DaggerheartModifierOutcome[] {
  return (context.roll?.modifiers ?? [])
    .filter((modifier) => typeof modifier.value === 'number')
    .map((modifier) => ({ label: modifier.label ?? '', value: modifier.value ?? 0 }));
}

function dualityPart(roll: FoundryDhRoll): Partial<DaggerheartRollOutcome> | undefined {
  const hope = dieOf(roll.dHope);
  const fear = dieOf(roll.dFear);
  if (hope === undefined || fear === undefined) {
    return undefined;
  }
  const advantage = dieOf(roll.dAdvantage);
  const disadvantage = dieOf(roll.dDisadvantage);
  const isCritical = roll.isCritical === true;
  return {
    kind: 'duality',
    hope,
    fear,
    result: isCritical ? 'critical' : roll.withFear === true ? 'fear' : 'hope',
    ...(advantage !== undefined ? { advantageDie: advantage, advantage: 'advantage' as const } : {}),
    ...(disadvantage !== undefined ? { advantageDie: disadvantage, advantage: 'disadvantage' as const } : {})
  };
}

/**
 * Reads the `MoveContext` a roll answered. A duality roll is recognised by its
 * Hope and Fear dice; anything else is the adversary d20. `requested` is the
 * advantage mode the caller asked for: a d20 roll keeps one die of two and
 * does not say which mode produced it.
 */
export function readRollContext(
  context: FoundryDhMoveContext | undefined | null,
  requested?: DaggerheartAdvantageMode
): DaggerheartRollOutcome {
  if (!context) {
    throw new RollResolutionError(ROLL_CANCELLED);
  }
  const roll = context.evaluated;
  if (!roll || typeof roll.total !== 'number') {
    throw new RollResolutionError('The system answered no evaluated roll');
  }
  const duality = dualityPart(roll);
  const d20 = duality === undefined ? dieOf(roll.d20) : undefined;
  const difficulty = context.roll?.difficulty;
  const success = context.roll?.success;
  const messageId = context.message?.id;
  return {
    kind: 'd20',
    total: roll.total,
    formula: roll.formula ?? '',
    isCritical: roll.isCritical === true,
    ...(d20 !== undefined ? { d20: d20.value } : {}),
    ...(duality === undefined && requested !== undefined ? { advantage: requested } : {}),
    ...duality,
    modifiers: modifiersOf(context),
    ...(typeof difficulty === 'number' ? { difficulty } : {}),
    ...(typeof success === 'boolean' ? { isSuccess: success } : {}),
    ...(typeof messageId === 'string' ? { messageId } : {})
  };
}
