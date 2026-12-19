/**
 * Minimal anti-corruption view of the Daggerheart system API (Foundryborne
 * `daggerheart` 2.13, Foundry v14). Only the members the daggerheart/*
 * gateways touch are modelled; every field and method was read from the
 * system's sources (`module/documents/actor.mjs`, `module/data/action/*`,
 * `module/dice/*`, `module/data/actor/*`, `module/applications/ui/*`).
 * Derived values only exist after the system prepared the document, so all of
 * them are optional.
 */

/**
 * The keyboard state the system reads off the click event that started a
 * roll: any of the three keys skips the configuration dialog
 * (`MoveContext#applyKeybindings`), `altKey` rolls with advantage and
 * `ctrlKey` with disadvantage. `BaseAction#use` dereferences the event, so it
 * is never optional there.
 */
export interface FoundryDhEvent {
  shiftKey?: boolean;
  altKey?: boolean;
  ctrlKey?: boolean;
}

export interface FoundryDhDie {
  total?: number;
  faces?: number;
}

/** An evaluated `DualityRoll` (Hope and Fear dice) or `D20Roll` (adversaries). */
export interface FoundryDhRoll {
  total?: number;
  formula?: string;
  isCritical?: boolean;
  /** `DualityRoll` only. */
  withHope?: boolean;
  withFear?: boolean;
  dHope?: FoundryDhDie;
  dFear?: FoundryDhDie;
  dAdvantage?: FoundryDhDie | null;
  dDisadvantage?: FoundryDhDie | null;
  /** `D20Roll`: the first term, already reduced to the kept die. */
  d20?: FoundryDhDie;
}

/** One token the action was aimed at (`TargetField.formatTarget`). */
export interface FoundryDhTarget {
  /** Token id. */
  id?: string;
  /** Actor uuid. */
  actorId?: string;
  name?: string;
  difficulty?: number;
  evasion?: number;
  /** Set by `D20Roll.buildEvaluate`. */
  hit?: boolean;
  /** Set by the action's target step. */
  hitResult?: { success?: boolean };
}

/** An evaluated damage part (`DamageRoll.buildEvaluate` keeps a core `Roll` per part). */
export interface FoundryDhDamagePart {
  total?: number;
  formula?: string;
  options?: { damageTypes?: string[] };
}

/** The roll half of a `MoveContext`: configuration going in, verdict coming out. */
export interface FoundryDhRollConfig {
  type?: string;
  trait?: string;
  difficulty?: number;
  /** `D20Roll.ADV_MODE`: 1 advantage, -1 disadvantage, 0 none. */
  advantage?: number;
  success?: boolean;
  modifiers?: { label?: string; value?: number }[];
}

/** What a roll or an action use answers: the system's `MoveContext`. */
export interface FoundryDhMoveContext {
  evaluated?: FoundryDhRoll | null;
  roll?: FoundryDhRollConfig | null;
  message?: { id?: string | null } | null;
  targets?: FoundryDhTarget[];
  damage?: {
    main?: FoundryDhDamagePart | null;
    resources?: Record<string, FoundryDhDamagePart>;
  } | null;
}

/** Steps a roll can leave out (`MoveContext#skips`). */
export interface FoundryDhSkips {
  createMessage?: boolean;
  /** Hope/Fear automation and cost spending. */
  resources?: boolean;
}

/** What `actor.rollTrait` and `actor.diceRoll` accept on top of the system's defaults. */
export interface FoundryDhRollRequest {
  event: FoundryDhEvent;
  title?: string;
  roll: FoundryDhRollConfig;
  actionType: 'action' | 'reaction';
  experiences?: string[];
  skips: FoundryDhSkips;
}

/** A step of an action's workflow (`roll`, `damage`, `applyDamage`, …). */
export interface FoundryDhWorkflowStep {
  execute(config: FoundryDhMoveContext, messageId?: string | null, force?: boolean): Promise<unknown>;
}

/** One action of an item or actor (`DHBaseAction` and its subtypes). */
export interface FoundryDhAction {
  id: string;
  /** May be a localization key (the built-in attack is `DAGGERHEART.GENERAL.attack`-like). */
  name: string;
  /** `attack`, `damage`, `healing`, `effect`, `macro`, `countdown`, `summon`, … */
  type?: string;
  hasRoll?: boolean;
  hasDamage?: boolean;
  workflow?: { get(step: string): FoundryDhWorkflowStep | undefined };
  /** Answers nothing when the system refused (no uses, no resources, reload needed) or a hook cancelled. */
  use(event: FoundryDhEvent, options?: { skips?: FoundryDhSkips }): Promise<FoundryDhMoveContext | undefined | null>;
}

export interface FoundryDhItemSystem {
  /** The actions the item offers on this actor (a weapon lists its attack first). */
  actionsList?: Iterable<FoundryDhAction>;
  equipped?: boolean;
  /** Domain cards. */
  inVault?: boolean;
  domain?: string;
}

export interface FoundryDhItem {
  id: string;
  name: string;
  type: string;
  system: FoundryDhItemSystem;
}

