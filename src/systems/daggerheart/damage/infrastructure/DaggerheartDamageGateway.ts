import { ValidationError } from '@/systems/shared/domain/errors';
import {
  DAGGERHEART_SEVERITIES,
  type DaggerheartActorTarget,
  type DaggerheartResourceState
} from '@/systems/daggerheart/shared/domain';
import {
  expectedAfter,
  readDaggerheartResources,
  resolveDaggerheartActor,
  runForActor,
  settleDaggerheartResources,
  type FoundryDhActor,
  type FoundryDhDamageArgs,
  type FoundryDhGame
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  ApplyDamageOptions,
  DaggerheartApplyDamageOutcome,
  DaggerheartDamagePort
} from '@/systems/daggerheart/damage/domain';

const SYSTEM_ID = 'daggerheart';
/** `CONFIG.DH.SETTINGS.gameSettings.variantRules`. */
const VARIANT_RULES_SETTING = 'VariantRules';

function marked(before: DaggerheartResourceState, after: DaggerheartResourceState, key: keyof DaggerheartResourceState): number {
  return (after[key]?.value ?? 0) - (before[key]?.value ?? 0);
}

/**
 * Anti-corruption layer over `DhActor#takeDamage` (daggerheart 2.13). The
 * system applies resistance, immunity and flat reduction, converts the damage
 * to hit point marks through the actor's thresholds (a companion marks one
 * stress instead), applies an adversary's severity reductions and runs its
 * damage hooks and triggers.
 *
 * For a character the system would normally ask the owner how to reduce the
 * damage, through a dialog on the owner's client that it waits on for 30
 * seconds. The gateway passes `isDirect` so no dialog opens, and offers the
 * basic reduction itself: `armorSlots` marks that many armor slots and lowers
 * the hit points marked by as many, never below zero and never more than the
 * damage would mark. `askPlayer` leaves the choice to the owner's dialog.
 */
export class DaggerheartDamageGateway implements DaggerheartDamagePort {
  constructor(private readonly game: FoundryDhGame) {}

  async applyDamage(target: DaggerheartActorTarget, options: ApplyDamageOptions): Promise<DaggerheartApplyDamageOutcome> {
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    const types = [...options.types];

    return runForActor(actor, async () => {
      const before = readDaggerheartResources(actor);
      if (before.hitPoints === undefined && before.stress === undefined) {
        throw new ValidationError(`${actor.name} (${actor.type}) cannot take damage: it has no hit points or stress`);
      }
      if ((options.armorSlots > 0 || options.askPlayer) && actor.type !== 'character') {
        throw new ValidationError(`Only characters reduce damage with armor; ${actor.name} is a ${actor.type}`);
      }

      const reducedDamage = actor.calculateDamage(options.damage, types);
      const severityMarks = this.severityMarks(actor, reducedDamage);
      const armorUsed = this.armorToMark(actor, before, options.armorSlots, severityMarks);

      const args: FoundryDhDamageArgs = { main: { total: options.damage, damageTypes: types } };
      if (armorUsed > 0) {
        // The system adds the threshold's marks to the hit point entry it finds here.
        args.resources = { hitPoints: -armorUsed, armor: armorUsed };
      }
      const updates = await actor.takeDamage(args, { isDirect: !options.askPlayer });
      if (Array.isArray(updates) && updates.length > 0) {
        await settleDaggerheartResources(actor, expectedAfter(before, updates));
      }
      const after = readDaggerheartResources(actor);

      return {
        actorId: actor.id,
        ...(tokenId !== undefined ? { tokenId } : {}),
        applied: JSON.stringify(before) !== JSON.stringify(after),
        damage: options.damage,
        reducedDamage,
        severity: DAGGERHEART_SEVERITIES[severityMarks] ?? 'none',
        hitPointsMarked: marked(before, after, 'hitPoints'),
        stressMarked: marked(before, after, 'stress'),
        armorSlotsMarked: marked(before, after, 'armor'),
        before,
        after
      };
    });
  }

  /** The system's `convertDamageToThreshold`: 1 minor, 2 major, 3 severe, 4 massive (variant rule). */
  private severityMarks(actor: FoundryDhActor, damage: number): number {
    if (damage <= 0) {
      return 0;
    }
    const { major, severe } = actor.system.damageThresholds ?? {};
    if (typeof severe === 'number' && severe > 0) {
      if (this.massiveDamageEnabled() && damage >= severe * 2) {
        return 4;
      }
      if (damage >= severe) {
        return 3;
      }
    }
    return typeof major === 'number' && major > 0 && damage >= major ? 2 : 1;
  }

  private massiveDamageEnabled(): boolean {
    try {
      const rules = this.game.settings?.get(SYSTEM_ID, VARIANT_RULES_SETTING) as
        | { massiveDamage?: { enabled?: boolean } }
        | undefined;
      return rules?.massiveDamage?.enabled === true;
    } catch {
      return false;
    }
  }

  private armorToMark(
    actor: FoundryDhActor,
    before: DaggerheartResourceState,
    wanted: number,
    severityMarks: number
  ): number {
    if (wanted <= 0) {
      return 0;
    }
    const free = before.armor === undefined ? 0 : before.armor.max - before.armor.value;
    if (free < wanted) {
      throw new ValidationError(
        `Not enough armor slots: ${actor.name} has ${String(free)} unmarked, needs ${String(wanted)}`
      );
    }
    return Math.min(wanted, severityMarks);
  }
}
