import { foundryGeneration } from '@/compat/foundryVersion';

export interface FoundryNumberingGlobals {
  game?: { release?: { build?: number | undefined } | undefined } | undefined;
  canvas?: { scene?: { id: string } | null | undefined } | undefined;
}

/** How the running core numbers a token whose prototype appends a number. */
export interface CoreTokenNumbering {
  /**
   * `Actor#getTokenDocument` counts the tokens of the scene on the canvas,
   * whatever scene the token is for, and throws when the canvas shows none:
   * 11.315, 12.331 and 13.351 read `canvas.scene.tokens`. 14.357 counts on the
   * token's own scene (foundryvtt#13974; seen in 14.368 and 14.371).
   */
  readonly byCanvasScene: boolean;
  readonly canvasSceneId: string | null;
}

const FIRST_14_BUILD_COUNTING_ON_THE_TOKEN_SCENE = 357;

/** Generation 0, and a 14 without a build number, mean "not known" and read as the newest. */
export function coreTokenNumbering(
  generation: number = foundryGeneration(),
  globals: FoundryNumberingGlobals = globalThis as unknown as FoundryNumberingGlobals
): CoreTokenNumbering {
  const build = globals.game?.release?.build;
  const before14 = generation !== 0 && generation < 14;
  const early14 = generation === 14 && build !== undefined && build < FIRST_14_BUILD_COUNTING_ON_THE_TOKEN_SCENE;
  return { byCanvasScene: before14 || early14, canvasSceneId: globals.canvas?.scene?.id ?? null };
}
