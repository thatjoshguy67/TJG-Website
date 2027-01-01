import { routeHasSearchFab, searchFab } from '../lib/searchFab';

describe('routeHasSearchFab', () => {
  it('keeps the FAB on the blog index, posts and post sections', () => {
    for (const path of ['/blog', '/blog/', '/blog/unit-12-essay', '/blog/getaway-driver-final-major-project/overview']) {
      expect(routeHasSearchFab(path)).toBe(true);
    }
  });

  it('offers standalone search on the feature flags page', () => {
    expect(routeHasSearchFab('/settings/feature-flags')).toBe(true);
    expect(routeHasSearchFab('/settings/feature-flags/')).toBe(true);
  });

  it('offers search on the showcase and full gallery, outside the individual examples', () => {
    for (const path of ['/playground', '/playground/', '/playground/all', '/playground/all/']) {
      expect(routeHasSearchFab(path)).toBe(true);
    }
    expect(routeHasSearchFab('/playground/switch')).toBe(false);
    expect(routeHasSearchFab('/playground/search-field')).toBe(false);
  });

  it('sends it away everywhere else', () => {
    for (const path of [null, '/', '/shop', '/settings', '/settings/feature-flags/extra', '/blogroll', '/blog/a/b/c']) {
      expect(routeHasSearchFab(path)).toBe(false);
    }
  });
});

describe('searchFab store', () => {
  it('ignores open() until a page owns the plate', () => {
    searchFab.open();
    expect(searchFab.getState().open).toBe(false);
  });

  it('opens through the registered plate and hands back after closing', () => {
    const focus = jest.fn();
    const unregister = searchFab.register(focus);
    searchFab.open();
    expect(focus).toHaveBeenCalledTimes(1);
    expect(searchFab.getState()).toMatchObject({ available: true, open: true, closing: false });

    searchFab.startClosing();
    expect(searchFab.getState()).toMatchObject({ open: true, closing: true });
    searchFab.close();
    expect(searchFab.getState()).toMatchObject({ open: false, closing: false });

    unregister();
    expect(searchFab.getState()).toMatchObject({ available: false, open: false });
  });

  it('lets a page with search turned off suppress the FAB, and restores it on unmount', () => {
    const restore = searchFab.suppress();
    expect(searchFab.getState().suppressed).toBe(true);
    restore();
    expect(searchFab.getState().suppressed).toBe(false);
  });

  it('only lets the current owner unregister', () => {
    const first = searchFab.register(jest.fn());
    const second = searchFab.register(jest.fn());
    first();
    expect(searchFab.getState().available).toBe(true);
    second();
    expect(searchFab.getState().available).toBe(false);
  });
});
