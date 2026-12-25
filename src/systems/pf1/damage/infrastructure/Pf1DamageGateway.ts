import { ValidationError } from '@/systems/shared/domain/errors';
import type { Pf1ActorTarget } from '@/systems/pf1/shared/domain';
import {
  isPf1V12,
  readPf1Health,
  resolvePf1Actor,
  runForActor,
  usesWoundsAndVigor,
  type FoundryPf1ApplyDamageOptions,
  type FoundryPf1Game
} from '@/systems/pf1/shared/infrastructure';
import type {
  ApplyDamageOptions,
  Pf1ApplyDamageOutcome,
  Pf1DamagePort
} from '@/systems/pf1/damage/domain';

/**
 * Anti-corruption layer over `ActorPF#applyDamage` (pf1 11.11 and 12.0): the system
 * picks hit points or Wounds & Vigor from its health settings, drains
 * temporary HP first, tracks nonlethal damage and heals nonlethal damage along
 * with lethal when its `dualHeal` setting is on. `applied` compares the
 * health before and after: the system answers `false` when ratio and reduction
 * leave nothing, but `undefined` (not `false`) when an update changes nothing,
 * such as healing at full hit points.
 */
export class Pf1DamageGateway implements Pf1DamagePort {
  constructor(private readonly game: FoundryPf1Game) {}

  async applyDamage(target: Pf1ActorTarget, options: ApplyDamageOptions): Promise<Pf1ApplyDamageOutcome> {
    const { actor, tokenId } = resolvePf1Actor(this.game, target);
    if (actor.system.attributes?.hp === undefined) {
      throw new ValidationError(`Actor has no hit points: ${actor.name}`);
    }
    const woundsAndVigor = usesWoundsAndVigor(this.game, actor);
    const systemOptions: FoundryPf1ApplyDamageOptions = {
      asNonlethal: options.nonlethal,
      asWounds: options.asWounds
    };
    // pf1 12 takes `Math.max(critMult, 1)` wounds for nonlethal damage past the vigor: without a
    // multiplier that is NaN. 0 is what the system's own apply-damage dialog passes for no critical.
    if (isPf1V12()) {
      systemOptions.critMult = 0;
    }
    if (options.reduction !== undefined) {
      systemOptions.reduction = options.reduction;
    }
    if (options.ratio !== undefined) {
      systemOptions.ratio = options.ratio;
    }

    return runForActor(actor, async () => {
      const before = readPf1Health(actor, woundsAndVigor);
      await actor.applyDamage(options.value, systemOptions);
      const after = readPf1Health(actor, woundsAndVigor);
      return {
        actorId: actor.id,
        ...(tokenId !== undefined ? { tokenId } : {}),
        applied: JSON.stringify(before) !== JSON.stringify(after),
        before,
        after
      };
    });
  }
}
