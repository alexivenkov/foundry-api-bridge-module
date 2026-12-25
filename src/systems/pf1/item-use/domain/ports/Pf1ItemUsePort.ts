import type { Pf1ActorTarget } from '@/systems/pf1/shared/domain';
import type { Pf1UseItemOutcome } from '../UseItemOutcome';

/**
 * Combat toggles of the system's attack dialog (`UseOptions` of pf1 11.x and 12.x).
 * Left out on purpose: `held` (pf1 11 never reads it in `ActionUse`; pf1 12 does
 * and throws for a value it does not know) and `haste` / `rapidShot` / `manyshot`,
 * whose extra attacks only the attack dialog adds on pf1 11
 * (`AttackDialog#_toggleExtraAttack`); without it Rapid Shot would apply its -2
 * with no extra attack. Verified live on pf1 11.11. pf1 12 adds them without the
 * dialog (`ActionUse#_updateExtraAttacksFromConfig`), so they could be offered
 * there later; it also switches them, Power Attack and Deadly Aim on by itself
 * for an actor that carries the matching change flag, unless the toggle says no.
 */
export interface Pf1UseToggles {
  /** Power Attack, and Deadly Aim on a ranged attack. */
  readonly powerAttack?: boolean;
  readonly primaryAttack?: boolean;
  readonly pointBlankShot?: boolean;
  readonly flanking?: boolean;
  readonly highGround?: boolean;
  readonly charge?: boolean;
  readonly clCheck?: boolean;
  /** Ammo item id, made the weapon's default ammunition before the attack. */
  readonly ammo?: string;
}

export interface UseItemOptions {
  readonly actionId: string | undefined;
  readonly cost: number | undefined;
  readonly rollMode: string | undefined;
  readonly showInChat: boolean;
  readonly toggles: Pf1UseToggles;
}

/**
 * Outbound port for `ItemPF#use`: attacks, spells, consumables and any other
 * item with actions, rolled through the system's `ActionUse` without dialogs.
 * Charges, spell slots and ammunition are consumed as the system does.
 */
export interface Pf1ItemUsePort {
  useItem(target: Pf1ActorTarget, item: string, options: UseItemOptions): Promise<Pf1UseItemOutcome>;
}
