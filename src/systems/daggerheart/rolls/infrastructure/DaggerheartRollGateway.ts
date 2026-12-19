import { ValidationError } from '@/systems/shared/domain/errors';
import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import {
  ADVANTAGE_MODE,
  readRollContext,
  resolveDaggerheartActor,
  type FoundryDhActor,
  type FoundryDhGame,
  type FoundryDhRollRequest
} from '@/systems/daggerheart/shared/infrastructure';
import type {
  DaggerheartCheckOutcome,
  DaggerheartCheckRequest,
  DaggerheartRollPort
} from '@/systems/daggerheart/rolls/domain';

type ExperienceOutcome = DaggerheartCheckOutcome['experiences'][number];

const REACTION_TITLE_KEY = 'DAGGERHEART.GENERAL.reactionRoll';

function resolveExperiences(actor: FoundryDhActor, wanted: readonly string[]): ExperienceOutcome[] {
  const known = Object.entries(actor.system.experiences ?? {});
  return wanted.map((experience) => {
    const needle = experience.trim().toLowerCase();
    const match =
      known.find(([id]) => id === experience) ?? known.find(([, data]) => data.name?.trim().toLowerCase() === needle);
    if (match === undefined) {
      const names = known.map(([, data]) => data.name).filter((name): name is string => typeof name === 'string');
      throw new ValidationError(
        `Experience not found: ${experience}. ${names.length > 0 ? `Experiences of ${actor.name}: ${names.join(', ')}` : `${actor.name} has no experiences`}`
      );
    }
    const [id, data] = match;
    return { id, name: data.name ?? id, value: data.value ?? 0 };
  });
}

/**
 * Anti-corruption layer over `DhActor#rollTrait` and `DhActor#diceRoll`
 * (daggerheart 2.13). Characters roll the duality dice with a trait; every
 * other actor rolls the adversary d20 without one. The roll dialog is skipped
 * the way the system's own shift-click skips it: `MoveContext#applyKeybindings`
 * reads the modifier keys of the event the roll was started with.
 *
 * Experiences are added as modifiers only: the Hope an experience costs is
 * charged by the dialog this gateway skips, so the caller spends it with
 * `daggerheart/modify-resources`.
 */
export class DaggerheartRollGateway implements DaggerheartRollPort {
  constructor(private readonly game: FoundryDhGame) {}

  async rollAction(target: DaggerheartActorTarget, request: DaggerheartCheckRequest): Promise<DaggerheartCheckOutcome> {
    return this.roll(target, request, 'action');
  }

  async rollReaction(target: DaggerheartActorTarget, request: DaggerheartCheckRequest): Promise<DaggerheartCheckOutcome> {
    return this.roll(target, request, 'reaction');
  }

  private async roll(
    target: DaggerheartActorTarget,
    request: DaggerheartCheckRequest,
    actionType: 'action' | 'reaction'
  ): Promise<DaggerheartCheckOutcome> {
    const { actor, tokenId } = resolveDaggerheartActor(this.game, target);
    const isCharacter = actor.type === 'character';
    if (isCharacter && request.trait === undefined) {
      throw new ValidationError(`trait is required to roll for a character: ${actor.name}`);
    }
    if (!isCharacter && request.trait !== undefined) {
      throw new ValidationError(`Only characters roll traits; ${actor.name} is a ${actor.type}: omit trait`);
    }
    const experiences = resolveExperiences(actor, request.experiences);
    const { options } = request;

    const config: FoundryDhRollRequest = {
      event: { shiftKey: true },
      roll: {
        type: 'trait',
        ...(request.trait !== undefined ? { trait: request.trait } : {}),
        ...(options.difficulty !== undefined ? { difficulty: options.difficulty } : {}),
        ...(options.advantage !== undefined ? { advantage: ADVANTAGE_MODE[options.advantage] } : {})
      },
      actionType,
      experiences: experiences.map((experience) => experience.id),
      skips: { createMessage: !options.showInChat, resources: !options.applyResources }
    };

    const context =
      request.trait !== undefined
        ? await actor.rollTrait(request.trait, config)
        : await actor.diceRoll({ ...config, title: this.game.i18n?.localize(REACTION_TITLE_KEY) ?? 'Reaction Roll' });

    return {
      ...readRollContext(context, options.advantage),
      actorId: actor.id,
      ...(tokenId !== undefined ? { tokenId } : {}),
      actionType,
      ...(request.trait !== undefined ? { trait: request.trait } : {}),
      experiences
    };
  }
}
