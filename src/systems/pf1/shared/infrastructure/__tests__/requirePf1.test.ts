import { requirePf1 } from '../requirePf1';

type Globals = Record<string, unknown>;

function world(systemId: string, version: string | undefined, generation: number | undefined): void {
  (globalThis as Globals)['game'] = {
    system: { id: systemId, ...(version !== undefined ? { version } : {}) },
    ...(generation !== undefined ? { release: { generation } } : {})
  };
}

describe('requirePf1', () => {
  afterEach(() => {
    delete (globalThis as Globals)['game'];
  });

  it('accepts pf1 11.x on Foundry 12 and 13', () => {
    world('pf1', '11.11', 13);
    expect(() => requirePf1('pf1/roll-skill')).not.toThrow();
    world('pf1', '11.0', 12);
    expect(() => requirePf1('pf1/roll-skill')).not.toThrow();
  });

  it('refuses another system first', () => {
    world('pf2e', '7.0', 13);
    expect(() => requirePf1('pf1/roll-skill')).toThrow("Operation 'pf1/roll-skill' is not supported by game system 'pf2e'");
  });

  it('accepts pf1 12 on Foundry 14', () => {
    world('pf1', '12.0', 14);
    expect(() => requirePf1('pf1/roll-save')).not.toThrow();
  });

  it('refuses a pf1 line newer than 12', () => {
    world('pf1', '13.0', 15);
    expect(() => requirePf1('pf1/roll-save')).toThrow('pf1/roll-save supports pf1 11.x and 12.x; this world runs pf1 13.0');
  });

  it('does not guess when the version is unknown', () => {
    world('pf1', undefined, undefined);
    expect(() => requirePf1('pf1/use-item')).not.toThrow();
  });
});
