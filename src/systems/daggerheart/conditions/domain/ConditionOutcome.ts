export interface DaggerheartSetConditionOutcome {
  readonly actorId: string;
  readonly tokenId?: string;
  /** The status id the request resolved to. */
  readonly condition: string;
  /** The condition's state after the call. */
  readonly active: boolean;
  /** false when the actor was already in that state. */
  readonly changed: boolean;
  /** Every status active on the actor after the call. */
  readonly conditions: readonly string[];
}
