import { ItemNotFoundError, RollResolutionError, ValidationError } from '@/systems/shared/domain/errors';
import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import {
  actionsOf,
  describeAction,
  readRollContext,
  resolveDaggerheartActor,
  runForActor,
  type FoundryDhAction,
  type FoundryDhActor,
  type FoundryDhGame,
  type FoundryDhItem,
  type FoundryDhMoveContext
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartActionDamageOutcome,
  DaggerheartActionPort,
  DaggerheartActionTargetOutcome,
  DaggerheartUseActionOutcome,
  UseActionRequest
} from '@/systems/daggerheart/actions/domain';

const ACTION_REFUSED =
  'The system did not run the action: not enough uses or resources, the weapon needs a reload, the targets do not fit the action, or a module hook cancelled it';

function same(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase();
}

function targetsOf(context: FoundryDhMoveContext): DaggerheartActionTargetOutcome[] {
  return (context.targets ?? []).map((target) => {
    const difficulty = target.difficulty || target.evasion;
    return {
      tokenId: target.id ?? '',
      name: target.name ?? '',
      ...(typeof difficulty === 'number' && difficulty > 0 ? { difficulty } : {}),
      hit: target.hitResult?.success ?? target.hit ?? false
    };
  });
}

function damageOf(context: FoundryDhMoveContext): DaggerheartActionDamageOutcome | undefined {
  const main = context.damage?.main;
  if (!main || typeof main.total !== 'number') {
    return undefined;
  }
  return { total: main.total, formula: main.formula ?? '', types: [...(main.options?.damageTypes ?? [])] };
}

/**
 * Anti-corruption layer over `DHBaseAction#use` (daggerheart 2.13).
 *
 * The action runs its own workflow: costs and uses, the roll, the targets
 * (the GM's current targets, set with `set-token-target`), then damage,
 * saves and effects as far as the world's automation settings go. No dialog
 * opens because the event carries a modifier key, which is how the system's
 * own shift-click skips them; alt and ctrl are its advantage and disadvantage
 * keys. With the default settings damage is not rolled by `use`, so
 * `rollDamage` forces the damage step the way the chat card's button does.
 * Damage is never applied here.
 */
export class DaggerheartActionGateway implements DaggerheartActionPort {
  constructor(private readonly game: FoundryDhGame) {}

  async useAction(target: DaggerheartActorTarget, request: UseActionRequest): Promise<DaggerheartUseActionOutcome> {
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    const { item, action } = this.resolveAction(actor, request);

    return runForActor(actor, async () => {
      const context = await action.use(
        {
          shiftKey: true,
          altKey: request.advantage === 'advantage',
          ctrlKey: request.advantage === 'disadvantage'
        },
        { skips: { createMessage: !request.showInChat, resources: !request.applyResources } }
      );
      if (!context) {
        throw new RollResolutionError(ACTION_REFUSED);
      }
      if (request.rollDamage && !context.damage && action.hasDamage === true) {
        await action.workflow?.get('damage')?.execute(context, context.message?.id ?? null, true);
      }

      const roll = context.evaluated ? readRollContext(context, request.advantage) : undefined;
      const damage = damageOf(context);
      const messageId = context.message?.id;
      return {
        actorId: actor.id,
        ...(tokenId !== undefined ? { tokenId } : {}),
        ...(item !== undefined ? { item: { id: item.id, name: item.name, type: item.type } } : {}),
        action: describeAction(this.game, action),
        ...(roll !== undefined ? { roll } : {}),
        targets: targetsOf(context),
        ...(damage !== undefined ? { damage } : {}),
        ...(typeof messageId === 'string' ? { messageId } : {})
      };
    });
  }

  private resolveAction(
    actor: FoundryDhActor,
    request: UseActionRequest
  ): { item?: FoundryDhItem; action: FoundryDhAction } {
    if (request.attack) {
      const attack = actor.system.attack;
      if (!attack) {
        throw new ValidationError(`${actor.name} (${actor.type}) has no attack of its own`);
      }
      return { action: attack };
    }
    const wanted = request.item ?? '';
    const item = actor.items.get(wanted) ?? actor.items.contents.find((candidate) => same(candidate.name, wanted));
    if (!item) {
      throw new ItemNotFoundError(wanted);
    }
    const actions = actionsOf(item);
    if (actions.length === 0) {
      throw new ValidationError(`Item has no usable actions on ${actor.name}: ${item.name}`);
    }
    const listed = (): string =>
      actions.map((action) => `${describeAction(this.game, action).name} (${action.id})`).join(', ');
    if (request.action !== undefined) {
      const name = request.action;
      const action =
        actions.find((candidate) => candidate.id === name) ??
        actions.find((candidate) => same(describeAction(this.game, candidate).name, name));
      if (!action) {
        throw new ValidationError(`Action not found on ${item.name}: ${name}. Its actions: ${listed()}`);
      }
      return { item, action };
    }
    const [only, ...rest] = actions;
    if (only === undefined || rest.length > 0) {
      throw new ValidationError(`${item.name} has several actions, pass action: ${listed()}`);
    }
    return { item, action: only };
  }
}
