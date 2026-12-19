import { z } from 'zod';
import { DAGGERHEART_ADVANTAGE_MODES, type DaggerheartRollOptions } from '@/systems/daggerheart/shared/domain';

/** Options every Daggerheart main roll accepts. */
export const daggerheartRollOptionsShape = {
  difficulty: z.number().int().positive().optional(),
  advantage: z.enum(DAGGERHEART_ADVANTAGE_MODES).optional(),
  applyResources: z.boolean().optional(),
  showInChat: z.boolean().optional()
};

export function toRollOptions(request: {
  difficulty?: number | undefined;
  advantage?: DaggerheartRollOptions['advantage'];
  applyResources?: boolean | undefined;
  showInChat?: boolean | undefined;
}): DaggerheartRollOptions {
  return {
    difficulty: request.difficulty,
    advantage: request.advantage,
    applyResources: request.applyResources ?? true,
    showInChat: request.showInChat ?? false
  };
}
