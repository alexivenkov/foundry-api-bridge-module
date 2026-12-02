import { getDaggerheartGame, type FoundryDhGame } from '@/systems/daggerheart/shared/infrastructure';

/** The slice's view of the Foundry globals: the shared Daggerheart game shape. */
export type FoundryDaggerheartSummaryGame = FoundryDhGame;

export function getDaggerheartSummaryGame(): FoundryDaggerheartSummaryGame {
  return getDaggerheartGame();
}
