import { ValidationError } from '@/systems/shared/domain/errors';
import type {
  FoundryDhCombat,
  FoundryDhCombatant,
  FoundryDhCombatTracker
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartSpotlightHolder,
  DaggerheartSpotlightOutcome,
  DaggerheartSpotlightPort,
  SpotlightRequest
} from '@/systems/daggerheart/spotlight/domain';

function holderOf(combatant: FoundryDhCombatant | null | undefined): DaggerheartSpotlightHolder | null {
  if (!combatant) {
    return null;
  }
  const actionTokens = combatant.system?.actionTokens;
  return {
    combatantId: combatant.id,
    name: combatant.name ?? '',
    ...(typeof combatant.tokenId === 'string' ? { tokenId: combatant.tokenId } : {}),
    ...(typeof combatant.actorId === 'string' ? { actorId: combatant.actorId } : {}),
    ...(typeof actionTokens === 'number' ? { actionTokens } : {})
  };
}

/**
 * Anti-corruption layer over the system's combat tracker (daggerheart 2.13).
 * Daggerheart has no initiative: a combat's `turn` is `null` until someone is
 * given the spotlight. `DhCombatTracker#setCombatantSpotlight` owns what
 * passing it means (spotlight countdowns, action tokens, effects that end
 * when the actor acts), and it always works on the combat the tracker shows.
 * It is a toggle, so the gateway never calls it for the combatant who already
 * holds the spotlight.
 */
export class DaggerheartSpotlightGateway implements DaggerheartSpotlightPort {
  constructor(private readonly tracker: FoundryDhCombatTracker | undefined) {}

  async setSpotlight(request: SpotlightRequest): Promise<DaggerheartSpotlightOutcome> {
    const tracker = this.tracker;
    const combat = tracker?.viewed;
    if (!tracker || !combat) {
      throw new ValidationError('No combat is open in the combat tracker');
    }
    const current = combat.combatant ?? null;

    if (request.clear) {
      if (current !== null) {
        await tracker.clearTurn();
      }
      return { combatId: combat.id, spotlight: holderOf(combat.combatant), changed: current !== null };
    }

    const combatant = this.resolveCombatant(combat, request);
    const changed = current?.id !== combatant.id;
    if (changed) {
      await tracker.setCombatantSpotlight(combatant.id);
    }
    return { combatId: combat.id, spotlight: holderOf(combat.combatant), changed };
  }

  private resolveCombatant(combat: FoundryDhCombat, request: SpotlightRequest): FoundryDhCombatant {
    if (request.combatantId !== undefined) {
      const combatant = combat.combatants.get(request.combatantId);
      if (!combatant) {
        throw new ValidationError(`Combatant not found in combat ${combat.id}: ${request.combatantId}`);
      }
      return combatant;
    }
    const byToken = request.tokenId !== undefined;
    const wanted = byToken ? request.tokenId : request.actorId;
    const combatant = combat.combatants.contents.find((candidate) =>
      byToken ? candidate.tokenId === wanted : candidate.actorId === wanted
    );
    if (!combatant) {
      throw new ValidationError(
        `No combatant for ${byToken ? 'token' : 'actor'} ${String(wanted)} in combat ${combat.id}`
      );
    }
    return combatant;
  }
}
