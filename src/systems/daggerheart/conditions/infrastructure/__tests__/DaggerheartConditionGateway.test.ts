import { byActor, makeActor, makeGame } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';
import { DaggerheartConditionGateway } from '@/systems/daggerheart/conditions/infrastructure';

const STATUS_IDS = ['vulnerable', 'hidden', 'restrained', 'deathMove', 'unconscious', 'defeated', 'dead'];

describe('DaggerheartConditionGateway', () => {
  it('enables a condition and lists what is active', async () => {
    const actor = makeActor({ statuses: ['hidden'] });
    const outcome = await new DaggerheartConditionGateway(makeGame({ actors: [actor] }), STATUS_IDS).setCondition(
      byActor,
      'vulnerable',
      true
    );
    expect(actor.toggleStatusEffect).toHaveBeenCalledWith('vulnerable', { active: true });
    expect(outcome).toEqual({
      actorId: 'a1',
      condition: 'vulnerable',
      active: true,
      changed: true,
      conditions: ['hidden', 'vulnerable']
    });
  });

  it('disables a condition, matching the id case-insensitively', async () => {
    const actor = makeActor({ statuses: ['deathMove'] });
    const outcome = await new DaggerheartConditionGateway(makeGame({ actors: [actor] }), STATUS_IDS).setCondition(
      byActor,
      'DEATHMOVE',
      false
    );
    expect(actor.toggleStatusEffect).toHaveBeenCalledWith('deathMove', { active: false });
    expect(outcome).toMatchObject({ condition: 'deathMove', active: false, changed: true, conditions: [] });
  });

  it('does not touch a condition already in the wanted state', async () => {
    const actor = makeActor({ statuses: ['restrained'] });
    const outcome = await new DaggerheartConditionGateway(makeGame({ actors: [actor] }), STATUS_IDS).setCondition(
      byActor,
      'restrained',
      true
    );
    expect(actor.toggleStatusEffect).not.toHaveBeenCalled();
    expect(outcome).toMatchObject({ active: true, changed: false });
  });

  it('reports a condition the system did not apply', async () => {
    const actor = makeActor();
    actor.toggleStatusEffect.mockResolvedValue(undefined);
    const outcome = await new DaggerheartConditionGateway(makeGame({ actors: [actor] }), STATUS_IDS).setCondition(
      byActor,
      'hidden',
      true
    );
    expect(outcome).toMatchObject({ active: false, changed: false });
  });

  it('answers the valid ids for an unknown condition', async () => {
    const actor = makeActor();
    await expect(
      new DaggerheartConditionGateway(makeGame({ actors: [actor] }), STATUS_IDS).setCondition(byActor, 'prone', true)
    ).rejects.toThrow(
      'Unknown Daggerheart condition: prone. Valid conditions: vulnerable, hidden, restrained, deathMove, unconscious, defeated, dead'
    );
    expect(actor.toggleStatusEffect).not.toHaveBeenCalled();
  });
});
