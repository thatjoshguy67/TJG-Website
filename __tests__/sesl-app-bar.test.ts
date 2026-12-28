import { appBarSnap, stateFor } from '../app/components/useSeslAppBar';

describe('SESL app bar', () => {
  it('changes the snap threshold when returning from below the bar', () => {
    expect(appBarSnap(47, 100, false, 0).target).toBe(100);
    expect(appBarSnap(47, 100, true, 0).target).toBe(0);
  });

  it('respects a recent fling and avoids a second long animation after momentum', () => {
    expect(appBarSnap(25, 100, false, 650)).toEqual({ target: 100, duration: 450 });
    expect(appBarSnap(74, 100, true, -2100)).toEqual({ target: 0, duration: 0 });
    expect(appBarSnap(96, 100, false, 0)).toEqual({ target: 100, duration: 0 });
  });

  it('settles fully expanded when the browser rounds the heading origin', () => {
    expect(stateFor(.25, 300, 220)).toMatchObject({ phase: 'expanded', extendedAlpha: 1 });
  });

  it('lets a short second scroll release the compact title regardless of fade height', () => {
    for (const range of [120, 170]) {
      expect(stateFor(range, 260, range)).toMatchObject({ phase: 'collapsed', compactAlpha: 1 });
      expect(stateFor(range + .5, 260, range).phase).toBe('collapsed');
      expect(stateFor(range + 1, 260, range)).toMatchObject({ phase: 'floating', compactAlpha: 0 });
    }
  });
});
