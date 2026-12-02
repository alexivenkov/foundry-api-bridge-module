import type { DaggerheartActorTarget } from '@/systems/daggerheart/shared/domain';
import type {
  FoundryDhAction,
  FoundryDhActor,
  FoundryDhActorSystem,
  FoundryDhCombatant,
  FoundryDhCombatTracker,
  FoundryDhDamageArgs,
  FoundryDhGame,
  FoundryDhItem,
  FoundryDhMoveContext,
  FoundryDhResourceUpdate,
  FoundryDhScene
} from '@/systems/daggerheart/shared/infrastructure';

export const byActor: DaggerheartActorTarget = { actorId: 'a1', tokenId: undefined, sceneId: undefined };

/** What a duality roll answers: Hope and Fear d12s plus a flat modifier. */
export function dualityContext(
  hope: number,
  fear: number,
  modifier = 0,
  extra: Partial<FoundryDhMoveContext> = {}
): FoundryDhMoveContext {
  return {
    evaluated: {
      total: hope + fear + modifier,
      formula: `1d12 + 1d12 + ${String(modifier)}`,
      isCritical: hope === fear,
      withHope: hope > fear,
      withFear: hope < fear,
      dHope: { total: hope, faces: 12 },
      dFear: { total: fear, faces: 12 },
      dAdvantage: null,
      dDisadvantage: null
    },
    roll: { type: 'trait', modifiers: [{ label: 'Agility', value: modifier }] },
    ...extra
  };
}

/** What an adversary roll answers: one kept d20 plus a flat modifier. */
export function d20Context(natural: number, modifier = 0, extra: Partial<FoundryDhMoveContext> = {}): FoundryDhMoveContext {
  return {
    evaluated: {
      total: natural + modifier,
      formula: `1d20 + ${String(modifier)}`,
      isCritical: natural === 20,
      d20: { total: natural, faces: 20 }
    },
    roll: { type: 'trait', modifiers: [] },
    ...extra
  };
}

export interface FakeDhAction extends FoundryDhAction {
  use: jest.Mock;
}

export function makeAction(overrides: Partial<FoundryDhAction> = {}): FakeDhAction {
  return {
    id: 'act1',
    name: 'Attack',
    type: 'attack',
    hasRoll: true,
    hasDamage: true,
    use: jest.fn().mockResolvedValue(dualityContext(8, 5, 2)),
    ...overrides
  } as FakeDhAction;
}

export function makeItem(overrides: Partial<FoundryDhItem> & { actions?: FoundryDhAction[] } = {}): FoundryDhItem {
  const { actions, ...rest } = overrides;
  return {
    id: 'i1',
    name: 'Longsword',
    type: 'weapon',
    system: { actionsList: actions ?? [makeAction()], equipped: true },
    ...rest
  };
}

export function characterSystem(): FoundryDhActorSystem {
  return {
    resources: {
      hitPoints: { value: 1, max: 6 },
      stress: { value: 2, max: 6 },
      hope: { value: 3, max: 6 }
    },
    armorScore: { value: 0, max: 3 },
    traits: {
      agility: { value: 2 },
      strength: { value: 1 },
      finesse: { value: 1 },
      instinct: { value: 0 },
      presence: { value: 0 },
      knowledge: { value: -1 }
    },
    evasion: 10,
    proficiency: 1,
    damageThresholds: { major: 7, severe: 14 },
    levelData: { level: { current: 2 } },
    tier: 2,
    experiences: { exp1: { name: 'Sailor', value: 2 }, exp2: { name: 'Street Rat', value: 1 } }
  };
}

export function adversarySystem(): FoundryDhActorSystem {
  return {
    resources: { hitPoints: { value: 0, max: 5 }, stress: { value: 0, max: 3 } },
    difficulty: 13,
    tier: 1,
    type: 'standard',
    damageThresholds: { major: 5, severe: 10 },
    experiences: { e1: { name: 'Ambusher', value: 3 } },
    attack: makeAction({ id: 'adv-attack', name: 'Claws', use: jest.fn().mockResolvedValue(d20Context(15, 3)) })
  };
}

export interface FakeDhActor extends FoundryDhActor {
  rollTrait: jest.Mock;
  diceRoll: jest.Mock;
  calculateDamage: jest.Mock;
  takeDamage: jest.Mock;
  modifyResource: jest.Mock;
  toggleStatusEffect: jest.Mock;
}

export interface FakeActorOptions {
  id?: string;
  uuid?: string;
  name?: string;
  type?: string;
  system?: FoundryDhActorSystem;
  items?: FoundryDhItem[];
  statuses?: string[];
  /** Apply resource updates on a later tick, the way the system leaves them unawaited. */
  deferUpdates?: boolean;
}

function severityOf(damage: number, system: FoundryDhActorSystem): number {
  if (damage <= 0) {
    return 0;
  }
  const { major = 0, severe = 0 } = system.damageThresholds ?? {};
  return severe > 0 && damage >= severe ? 3 : major > 0 && damage >= major ? 2 : 1;
}

/**
 * A Daggerheart actor that follows the system's rules where the gateways rely
 * on them: `modifyResource` clamps to 0..max, turns stress overflow into a hit
 * point mark (appending it to the list it was given) and marks armor on
 * `armorScore`; `takeDamage` converts damage through the thresholds, merges an
 * existing hit point entry and answers the updates it applied.
 */
