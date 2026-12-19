import type { ApplyDamageOptions } from '@/systems/daggerheart/damage/domain';
import { DaggerheartDamageGateway } from '@/systems/daggerheart/damage/infrastructure';
import { adversarySystem, byActor, characterSystem, makeActor, makeGame } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';

function options(overrides: Partial<ApplyDamageOptions> = {}): ApplyDamageOptions {
  return { damage: 8, types: ['physical'], armorSlots: 0, askPlayer: false, ...overrides };
}

describe('DaggerheartDamageGateway', () => {
  it('applies damage through the thresholds without opening the reduction dialog', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(byActor, options());

    expect(actor.takeDamage).toHaveBeenCalledWith({ main: { total: 8, damageTypes: ['physical'] } }, { isDirect: true });
    expect(outcome).toMatchObject({
      actorId: 'a1',
      applied: true,
      damage: 8,
      reducedDamage: 8,
      severity: 'major',
      hitPointsMarked: 2,
      stressMarked: 0,
      armorSlotsMarked: 0
    });
    expect(outcome.before.hitPoints).toEqual({ value: 1, max: 6 });
    expect(outcome.after.hitPoints).toEqual({ value: 3, max: 6 });
  });

  it('marks armor slots to lower the severity', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(
      byActor,
      options({ damage: 15, armorSlots: 1 })
    );

    expect(actor.takeDamage).toHaveBeenCalledWith(
      { main: { total: 15, damageTypes: ['physical'] }, resources: { hitPoints: -1, armor: 1 } },
      { isDirect: true }
    );
    expect(outcome).toMatchObject({ severity: 'severe', hitPointsMarked: 2, armorSlotsMarked: 1 });
    expect(outcome.after.armor).toEqual({ value: 1, max: 3 });
  });

  it('never marks more armor than the hit would mark hit points', async () => {
    const actor = makeActor();
    const outcome = await new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(
      byActor,
      options({ damage: 3, armorSlots: 2 })
    );
    expect(outcome).toMatchObject({ severity: 'minor', hitPointsMarked: 0, armorSlotsMarked: 1 });
  });

  it('refuses armor the character does not have left', async () => {
    const system = characterSystem();
    system.armorScore = { value: 3, max: 3 };
    const actor = makeActor({ system });
    await expect(
      new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(byActor, options({ armorSlots: 1 }))
    ).rejects.toThrow('Not enough armor slots: Marlowe has 0 unmarked, needs 1');
    expect(actor.takeDamage).not.toHaveBeenCalled();
  });

  it('reports the system\'s resistance and counts massive damage under the variant rule', async () => {
    const actor = makeActor();
    actor.calculateDamage.mockImplementation((damage: number) => Math.ceil(damage / 2));
    const resisted = await new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(
      byActor,
      options({ damage: 13, types: ['magical'] })
    );
    expect(actor.calculateDamage).toHaveBeenCalledWith(13, ['magical']);
    expect(resisted).toMatchObject({ reducedDamage: 7, severity: 'major', hitPointsMarked: 2 });

    const game = makeGame({
      actors: [makeActor()],
      settings: { 'daggerheart.VariantRules': { massiveDamage: { enabled: true } } }
    });
    await expect(new DaggerheartDamageGateway(game).applyDamage(byActor, options({ damage: 28 }))).resolves.toMatchObject({
      severity: 'massive'
    });
  });

  it('leaves the reduction to the owner when asked, and reports an unanswered dialog', async () => {
    const actor = makeActor();
    actor.takeDamage.mockResolvedValue([]);
    const outcome = await new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(
      byActor,
      options({ askPlayer: true })
    );
    expect(actor.takeDamage).toHaveBeenCalledWith(expect.anything(), { isDirect: false });
    expect(outcome).toMatchObject({ applied: false, hitPointsMarked: 0 });
  });

  it('reports a hit a hook cancelled', async () => {
    const actor = makeActor();
    actor.takeDamage.mockResolvedValue(null);
    await expect(
      new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(byActor, options())
    ).resolves.toMatchObject({ applied: false });
  });

  it('damages an adversary and refuses armor for it', async () => {
    const actor = makeActor({ type: 'adversary', name: 'Skeleton', system: adversarySystem() });
    const gateway = new DaggerheartDamageGateway(makeGame({ actors: [actor] }));
    await expect(gateway.applyDamage(byActor, options({ damage: 10 }))).resolves.toMatchObject({
      severity: 'severe',
      hitPointsMarked: 3
    });
    await expect(gateway.applyDamage(byActor, options({ armorSlots: 1 }))).rejects.toThrow(
      'Only characters reduce damage with armor; Skeleton is a adversary'
    );
  });

  it('refuses an actor with nothing to mark', async () => {
    const actor = makeActor({ type: 'environment', name: 'Cliffside', system: {} });
    await expect(
      new DaggerheartDamageGateway(makeGame({ actors: [actor] })).applyDamage(byActor, options())
    ).rejects.toThrow('Cliffside (environment) cannot take damage: it has no hit points or stress');
  });
});
