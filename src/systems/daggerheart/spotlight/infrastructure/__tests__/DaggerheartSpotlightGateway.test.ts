import type { SpotlightRequest } from '@/systems/daggerheart/spotlight/domain';
import { DaggerheartSpotlightGateway } from '@/systems/daggerheart/spotlight/infrastructure';
import { makeTracker } from '@/systems/daggerheart/shared/__tests__/daggerheartTestFixtures';

const COMBATANTS = [
  { id: 'cb1', name: 'Marlowe', tokenId: 't1', actorId: 'a1', system: { actionTokens: 3 } },
  { id: 'cb2', name: 'Skeleton', tokenId: 't2', actorId: 'adv' }
];

function request(overrides: Partial<SpotlightRequest>): SpotlightRequest {
  return { combatantId: undefined, tokenId: undefined, actorId: undefined, clear: false, ...overrides };
}

describe('DaggerheartSpotlightGateway', () => {
  it('gives the spotlight to a combatant', async () => {
    const tracker = makeTracker(COMBATANTS);
    await expect(new DaggerheartSpotlightGateway(tracker).setSpotlight(request({ combatantId: 'cb1' }))).resolves.toEqual({
      combatId: 'c1',
      spotlight: { combatantId: 'cb1', name: 'Marlowe', tokenId: 't1', actorId: 'a1', actionTokens: 3 },
      changed: true
    });
    expect(tracker.setCombatantSpotlight).toHaveBeenCalledWith('cb1');
  });

  it('finds the combatant by token or by actor', async () => {
    const tracker = makeTracker(COMBATANTS, 'cb1');
    const gateway = new DaggerheartSpotlightGateway(tracker);
    await expect(gateway.setSpotlight(request({ tokenId: 't2' }))).resolves.toMatchObject({
      spotlight: { combatantId: 'cb2', name: 'Skeleton' },
      changed: true
    });
    await expect(gateway.setSpotlight(request({ actorId: 'a1' }))).resolves.toMatchObject({
      spotlight: { combatantId: 'cb1' },
      changed: true
    });
  });

  it('does not toggle the spotlight off for the combatant who already holds it', async () => {
    const tracker = makeTracker(COMBATANTS, 'cb2');
    await expect(new DaggerheartSpotlightGateway(tracker).setSpotlight(request({ combatantId: 'cb2' }))).resolves.toMatchObject({
      spotlight: { combatantId: 'cb2' },
      changed: false
    });
    expect(tracker.setCombatantSpotlight).not.toHaveBeenCalled();
  });

  it('clears the spotlight', async () => {
    const tracker = makeTracker(COMBATANTS, 'cb1');
    const gateway = new DaggerheartSpotlightGateway(tracker);
    await expect(gateway.setSpotlight(request({ clear: true }))).resolves.toEqual({ combatId: 'c1', spotlight: null, changed: true });
    await expect(gateway.setSpotlight(request({ clear: true }))).resolves.toMatchObject({ changed: false });
    expect(tracker.clearTurn).toHaveBeenCalledTimes(1);
  });

  it('explains a missing combat or combatant', async () => {
    await expect(new DaggerheartSpotlightGateway(undefined).setSpotlight(request({ clear: true }))).rejects.toThrow(
      'No combat is open in the combat tracker'
    );
    const gateway = new DaggerheartSpotlightGateway(makeTracker(COMBATANTS));
    await expect(gateway.setSpotlight(request({ combatantId: 'cb9' }))).rejects.toThrow('Combatant not found in combat c1: cb9');
    await expect(gateway.setSpotlight(request({ tokenId: 't9' }))).rejects.toThrow('No combatant for token t9 in combat c1');
    await expect(gateway.setSpotlight(request({ actorId: 'zz' }))).rejects.toThrow('No combatant for actor zz in combat c1');
  });
});
