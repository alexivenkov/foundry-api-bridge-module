import type { DaggerheartAdvantageMode } from './DaggerheartKeys';

export interface DaggerheartDieOutcome {
  readonly faces: number;
  readonly value: number;
}

export interface DaggerheartModifierOutcome {
  readonly label: string;
  readonly value: number;
}

/** How a duality roll came out: equal dice are a critical success. */
export type DaggerheartDualityResult = 'hope' | 'fear' | 'critical';

/**
 * A main roll of the system: a duality roll (characters and companions: the
 * Hope and Fear d12s) or a d20 roll (adversaries and other actors).
 */
export interface DaggerheartRollOutcome {
  readonly kind: 'duality' | 'd20';
  readonly total: number;
  readonly formula: string;
  readonly isCritical: boolean;
  /** Duality rolls only. */
  readonly hope?: DaggerheartDieOutcome;
  readonly fear?: DaggerheartDieOutcome;
  readonly result?: DaggerheartDualityResult;
  /** Duality rolls only: the advantage (added) or disadvantage (subtracted) die. */
  readonly advantageDie?: DaggerheartDieOutcome;
  /** d20 rolls only: the kept d20. */
  readonly d20?: number;
  readonly advantage?: DaggerheartAdvantageMode;
  readonly modifiers: readonly DaggerheartModifierOutcome[];
  readonly difficulty?: number;
  /** Only when the roll had a difficulty or targets. */
  readonly isSuccess?: boolean;
  readonly messageId?: string;
}

/** Options shared by every main roll. */
export interface DaggerheartRollOptions {
  readonly difficulty: number | undefined;
  readonly advantage: DaggerheartAdvantageMode | undefined;
  /** false: the system's Hope/Fear automation and resource spending are skipped for this roll. */
  readonly applyResources: boolean;
  readonly showInChat: boolean;
}
