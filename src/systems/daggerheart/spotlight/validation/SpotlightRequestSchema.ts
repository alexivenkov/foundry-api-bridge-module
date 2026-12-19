import { z } from 'zod';

export const spotlightRequestSchema = z
  .object({
    combatantId: z.string().min(1).optional(),
    tokenId: z.string().min(1).optional(),
    actorId: z.string().min(1).optional(),
    clear: z.boolean().optional()
  })
  .refine(
    (request) =>
      [request.combatantId, request.tokenId, request.actorId].filter((ref) => ref !== undefined).length +
        (request.clear === true ? 1 : 0) ===
      1,
    { message: 'Pass exactly one of combatantId, tokenId, actorId or clear: true' }
  );

export type SpotlightRequestData = z.infer<typeof spotlightRequestSchema>;
