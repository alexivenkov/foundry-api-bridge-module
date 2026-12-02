import { adversarySystem, byActor, makeActor, makeGame } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import { DaggerheartResourceGateway } from '@/systems/daggerheart/resources/infrastructure';

describe('DaggerheartResourceGateway.modifyResources', () => {
  it('hands signed deltas to the system and reports before and after', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartResourceGateway(makeGame({ actors: [actor] })).modifyResources(byActor, {
      hope: -1,
      hitPoints: 2,
      armor: 1
    });

    expect(actor.modifyResource).toHaveBeenCalledTimes(1);
    expect(outcome.before).toEqual({
      hitPoints: { value: 1, max: 6 },
      stress: { value: 2, max: 6 },
      hope: { value: 3, max: 6 },
      armor: { value: 0, max: 3 }
    });
    expect(outcome.after).toEqual({
      hitPoints: { value: 3, max: 6 },
      stress: { value: 2, max: 6 },
      hope: { value: 2, max: 6 },
      armor: { value: 1, max: 3 }
    });
  });

  it('reports the hit point the system marks when stress overflows', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartResourceGateway(makeGame({ actors: [actor] })).modifyResources(byActor, {
      stress: 5
    });
    expect(outcome.after.stress).toEqual({ value: 6, max: 6 });
    expect(outcome.after.hitPoints).toEqual({ value: 2, max: 6 });
  });

  it('waits for the unawaited update before reading the result', async () => {
    const actor = makeActor({ deferUpdates: true });
    const outcome = await new DaggerheartResourceGateway(makeGame({ actors: [actor] })).modifyResources(byActor, {
      hope: 2
    });
    expect(outcome.after.hope).toEqual({ value: 5, max: 6 });
  });

  it('refuses a resource the actor does not have', async () => {
    const actor = makeActor({ type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    await expect(
      new DaggerheartResourceGateway(makeGame({ actors: [actor] })).modifyResources(byActor, { hope: 1 })
    ).rejects.toThrow('Skeleton (adversary) has no hope. It has: hitPoints, stress');
    expect(actor.modifyResource).not.toHaveBeenCalled();
  });

  it('applies concurrent changes to one actor one after another', async () => {
    const actor = makeActor({ deferUpdates: true });
    const gateway = new DaggerheartResourceGateway(makeGame({ actors: [actor] }));
    const outcomes = await Promise.all([
      gateway.modifyResources(byActor, { hitPoints: 1 }),
      gateway.modifyResources(byActor, { hitPoints: 1 }),
      gateway.modifyResources(byActor, { hitPoints: 1 })
    ]);
    expect(outcomes.map((outcome) => outcome.after.hitPoints?.value)).toEqual([2, 3, 4]);
  });
});

describe('DaggerheartResourceGateway.fear', () => {
  it('reads the pool', async () => {
    const game = makeGame({ settings: { 'daggerheart.ResourcesFear': 4 } });
    await expect(new DaggerheartResourceGateway(game).fear('get', 0)).resolves.toEqual({ before: 4, value: 4, max: 12 });
    expect(game.settings?.set).not.toHaveBeenCalled();
  });

  it('adds up to the maximum and spends what is there', async () => {
    const game = makeGame({ settings: { 'daggerheart.ResourcesFear': 10 } });
    const gateway = new DaggerheartResourceGateway(game);
    await expect(gateway.fear('add', 5)).resolves.toEqual({ before: 10, value: 12, max: 12 });
    expect(game.settings?.set).toHaveBeenCalledWith('daggerheart', 'ResourcesFear', 12);
    await expect(gateway.fear('spend', 3)).resolves.toEqual({ before: 12, value: 9, max: 12 });
    await expect(gateway.fear('set', 2)).resolves.toEqual({ before: 9, value: 2, max: 12 });
  });

  it('refuses to overspend or to set past the maximum', async () => {
    const game = makeGame({ settings: { 'daggerheart.ResourcesFear': 1 }, maxFear: 6 });
    const gateway = new DaggerheartResourceGateway(game);
    await expect(gateway.fear('spend', 2)).rejects.toThrow('Not enough Fear: has 1, needs 2');
    await expect(gateway.fear('set', 7)).rejects.toThrow('Fear cannot exceed 6: got 7');
    expect(game.settings?.set).not.toHaveBeenCalled();
  });

  it('falls back to the Homebrew setting and then to the default maximum', async () => {
    const withSetting = makeGame({ settings: { 'daggerheart.Homebrew': { maxFear: 8 } } });
    delete withSetting.system;
    await expect(new DaggerheartResourceGateway(withSetting).fear('get', 0)).resolves.toMatchObject({ max: 8 });
    const bare = makeGame();
    delete bare.system;
    await expect(new DaggerheartResourceGateway(bare).fear('get', 0)).resolves.toMatchObject({ max: 12 });
  });
});
