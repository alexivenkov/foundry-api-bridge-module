import { z } from 'zod';
import {
  daggerheartActorTargetShape,
  hasActorOrToken,
  targetRefinement
} from '@/systems/daggerheart/shared/validation';

export const getActorSummaryRequestSchema = z
  .object({ ...daggerheartActorTargetShape })
  .refine(hasActorOrToken, targetRefinement);

export type GetActorSummaryRequest = z.infer<typeof getActorSummaryRequestSchema>;
