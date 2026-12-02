import { z } from 'zod';
import { DAGGERHEART_TRAIT_KEYS } from '@/systems/daggerheart/shared/domain';
import {
  daggerheartActorTargetShape,
  daggerheartRollOptionsShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

const experiences = z.array(z.string().min(1)).optional();

export const rollTraitRequestSchema = z
  .object({
    ...daggerheartActorTargetShape,
    trait: z.enum(DAGGERHEART_TRAIT_KEYS),
    experiences,
    ...daggerheartRollOptionsShape
  })
  .refine(hasActorOrToken, targetRefinement);

export const rollReactionRequestSchema = z
  .object({
    ...daggerheartActorTargetShape,
    trait: z.enum(DAGGERHEART_TRAIT_KEYS).optional(),
    experiences,
    ...daggerheartRollOptionsShape
  })
  .refine(hasActorOrToken, targetRefinement);

export type RollTraitRequest = z.infer<typeof rollTraitRequestSchema>;
export type RollReactionRequest = z.infer<typeof rollReactionRequestSchema>;
