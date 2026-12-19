import { ValidationError } from '@/systems/shared/domain/errors';
import type { DaggerheartActorTarget, DaggerheartResourceKey } from '@/systems/daggerheart/shared/domain';
import {
  expectedAfter,
  readDaggerheartResources,
  resolveDaggerheartActor,
  runForActor,
  settleDaggerheartResources,
  type FoundryDhGame,
  type FoundryDhResourceUpdate
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartFearAction,
  DaggerheartFearOutcome,
  DaggerheartModifyResourcesOutcome,
  DaggerheartResourceDeltas,
  DaggerheartResourcePort
} from '@/systems/daggerheart/resources/domain';

const SYSTEM_ID = 'daggerheart';
/** `CONFIG.DH.SETTINGS.gameSettings.Resources.Fear`. */
const FEAR_SETTING = 'ResourcesFear';
const HOMEBREW_SETTING = 'Homebrew';
/** The system's default `homebrew.maxFear`. */
const DEFAULT_MAX_FEAR = 12;

/**
 * Anti-corruption layer over `DhActor#modifyResource` and the Fear setting
 * (daggerheart 2.13).
 *
 * `modifyResource` owns the rules: values are clamped to 0..max, stress
 * pushed past its maximum marks a hit point instead, and armor marks go to
 * the equipped armor item. It does not await its own updates, so the gateway
 * waits until the actor shows the expected values before it reads `after`.
 *
 * Fear is the world setting `daggerheart.ResourcesFear`. The module runs on
 * the GM's client, where the system's own `ui.resources.updateFear` is that
 * same `game.settings.set` call.
 */
export class DaggerheartResourceGateway implements DaggerheartResourcePort {
  constructor(private readonly game: FoundryDhGame) {}

  async modifyResources(
    target: DaggerheartActorTarget,
    deltas: DaggerheartResourceDeltas
  ): Promise<DaggerheartModifyResourcesOutcome> {
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    return runForActor(actor, async () => {
      const before = readDaggerheartResources(actor);
      const updates: FoundryDhResourceUpdate[] = [];
      for (const [key, value] of Object.entries(deltas) as [DaggerheartResourceKey, number][]) {
        if (before[key] === undefined) {
          const has = Object.keys(before);
          throw new ValidationError(
            `${actor.name} (${actor.type}) has no ${key}. ${has.length > 0 ? `It has: ${has.join(', ')}` : 'It has no resources'}`
          );
        }
        updates.push({ key, value });
      }
      await actor.modifyResource(updates);
      // The system appended a hit point mark to `updates` when stress overflowed.
      await settleDaggerheartResources(actor, expectedAfter(before, updates));
      return {
        actorId: actor.id,
        ...(tokenId !== undefined ? { tokenId } : {}),
        before,
        after: readDaggerheartResources(actor)
      };
    });
  }

  async fear(action: DaggerheartFearAction, amount: number): Promise<DaggerheartFearOutcome> {
    const settings = this.game.settings;
    if (!settings) {
      throw new ValidationError('game.settings is not available');
    }
    const stored = settings.get(SYSTEM_ID, FEAR_SETTING);
    const before = typeof stored === 'number' ? stored : 0;
    const max = this.maxFear();
    if (action === 'get') {
      return { before, value: before, max };
    }
    if (action === 'spend' && amount > before) {
      throw new ValidationError(`Not enough Fear: has ${String(before)}, needs ${String(amount)}`);
    }
    if (action === 'set' && amount > max) {
      throw new ValidationError(`Fear cannot exceed ${String(max)}: got ${String(amount)}`);
    }
    const wanted = action === 'set' ? amount : action === 'add' ? before + amount : before - amount;
    const value = Math.max(0, Math.min(max, wanted));
    if (value !== before) {
      await settings.set(SYSTEM_ID, FEAR_SETTING, value);
    }
    return { before, value, max };
  }

  private maxFear(): number {
    const prepared = this.game.system?.settings?.homebrew?.maxFear;
    if (typeof prepared === 'number') {
      return prepared;
    }
    try {
      const homebrew = this.game.settings?.get(SYSTEM_ID, HOMEBREW_SETTING) as { maxFear?: number } | undefined;
      return typeof homebrew?.maxFear === 'number' ? homebrew.maxFear : DEFAULT_MAX_FEAR;
    } catch {
      return DEFAULT_MAX_FEAR;
    }
  }
}
