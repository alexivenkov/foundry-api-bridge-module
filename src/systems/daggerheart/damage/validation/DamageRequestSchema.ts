import { z } from 'zod';
import { DAGGERHEART_DAMAGE_TYPES } from '@/systems/daggerheart/shared/domain';
import {
  daggerheartActorTargetShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

export const applyDamageRequestSchema = z
  .object({
    ...daggerheartActorTargetShape,
    damage: z.number().int().positive(),
    types: z.array(z.enum(DAGGERHEART_DAMAGE_TYPES)).optional(),
    armorSlots: z.number().int().nonnegative().optional(),
    askPlayer: z.boolean().optional()
  })
  .refine(hasActorOrToken, targetRefinement)
  .refine((request) => !(request.askPlayer === true && (request.armorSlots ?? 0) > 0), {
    message: 'armorSlots and askPlayer are mutually exclusive',
    path: ['armorSlots']
  });

export type ApplyDamageRequest = z.infer<typeof applyDamageRequestSchema>;