export interface FoundryDhItemsCollection {
  contents: FoundryDhItem[];
  get(id: string): FoundryDhItem | undefined;
}

export interface FoundryDhResource {
  value?: number;
  max?: number;
}

export interface FoundryDhActorSystem {
  /** `hitPoints` and `stress` count marked slots; characters also have `hope`. */
  resources?: {
    hitPoints?: FoundryDhResource;
    stress?: FoundryDhResource;
    hope?: FoundryDhResource;
  };
  /** Characters: marked and total armor slots of the equipped armor. */
  armorScore?: FoundryDhResource;
  traits?: Record<string, { value?: number }>;
  evasion?: number;
  proficiency?: number;
  damageThresholds?: { major?: number; severe?: number };
  levelData?: { level?: { current?: number } };
  tier?: number;
  experiences?: Record<string, { name?: string; value?: number }>;
  /** Adversaries. */
  difficulty?: number;
  /** Adversary type (`standard`, `minion`, `solo`, …). */
  type?: string;
  /** The adversary's attack, or a character's unarmed attack. */
  attack?: FoundryDhAction;
}

/** One entry of the list `takeDamage` / `takeHealing` answer and `modifyResource` takes. */
export interface FoundryDhResourceUpdate {
  key: string;
  /** Signed change of the stored value. */
  value: number;
}

export interface FoundryDhDamageArgs {
  main?: { total: number; damageTypes: string[] };
  resources?: Record<string, number>;
}

export interface FoundryDhActor {
  id: string;
  /** Differs from the world actor's for an unlinked token's synthetic actor. */
  uuid?: string;
  name: string;
  /** `character`, `companion`, `adversary`, `npc`, `environment`, `party`. */
  type: string;
  system: FoundryDhActorSystem;
  items: FoundryDhItemsCollection;
  statuses: Set<string>;
  rollTrait(trait: string, options: FoundryDhRollRequest): Promise<FoundryDhMoveContext | undefined | null>;
  diceRoll(config: FoundryDhRollRequest): Promise<FoundryDhMoveContext | undefined | null>;
  /** Resistance, immunity and flat reduction applied to a raw damage number. */
  calculateDamage(damage: number, types: string[]): number;
  /** The updates applied; `[]` when the owner's reduction dialog gave no answer; `null` when a hook cancelled. */
  takeDamage(args: FoundryDhDamageArgs, options?: { isDirect?: boolean }): Promise<FoundryDhResourceUpdate[] | null>;
  /** Starts the document updates without awaiting them, and may append to `resources` (stress overflow). */
  modifyResource(resources: FoundryDhResourceUpdate[]): Promise<unknown>;
  toggleStatusEffect(statusId: string, options?: { active?: boolean; overlay?: boolean }): Promise<unknown>;
}

export interface FoundryDhToken {
  id: string;
  name: string;
  actor: FoundryDhActor | null;
}

export interface FoundryDhScene {
  id: string;
  tokens: { get(id: string): FoundryDhToken | undefined };
}

export interface FoundryDhCombatant {
  id: string;
  name?: string;
  tokenId?: string | null;
  actorId?: string | null;
  system?: { actionTokens?: number };
}

export interface FoundryDhCombat {
  id: string;
  /** The combatant in the spotlight, if any (`turn` is `null` otherwise). */
  combatant?: FoundryDhCombatant | null;
  combatants: { get(id: string): FoundryDhCombatant | undefined; contents: FoundryDhCombatant[] };
}

/** The system's combat tracker (`ui.combat`): it owns the spotlight rules. */
export interface FoundryDhCombatTracker {
  viewed?: FoundryDhCombat | null;
  /** Toggles: calling it for the combatant already in the spotlight clears the spotlight. */
  setCombatantSpotlight(combatantId: string): Promise<unknown>;
  clearTurn(): Promise<unknown>;
}

export interface FoundryDhGame {
  actors: { get(id: string): FoundryDhActor | undefined };
  scenes: {
    get(id: string): FoundryDhScene | undefined;
    active: FoundryDhScene | null;
  };
  settings?: {
    get(scope: string, key: string): unknown;
    set(scope: string, key: string, value: unknown): Promise<unknown>;
  };
  i18n?: { localize(key: string): string };
  system?: {
    id?: string;
    version?: string;
    settings?: { homebrew?: { maxFear?: number } };
  };
}

export function getDaggerheartGame(): FoundryDhGame {
  return (globalThis as unknown as { game: FoundryDhGame }).game;
}

/** Ids of `CONFIG.statusEffects`: the system's conditions plus the defeated states. */
export function getDaggerheartStatusIds(): string[] {
  const config = (globalThis as unknown as { CONFIG?: { statusEffects?: { id?: string }[] } }).CONFIG;
  return (config?.statusEffects ?? []).map((status) => status.id).filter((id): id is string => typeof id === 'string');
}

export function getDaggerheartCombatTracker(): FoundryDhCombatTracker | undefined {
  return (globalThis as unknown as { ui?: { combat?: FoundryDhCombatTracker } }).ui?.combat;
}