export function makeActor(options: FakeActorOptions = {}): FakeDhActor {
  const system = options.system ?? characterSystem();
  const items = options.items ?? [];
  const statuses = new Set(options.statuses ?? []);

  const apply = (updates: FoundryDhResourceUpdate[]): void => {
    for (const update of updates) {
      const resource =
        update.key === 'armor' ? system.armorScore : system.resources?.[update.key as 'hitPoints' | 'stress' | 'hope'];
      if (resource) {
        resource.value = Math.max(0, Math.min(resource.max ?? 0, (resource.value ?? 0) + update.value));
      }
    }
  };

  const modifyResource = jest.fn((updates: FoundryDhResourceUpdate[]): Promise<unknown> => {
    const stress = updates.find((update) => update.key === 'stress');
    const pool = system.resources?.stress;
    if (stress && pool && (pool.value ?? 0) + stress.value > (pool.max ?? 0)) {
      const hitPoints = updates.find((update) => update.key === 'hitPoints');
      if (hitPoints) {
        hitPoints.value += 1;
      } else {
        updates.push({ key: 'hitPoints', value: 1 });
      }
    }
    const snapshot = updates.map((update) => ({ ...update }));
    if (options.deferUpdates === true) {
      setTimeout(() => apply(snapshot), 30);
    } else {
      apply(snapshot);
    }
    return Promise.resolve(undefined);
  });

  const actor: FakeDhActor = {
    id: options.id ?? 'a1',
    ...(options.uuid !== undefined ? { uuid: options.uuid } : {}),
    name: options.name ?? 'Marlowe',
    type: options.type ?? 'character',
    system,
    items: { contents: items, get: (id: string) => items.find((item) => item.id === id) },
    statuses,
    rollTrait: jest.fn().mockResolvedValue(dualityContext(8, 5, 2)),
    diceRoll: jest.fn().mockResolvedValue(d20Context(12, 0)),
    calculateDamage: jest.fn((damage: number) => damage),
    takeDamage: jest.fn(async (args: FoundryDhDamageArgs): Promise<FoundryDhResourceUpdate[] | null> => {
      const updates: FoundryDhResourceUpdate[] = Object.entries(args.resources ?? {}).map(([key, value]) => ({
        key,
        value
      }));
      if (args.main) {
        const marks = severityOf(actor.calculateDamage(args.main.total, args.main.damageTypes) as number, system);
        const existing = updates.find((update) => update.key === 'hitPoints');
        if (existing) {
          existing.value += marks;
        } else {
          updates.push({ key: 'hitPoints', value: marks });
        }
      }
      await modifyResource(updates);
      return updates;
    }),
    modifyResource,
    toggleStatusEffect: jest.fn((statusId: string, toggle: { active?: boolean } = {}): Promise<unknown> => {
      if (toggle.active === false) {
        statuses.delete(statusId);
      } else {
        statuses.add(statusId);
      }
      return Promise.resolve(undefined);
    })
  };
  return actor;
}

export interface FakeGameOptions {
  actors?: FoundryDhActor[];
  scenes?: FoundryDhScene[];
  activeSceneId?: string | null;
  settings?: Record<string, unknown>;
  maxFear?: number;
}

/** A game whose settings live in a plain record keyed `scope.key`. */
export function makeGame(options: FakeGameOptions = {}): FoundryDhGame & { settingsStore: Record<string, unknown> } {
  const actors = options.actors ?? [makeActor()];
  const scenes = options.scenes ?? [];
  const store: Record<string, unknown> = { 'daggerheart.ResourcesFear': 0, ...options.settings };
  return {
    actors: { get: (id: string) => actors.find((actor) => actor.id === id) },
    scenes: {
      get: (id: string) => scenes.find((scene) => scene.id === id),
      active: scenes.find((scene) => scene.id === options.activeSceneId) ?? scenes[0] ?? null
    },
    settings: {
      get: (scope: string, key: string) => store[`${scope}.${key}`],
      set: jest.fn((scope: string, key: string, value: unknown) => {
        store[`${scope}.${key}`] = value;
        return Promise.resolve(value);
      })
    },
    i18n: { localize: (key: string) => (key === 'DAGGERHEART.GENERAL.reactionRoll' ? 'Reaction Roll' : key) },
    system: { id: 'daggerheart', version: '2.13.4', settings: { homebrew: { maxFear: options.maxFear ?? 12 } } },
    settingsStore: store
  };
}

export function makeScene(id: string, tokens: { id: string; name?: string; actor: FoundryDhActor | null }[]): FoundryDhScene {
  return {
    id,
    tokens: {
      get: (tokenId: string) => {
        const token = tokens.find((candidate) => candidate.id === tokenId);
        return token ? { id: token.id, name: token.name ?? token.id, actor: token.actor } : undefined;
      }
    }
  };
}

export interface FakeTracker extends FoundryDhCombatTracker {
  setCombatantSpotlight: jest.Mock;
  clearTurn: jest.Mock;
}

/** The system's tracker: `setCombatantSpotlight` toggles, exactly like the real one. */
export function makeTracker(combatants: FoundryDhCombatant[], spotlightId: string | null = null): FakeTracker {
  const combat = {
    id: 'c1',
    combatant: combatants.find((combatant) => combatant.id === spotlightId) ?? null,
    combatants: { get: (id: string) => combatants.find((combatant) => combatant.id === id), contents: combatants }
  };
  return {
    viewed: combat,
    setCombatantSpotlight: jest.fn((id: string) => {
      combat.combatant = combat.combatant?.id === id ? null : (combatants.find((combatant) => combatant.id === id) ?? null);
      return Promise.resolve(undefined);
    }),
    clearTurn: jest.fn(() => {
      combat.combatant = null;
      return Promise.resolve(undefined);
    })
  };
}
