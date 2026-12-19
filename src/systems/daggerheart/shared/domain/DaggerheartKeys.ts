/** The six character traits (`CONFIG.DH.ACTOR.abilities`). */
export const DAGGERHEART_TRAIT_KEYS = ['agility', 'strength', 'finesse', 'instinct', 'presence', 'knowledge'] as const;

export type DaggerheartTraitKey = (typeof DAGGERHEART_TRAIT_KEYS)[number];

/**
 * The actor resources the commands read and write. Hit points, stress and
 * armor count *marked* slots (0 is unharmed); hope counts what the character
 * holds.
 */
export const DAGGERHEART_RESOURCE_KEYS = ['hitPoints', 'stress', 'hope', 'armor'] as const;

export type DaggerheartResourceKey = (typeof DAGGERHEART_RESOURCE_KEYS)[number];

export const DAGGERHEART_ADVANTAGE_MODES = ['advantage', 'disadvantage'] as const;

export type DaggerheartAdvantageMode = (typeof DAGGERHEART_ADVANTAGE_MODES)[number];

export const DAGGERHEART_DAMAGE_TYPES = ['physical', 'magical'] as const;

export type DaggerheartDamageType = (typeof DAGGERHEART_DAMAGE_TYPES)[number];

/** Hit points marked by one hit: index is the number of marks (`massive` only with the variant rule). */
export const DAGGERHEART_SEVERITIES = ['none', 'minor', 'major', 'severe', 'massive'] as const;

export type DaggerheartSeverity = (typeof DAGGERHEART_SEVERITIES)[number];
