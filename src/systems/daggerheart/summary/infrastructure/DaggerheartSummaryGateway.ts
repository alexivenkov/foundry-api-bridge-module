import { DAGGERHEART_TRAIT_KEYS, type DaggerheartActorTarget, type DaggerheartTraitKey } from '@/systems/daggerheart/shared/domain';
import {
  actionsOf,
  describeAction,
  readDaggerheartResources,
  resolveDaggerheartActor,
  type FoundryDhGame
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartActorSummary,
  DaggerheartItemSummary,
  DaggerheartSummaryPort
} from '@/systems/daggerheart/summary/domain';

function numberOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

/**
 * Reads the Daggerheart sheet (daggerheart 2.13) from the actor's prepared
 * data: the derived values the sheet shows. Hit points, stress and armor are
 * reported as marked slots, the way the system stores them.
 */
export class DaggerheartSummaryGateway implements DaggerheartSummaryPort {
  constructor(private readonly game: FoundryDhGame) {}

  getSummary(target: DaggerheartActorTarget): Promise<DaggerheartActorSummary> {
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    const system = actor.system;

    const traits: Partial<Record<DaggerheartTraitKey, number>> = {};
    for (const key of DAGGERHEART_TRAIT_KEYS) {
      const value = system.traits?.[key]?.value;
      if (typeof value === 'number') {
        traits[key] = value;
      }
    }

    const items: DaggerheartItemSummary[] = [];
    for (const item of actor.items.contents) {
      const actions = actionsOf(item).map((action) => describeAction(this.game, action));
      if (actions.length === 0) {
        continue;
      }
      items.push({
        id: item.id,
        name: item.name,
        type: item.type,
        ...(typeof item.system.equipped === 'boolean' ? { equipped: item.system.equipped } : {}),
        ...(typeof item.system.inVault === 'boolean' ? { inVault: item.system.inVault } : {}),
        actions
      });
    }

    const thresholds = system.damageThresholds;
    const isAdversary = actor.type === 'adversary';
    return Promise.resolve({
      actorId: actor.id,
      ...(tokenId !== undefined ? { tokenId } : {}),
      name: actor.name,
      type: actor.type,
      level: numberOrNull(system.levelData?.level?.current),
      tier: numberOrNull(system.tier),
      traits,
      evasion: numberOrNull(system.evasion),
      proficiency: numberOrNull(system.proficiency),
      difficulty: numberOrNull(system.difficulty),
      adversaryType: isAdversary && typeof system.type === 'string' ? system.type : null,
      damageThresholds:
        thresholds === undefined
          ? null
          : { major: numberOrNull(thresholds.major), severe: numberOrNull(thresholds.severe) },
      resources: readDaggerheartResources(actor),
      experiences: Object.entries(system.experiences ?? {}).map(([id, experience]) => ({
        id,
        name: experience.name ?? id,
        value: experience.value ?? 0
      })),
      conditions: [...actor.statuses],
      attack: system.attack ? describeAction(this.game, system.attack) : null,
      items
    });
  }
}
