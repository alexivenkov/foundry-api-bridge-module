import { numberedTokenName } from '..';

describe('numberedTokenName', () => {
  it('starts at one on a scene without tokens of the actor', () => {
    expect(numberedTokenName('Ogre', [])).toBe('Ogre (1)');
  });

  it('takes the lowest number no token carries', () => {
    expect(numberedTokenName('Ogre', ['Ogre (1)', 'Ogre (2)'])).toBe('Ogre (3)');
    expect(numberedTokenName('Ogre', ['Ogre (1)', 'Ogre (3)'])).toBe('Ogre (2)');
    expect(numberedTokenName('Ogre', ['Ogre (2)', 'Ogre (07)'])).toBe('Ogre (1)');
  });

  it('counts only the names that are this name with a number', () => {
    expect(numberedTokenName('Ogre', ['Ogre', 'Boss', 'Ogre (x)', 'Ogre Mage (1)', 'Angry Ogre (1)'])).toBe('Ogre (1)');
  });

  it('reads the name literally', () => {
    expect(numberedTokenName('Orc (Elite)', ['Orc (Elite) (1)'])).toBe('Orc (Elite) (2)');
    expect(numberedTokenName('A.B', ['AxB (1)'])).toBe('A.B (1)');
  });
});
