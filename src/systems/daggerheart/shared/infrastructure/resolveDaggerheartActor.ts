import { ActorNotFoundError, ValidationError } from '@/systems/shared/domain/errors';
import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type { FoundryDhActor, FoundryDhGame, FoundryDhScene } from './foundryDaggerheartTypes';

export interface ResolvedDaggerheartActor {
  readonly actor: FoundryDhActor;
  readonly tokenId?: string;
}

function resolveScene(game: FoundryDhGame, sceneId: string | undefined): FoundryDhScene {
  if (sceneId !== undefined) {
    const scene = game.scenes.get(sceneId);
    if (!scene) {
      throw new ValidationError(`Scene not found: ${sceneId}`);
    }
    return scene;
  }
  const active = game.scenes.active;
  if (!active) {
    throw new ValidationError('No active scene');
  }
  return active;
}

/**
 * The actor a command addresses: `actorId` for a world actor, or `tokenId`
 * (+ optional `sceneId`) for one token's actor, so an unlinked token's
 * synthetic actor takes the hit alone.
 */
export function resolveDaggerheartActor(game: FoundryDhGame, target: DaggerheartActorTarget): ResolvedDaggerheartActor {
  if (target.tokenId !== undefined) {
    const scene = resolveScene(game, target.sceneId);
    const token = scene.tokens.get(target.tokenId);
    if (!token) {
      throw new ValidationError(
        target.sceneId !== undefined
          ? `Token not found on scene ${target.sceneId}: ${target.tokenId}`
          : `Token not found on active scene: ${target.tokenId}`
      );
    }
    if (!token.actor) {
      throw new ValidationError(`Token has no actor: ${target.tokenId}`);
    }
    return { actor: token.actor, tokenId: token.id };
  }
  if (target.actorId !== undefined) {
    const actor = game.actors.get(target.actorId);
    if (!actor) {
      throw new ActorNotFoundError(target.actorId);
    }
    return { actor };
  }
  throw new ValidationError('Either actorId or tokenId is required');
}
