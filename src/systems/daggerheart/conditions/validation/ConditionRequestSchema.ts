import { z } from 'zod';
import {
  daggerheartActorTargetShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

export const setConditionRequestSchema = z
  .object({ ...daggerheartActorTargetShape, condition: z.string().min(1), active: z.boolean() })
  .refine(hasActorOrToken, targetRefinement);

export type SetConditionRequest = z.infer<typeof setConditionRequestSchema>;
