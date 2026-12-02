import { byActor, d20Context, dualityContext, makeActor, makeGame, makeScene } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import {
  expectedAfter,
  readDaggerheartResources,
  readRollContext,
  requireDaggerheart,
  resolveDaggerheartActor,
  runForActor,
  settleDaggerheartResources
} from '@/systems/daggerheart/shared/infrastructure';

type Globals = Record<string, unknown>;

describe('resolveDaggerheartActor', () => {
  it('resolves a world actor by id', () => {
    const actor = makeActor();
    expect(resolveDaggerheartActor(makeGame({ actors: [actor] }), byActor)).toEqual({ actor });
  });

  it('prefers the token and reports its id', () => {
    const tokenActor = makeActor({ id: 'synthetic', uuid: 'Scene.s1.Token.t1.Actor.a1' });
    const game = makeGame({ scenes: [makeScene('s1', [{ id: 't1', actor: tokenActor }])] });
    expect(resolveDaggerheartActor(game, { actorId: 'a1', tokenId: 't1', sceneId: undefined })).toEqual({
      actor: tokenActor,
      tokenId: 't1'
    });
  });

  it('explains what is missing', () => {
    const game = makeGame({ scenes: [makeScene('s1', [{ id: 't1', actor: null }])] });
    expect(() => resolveDaggerheartActor(game, { actorId: 'nope', tokenId: undefined, sceneId: undefined })).toThrow(
      'Actor not found: nope'
    );
    expect(() => resolveDaggerheartActor(game, { actorId: undefined, tokenId: 't9', sceneId: undefined })).toThrow(
      'Token not found on active scene: t9'
    );
    expect(() => resolveDaggerheartActor(game, { actorId: undefined, tokenId: 't1', sceneId: 's1' })).toThrow(
      'Token has no actor: t1'
    );
    expect(() => resolveDaggerheartActor(game, { actorId: undefined, tokenId: 't1', sceneId: 's2' })).toThrow(
      'Scene not found: s2'
    );
  });
});

describe('requireDaggerheart', () => {
  afterEach(() => {
    delete (globalThis as Globals)['game'];
  });

  function install(id: string, version: string, generation: number): void {
    (globalThis as Globals)['game'] = { system: { id, version }, release: { generation } };
  }

  it('accepts daggerheart 2.x on Foundry 14', () => {
    install('daggerheart', '2.13.4', 14);
    expect(() => requireDaggerheart('daggerheart/fear')).not.toThrow();
  });

  it('refuses another system', () => {
    install('dnd5e', '5.1.0', 14);
    expect(() => requireDaggerheart('daggerheart/fear')).toThrow(
      "Operation 'daggerheart/fear' is not supported by game system 'dnd5e'"
    );
  });

  it('refuses another system line or an older Foundry', () => {
    install('daggerheart', '1.9.0', 13);
    expect(() => requireDaggerheart('daggerheart/fear')).toThrow(
      'daggerheart/fear supports daggerheart 2.x on Foundry 14+; this world runs daggerheart 1.9.0 on Foundry 13'
    );
    install('daggerheart', '2.0.0', 13);
    expect(() => requireDaggerheart('daggerheart/fear')).toThrow(/on Foundry 13$/);
  });
});

describe('readRollContext', () => {
  it('reads a duality roll with Hope', () => {
    expect(readRollContext(dualityContext(9, 4, 2, { message: { id: 'm1' } }))).toEqual({
      kind: 'duality',
      total: 15,
      formula: '1d12 + 1d12 + 2',
      isCritical: false,
      hope: { faces: 12, value: 9 },
      fear: { faces: 12, value: 4 },
      result: 'hope',
      modifiers: [{ label: 'Agility', value: 2 }],
      messageId: 'm1'
    });
  });

  it('reads Fear, criticals, the advantage die and the verdict', () => {
    expect(readRollContext(dualityContext(3, 8)).result).toBe('fear');
    const critical = readRollContext(dualityContext(6, 6));
    expect(critical.result).toBe('critical');
    expect(critical.isCritical).toBe(true);

    const context = dualityContext(5, 4, 0);
    context.evaluated = { ...context.evaluated, dAdvantage: { total: 4, faces: 6 } };
    context.roll = { ...context.roll, difficulty: 12, success: true };
    expect(readRollContext(context)).toMatchObject({
      advantage: 'advantage',
      advantageDie: { faces: 6, value: 4 },
      difficulty: 12,
      isSuccess: true
    });

    const hindered = dualityContext(5, 4, 0);
    hindered.evaluated = { ...hindered.evaluated, dDisadvantage: { total: 2, faces: 6 } };
    expect(readRollContext(hindered)).toMatchObject({ advantage: 'disadvantage', advantageDie: { faces: 6, value: 2 } });
  });

  it('reads an adversary d20 and keeps the requested advantage mode', () => {
    expect(readRollContext(d20Context(20, 3), 'advantage')).toEqual({
      kind: 'd20',
      total: 23,
      formula: '1d20 + 3',
      isCritical: true,
      d20: 20,
      advantage: 'advantage',
      modifiers: []
    });
  });

  it('refuses a cancelled or unevaluated roll', () => {
    expect(() => readRollContext(undefined)).toThrow(/^Roll was cancelled/);
    expect(() => readRollContext({ evaluated: null })).toThrow('The system answered no evaluated roll');
  });
});

describe('resources', () => {
  it('reads only the resources the actor has', () => {
    expect(readDaggerheartResources(makeActor())).toEqual({
      hitPoints: { value: 1, max: 6 },
      stress: { value: 2, max: 6 },
      hope: { value: 3, max: 6 },
      armor: { value: 0, max: 3 }
    });
    const adversary = makeActor({
      type: 'adversary',
      system: { resources: { hitPoints: { value: 0, max: 5 }, stress: { value: 1, max: 3 } }, armorScore: { value: 0, max: 2 } }
    });
    expect(readDaggerheartResources(adversary)).toEqual({ hitPoints: { value: 0, max: 5 }, stress: { value: 1, max: 3 } });
  });

  it('computes clamped expectations and ignores unknown keys', () => {
    const before = readDaggerheartResources(makeActor());
    expect(
      expectedAfter(before, [
        { key: 'hitPoints', value: 9 },
        { key: 'hope', value: -5 },
        { key: 'stress', value: 1 },
        { key: 'stress', value: 1 },
        { key: 'fear', value: 1 }
      ])
    ).toEqual({ hitPoints: 6, hope: 0, stress: 4 });
  });

  it('waits for updates the system left unawaited', async () => {
    const actor = makeActor({ deferUpdates: true });
    await actor.modifyResource([{ key: 'hope', value: 1 }]);
    expect(actor.system.resources?.hope?.value).toBe(3);
    await settleDaggerheartResources(actor, { hope: 4 });
    expect(actor.system.resources?.hope?.value).toBe(4);
  });
});

describe('runForActor', () => {
  it('runs tasks for one actor in order and keeps going after a failure', async () => {
    const actor = makeActor({ uuid: 'Actor.a1' });
    const order: string[] = [];
    const slow = runForActor(actor, async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
      order.push('first');
    });
    const failing = runForActor(actor, () => {
      order.push('second');
      return Promise.reject(new Error('boom'));
    });
    const last = runForActor(actor, () => {
      order.push('third');
      return Promise.resolve('done');
    });
    await slow;
    await expect(failing).rejects.toThrow('boom');
    await expect(last).resolves.toBe('done');
    expect(order).toEqual(['first', 'second', 'third']);
  });
});
