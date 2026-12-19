/** The actor a Daggerheart command addresses: a world actor, or one token's actor. */
export interface DaggerheartActorTarget {
  readonly actorId: string | undefined;
  readonly tokenId: string | undefined;
  readonly sceneId: string | undefined;
}
