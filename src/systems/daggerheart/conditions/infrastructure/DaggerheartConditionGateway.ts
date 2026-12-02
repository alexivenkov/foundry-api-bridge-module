import { ValidationError } from '@/systems/shared/domain/errors';
import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import {
  resolveDaggerheartActor,
  runForActor,
  type FoundryDhGame
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartConditionPort,
  DaggerheartSetConditionOutcome
} from '@/systems/daggerheart/conditions/domain';

/**
 * Anti-corruption layer over `DhActor#toggleStatusEffect` (daggerheart 2.13).
 * `statusIds` is `CONFIG.statusEffects` as the system (and any module) filled
 * it: Vulnerable, Hidden, Restrained and the defeated states (Death Move,
 * Unconscious, Defeated, Dead). The system throws for an id it does not know,
 * so the id is checked first and answered with the valid list.
 */
export class DaggerheartConditionGateway implements DaggerheartConditionPort {
  constructor(
    private readonly game: FoundryDhGame,
    private readonly statusIds: readonly string[]
  ) {}

  async setCondition(
    target: DaggerheartActorTarget,
    condition: string,
    active: boolean
  ): Promise<DaggerheartSetConditionOutcome> {
    const id = this.resolveId(condition);
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    return runForActor(actor, async () => {
      const wasActive = actor.statuses.has(id);
      if (wasActive !== active) {
        await actor.toggleStatusEffect(id, { active });
      }
      const isActive = actor.statuses.has(id);
      return {
        actorId: actor.id,
        ...(tokenId !== undefined ? { tokenId } : {}),
        condition: id,
        active: isActive,
        changed: isActive !== wasActive,
        conditions: [...actor.statuses]
      };
    });
  }

  private resolveId(condition: string): string {
    if (this.statusIds.includes(condition)) {
      return condition;
    }
    const needle = condition.trim().toLowerCase();
    const match = this.statusIds.find((id) => id.toLowerCase() === needle);
    if (match === undefined) {
      throw new ValidationError(
        `Unknown Daggerheart condition: ${condition}. Valid conditions: ${this.statusIds.join(', ')}`
      );
    }
    return match;
  }
}
