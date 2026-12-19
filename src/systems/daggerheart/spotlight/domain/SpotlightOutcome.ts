/** Who gets the spotlight: exactly one reference, or `clear`. */
export interface SpotlightRequest {
  readonly combatantId: string | undefined;
  readonly tokenId: string | undefined;
  readonly actorId: string | undefined;
  readonly clear: boolean;
}

export interface DaggerheartSpotlightHolder {
  readonly combatantId: string;
  readonly name: string;
  readonly tokenId?: string;
  readonly actorId?: string;
  /** Action tokens left (the Action Tokens variant rule). */
  readonly actionTokens?: number;
}

export interface DaggerheartSpotlightOutcome {
  readonly combatId: string;
  /** null when nobody holds the spotlight. */
  readonly spotlight: DaggerheartSpotlightHolder | null;
  /** false when the spotlight was already there (or already clear). */
  readonly changed: boolean;
}
