"use client";
import { localPreferences, sessionPreferences } from '../../lib/browserStorage';
import { rememberSettingsReturnPath } from '../../lib/settingsNavigation';
import Link from "next/link";
import { DrawerTip } from './ui/Hints';
import ShortcutPopover from "./ShortcutPopover";
import { isKeyboardInput } from "../../lib/keyboard";
import { usePathname, useRouter } from 'next/navigation';
import { Suspense, createContext, lazy, useContext, useEffect, useLayoutEffect, useMemo, useRef, useState, useCallback } from 'react';
import type {
  CSSProperties,
  KeyboardEvent,
  MouseEvent,
  PointerEvent as ReactPointerEvent,
  ReactNode,
  Ref,
} from 'react';
import { useBlogEnabled } from './BlogFlagProvider';
import { HomeIcon, ShopIcon, BlogIcon, ContactIcon } from './NavIcons';
import MobileSearchFab from './MobileSearchFab';
import { useOverlayDismiss } from './ui/useOverlayDismiss';
import { useCompactMobileNav } from './useCompactMobileNav';
import { routeHasSearchFab, useSearchFab } from '../../lib/searchFab';
import { Drawer, Settings } from '@thatjoshguy/oneui-icons';
import { useSesl, useTheme } from './ThemeProvider';

const LazySmoothCorners = lazy(() => import('@lisse/react').then((module) => ({
  default: module.SmoothCorners,
})));

// Context to share collapsed state
export const NavCollapseContext = createContext({ collapsed: true, setCollapsed: (_: boolean) => {} });

export function useNavCollapse() {
  return useContext(NavCollapseContext);
}

interface NavigationClientProps {
  compactMobileNav?: boolean;
  hideMobile?: boolean;
  hideDesktop?: boolean;
  showBlog?: boolean;
}

const MOBILE_NAV_TRANSITION_KEY = 'mobile-nav-transition';
const MOBILE_NAV_ANIMATION_MS = 560;
const MOBILE_NAV_TRANSITION_TTL = 1500;
const SIDEBAR_WIDTH_STORAGE_KEY = 'tjg-website-sidebar-expanded-width';
const SIDEBAR_MIN_EXPANDED_WIDTH = 160;
const SIDEBAR_MAX_EXPANDED_WIDTH = 360;
const SIDEBAR_CONTENT_GUTTER = 18;
const RAIL_WIDTH = 72;
const DRAWER_WIDTH = 300;

// Both ResponsivePaneElevation curves have control points (x, y), (0, 1).
// Their input is the visible fraction, including during a drag or reversal.
function paneAlpha(fraction: number, x: number, y: number) {
  if (fraction <= 0) return 0;
  if (fraction >= 1) return 1;
  let low = 0, high = 1;
  for (let i = 0; i < 12; i++) {
    const t = (low + high) / 2;
    if (3 * (1 - t) ** 2 * t * x + t ** 3 < fraction) low = t;
    else high = t;
  }
  const t = (low + high) / 2;
  return 3 * (1 - t) ** 2 * t * y + t ** 2 * (3 - 2 * t);
}

const DESKTOP_NAV_CORNERS = {
  radius: 12,
  curve: 'squircle' as const,
  smoothing: 0.6,
  preserveSmoothing: true,
};

const SESL_NAV_CORNERS = { ...DESKTOP_NAV_CORNERS, radius: 8 };

type PendingMobileNavTransition = {
  fromHref: string;
  toHref: string;
  createdAt: number;
};

function MobileNavTab({
  href,
  isSelected,
  onClick,
  onNavigateIntent,
  tabRef,
  children
}: {
  href: string;
  isSelected: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onNavigateIntent?: () => void;
  tabRef?: Ref<HTMLAnchorElement>;
  children: ReactNode;
}) {
  return (
    <Link
      ref={tabRef}
      href={href}
      prefetch={false}
      className={`mobile-nav-tab${isSelected ? ' mobile-nav-tab--active' : ''}`}
      aria-current={isSelected ? 'page' : undefined}
      onClick={onClick}
      onFocus={onNavigateIntent}
      onMouseEnter={onNavigateIntent}
      onPointerDown={onNavigateIntent}
    >
      <div className="mobile-nav-tab-content">
        {children}
      </div>
    </Link>
  );
}

function DesktopNavButton({
  href,
  isSelected,
  indicatorManaged = false,
  suppressHover = false,
  onClick,
  onNavigateIntent,
  tabRef,
  children
}: {
  href: string;
  isSelected: boolean;
  indicatorManaged?: boolean;
  suppressHover?: boolean;
  onClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
  onNavigateIntent?: () => void;
  tabRef?: (element: HTMLAnchorElement | null) => void;
  children: ReactNode;
}) {
  const { cornerSmoothing, cornerSmoothingAvailable, cornerSmoothingSupported, hydrated, seslRedesign } = useTheme();
  const link = (
    <Link
      ref={tabRef}
      href={href}
      prefetch={false}
      className={`${isSelected ? 'nav-icon-container-selected' : 'nav-icon-container'}${indicatorManaged ? ' desktop-nav-core-tab' : ''}`}
      aria-current={isSelected ? 'page' : undefined}
      data-hover-suppressed={suppressHover || undefined}
      onClick={onClick}
      onFocus={onNavigateIntent}
      onMouseEnter={onNavigateIntent}
      onPointerDown={onNavigateIntent}
      data-no-smooth-corners=""
    >
      <div className="desktop-nav-content">
        {children}
      </div>
    </Link>
  );

  if (!hydrated || !cornerSmoothingAvailable || !cornerSmoothingSupported || !cornerSmoothing) {
    return link;
  }

  return (
    <Suspense fallback={link}>
      <LazySmoothCorners
        asChild
        autoEffects={false}
        corners={seslRedesign ? SESL_NAV_CORNERS : DESKTOP_NAV_CORNERS}
      >
        {link}
      </LazySmoothCorners>
    </Suspense>
  );
}

export default function NavigationClient({
  compactMobileNav = false,
  hideMobile = false,
  hideDesktop = false,
  showBlog: propShowBlog = false
}: NavigationClientProps) {
  const pathname = usePathname();
  useEffect(() => {
    // Back/Forward restores the scroll offset in the same task as popstate.
    // Let the browser place the viewport before paint, without a smooth scroll.
    const root = document.documentElement;
    let frame = 0;
    const clear = () => { delete root.dataset.restoringHistory; };
    const restore = () => {
      root.dataset.restoringHistory = '';
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(clear);
    };
    window.addEventListener('popstate', restore, true);
    return () => {
      window.removeEventListener('popstate', restore, true);
      cancelAnimationFrame(frame);
      clear();
    };
  }, []);
  useEffect(() => {
    rememberSettingsReturnPath(window.location.href);
  }, [pathname]);
  const router = useRouter();
  const serverBlogEnabled = useBlogEnabled();
  const desktopNavRef = useRef<HTMLElement | null>(null);
  const shadowRef = useRef<HTMLDivElement | null>(null);
  const desktopNavItemRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const previousDesktopNavIndexRef = useRef<number | null>(null);
  const previousDesktopNavCountRef = useRef<number | null>(null);
  const previousDesktopIndicatorLayoutRef = useRef<{ left: number; top: number; width: number; height: number } | null>(null);
  const sidebarResizePointerIdRef = useRef<number | null>(null);
  const resizeHandle = useRef<HTMLDivElement>(null);
  const drawerDrag = useRef({ start: 0, width: 0, requested: 0 });
  const sidebarResizeBoundsRef = useRef({
    min: SIDEBAR_MIN_EXPANDED_WIDTH,
    max: SIDEBAR_MAX_EXPANDED_WIDTH,
  });
  const mobileNavRailRef = useRef<HTMLDivElement | null>(null);
  const mobileNavTabRefs = useRef<Array<HTMLAnchorElement | null>>([]);
  const previousMobileNavIndexRef = useRef<number | null>(null);
  const previousMobileNavCountRef = useRef<number | null>(null);
  const previousMobileIndicatorLayoutRef = useRef<{ left: number; width: number } | null>(null);
  const mobileNavigationFrameRef = useRef<number | null>(null);
  const [mobileIndicatorState, setMobileIndicatorState] = useState({
    animationKey: 0,
    direction: 1,
    hasMounted: false,
    instant: true,
  });
  const [optimisticMobileNavIndex, setOptimisticMobileNavIndex] = useState<number | null>(null);
  const [mobileIndicatorLayout, setMobileIndicatorLayout] = useState({
    left: 0,
    width: 0,
  });
  const [desktopIndicatorState, setDesktopIndicatorState] = useState({
    animationKey: 0,
    direction: 1,
    hasMounted: false,
    instant: true,
  });
  const [desktopNavIsResizing, setDesktopNavIsResizing] = useState(false);
  const [desktopNavIsDragging, setDesktopNavIsDragging] = useState(false);
  const [optimisticDesktopNavIndex, setOptimisticDesktopNavIndex] = useState<number | null>(null);
  const [hoverSuppressedDesktopNavIndex, setHoverSuppressedDesktopNavIndex] = useState<number | null>(null);
  const [desktopIndicatorLayout, setDesktopIndicatorLayout] = useState({
    left: 0,
    top: 0,
    width: 0,
    height: 0,
  });
  
  // Use Vercel Flags value from context (layout), fall back to static config
  const defaultEnabled = serverBlogEnabled ?? true;
  
  const { open: searchFabOpen, closing: searchFabClosing, suppressed: searchFabSuppressed } = useSearchFab();
  const sesl = useSesl();
  const searchFabRoute = sesl && routeHasSearchFab(pathname);
  const searchFabAvailable = searchFabRoute && !searchFabSuppressed;
  const [collapsed, setCollapsed] = useState(true);
  const [expandedSidebarWidth, setExpandedSidebarWidth] = useState<number | null>(() => {
    if (typeof window === 'undefined') {
      return null;
    }

    const storedWidth = Number.parseFloat(localPreferences.getItem(SIDEBAR_WIDTH_STORAGE_KEY) ?? '');
    return Number.isFinite(storedWidth) ? storedWidth : null;
  });
  const [showBlog, setShowBlog] = useState(() => {
    if (typeof window !== 'undefined') {
      // Check cookie override from Feature Flags page first
      const cookieMatch = document.cookie.split('; ').find(c => c.startsWith('ff-blog-enabled='));
      if (cookieMatch) {
        return cookieMatch.split('=')[1] === 'true' || propShowBlog;
      }
      // Fall back to legacy localStorage override
      const localStorageValue = localPreferences.getItem('college-blogs-enabled');
      if (localStorageValue !== null) {
        return localStorageValue === 'true' || propShowBlog;
      }
      return defaultEnabled || propShowBlog;
    }
    return defaultEnabled || propShowBlog;
  });

  useEffect(() => {
    const checkBlogFlag = () => {
      if (typeof window !== 'undefined') {
        // Check cookie override from Feature Flags page first
        const cookieMatch = document.cookie.split('; ').find(c => c.startsWith('ff-blog-enabled='));
        if (cookieMatch) {
          setShowBlog(cookieMatch.split('=')[1] === 'true' || propShowBlog);
          return;
        }
        // Fall back to legacy localStorage override
        const localStorageValue = localPreferences.getItem('college-blogs-enabled');
        const enabled = localStorageValue !== null
          ? localStorageValue === 'true'
          : defaultEnabled;
        setShowBlog(enabled || propShowBlog);
      }
    };

    checkBlogFlag();

    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === 'college-blogs-enabled') {
        checkBlogFlag();
      }
    };
    window.addEventListener('storage', handleStorageChange);

    const handleBlogEnabled = () => checkBlogFlag();
    const handleBlogDisabled = () => checkBlogFlag();
    window.addEventListener('college-blogs-enabled', handleBlogEnabled);
    window.addEventListener('college-blogs-disabled', handleBlogDisabled);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('college-blogs-enabled', handleBlogEnabled);
      window.removeEventListener('college-blogs-disabled', handleBlogDisabled);
    };
  }, [propShowBlog, defaultEnabled]);

  useLayoutEffect(() => {
    if (hideDesktop) {
      return;
    }

    const phone = window.matchMedia('(max-width: 699px)');
    const closeDrawer = () => { if (phone.matches) setCollapsed(true); };
    phone.addEventListener('change', closeDrawer);
    return () => phone.removeEventListener('change', closeDrawer);
  }, [hideDesktop]);

  useLayoutEffect(() => {
    const nav = desktopNavRef.current;
    const shadow = shadowRef.current;
    if (!sesl || !nav || !shadow || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      const width = entry.borderBoxSize?.[0]?.inlineSize ?? entry.contentRect.width;
      const fraction = (width - RAIL_WIDTH) / ((expandedSidebarWidth ?? DRAWER_WIDTH) - RAIL_WIDTH);
      nav.style.setProperty('--pane-alpha', String(paneAlpha(fraction, .22, .25)));
      shadow.style.opacity = String(paneAlpha(fraction, .03, .86));
    });
    observer.observe(nav);
    return () => {
      observer.disconnect();
      nav.style.removeProperty('--pane-alpha');
      shadow.style.removeProperty('opacity');
    };
  }, [sesl, hideDesktop, expandedSidebarWidth]);

  // Full-bleed content and page gutters always reserve only the rail.
  const railLayout = sesl || collapsed;
  useLayoutEffect(() => {
    if (hideDesktop) return;
    document.body.classList.toggle('nav-collapsed', railLayout);
    return () => document.body.classList.remove('nav-collapsed');
  }, [railLayout, hideDesktop]);

  const applySidebarWidth = useCallback((width: number | null) => {
    const value = width === null ? '' : width + 'px';
    if (sesl) {
      // Keep drag updates local to the two fixed layers.
      desktopNavRef.current?.style.setProperty('--sidebar-width', value);
      shadowRef.current?.style.setProperty('--sidebar-width', value);
      return;
    }
    document.body.style.setProperty('--sidebar-width', value);
    document.body.style.setProperty('--sidebar-content-offset', width === null ? '' : (width + SIDEBAR_CONTENT_GUTTER) + 'px');
    document.body.classList.toggle('sidebar-custom-width', width !== null);
  }, [sesl]);

  useLayoutEffect(() => {
    if (hideDesktop) return;
    applySidebarWidth(expandedSidebarWidth);
    return () => applySidebarWidth(null);
  }, [expandedSidebarWidth, hideDesktop, applySidebarWidth]);

  useEffect(() => {
    return () => {
      if (mobileNavigationFrameRef.current !== null) {
        cancelAnimationFrame(mobileNavigationFrameRef.current);
      }
      document.body.style.removeProperty('cursor');
      document.body.style.removeProperty('user-select');
    };
  }, []);

  useEffect(() => {
    setOptimisticDesktopNavIndex(null);
    setOptimisticMobileNavIndex(null);
    setCollapsed(true);
  }, [pathname]);

  const desktopNavItems = useMemo(() => [
    {
      href: '/',
      label: 'Home',
      matchesPath: pathname === '/',
      icon: (selected: boolean) => <HomeIcon selected={selected} />,
    },
    {
      href: '/shop',
      label: 'Shop',
      matchesPath: pathname === '/shop',
      icon: (selected: boolean) => <ShopIcon selected={selected} />,
    },
    ...(showBlog ? [{
      href: '/blog',
      label: 'Blog',
      matchesPath: pathname === '/blog' || pathname?.startsWith('/blog/'),
      icon: (selected: boolean) => <BlogIcon selected={selected} />,
    }] : []),
    {
      href: '/contact',
      label: 'Contact',
      matchesPath: pathname === '/contact',
      icon: (selected: boolean) => <ContactIcon selected={selected} />,
    },
  ], [pathname, showBlog]);
  const activeDesktopNavIndex = desktopNavItems.findIndex((item) => item.matchesPath);
  const displayedDesktopNavIndex = optimisticDesktopNavIndex ?? activeDesktopNavIndex;
  const desktopNavCount = desktopNavItems.length;
  desktopNavItemRefs.current.length = desktopNavCount;

  useEffect(() => {
    if (!hideDesktop && displayedDesktopNavIndex >= 0) {
      return;
    }

    previousDesktopNavIndexRef.current = null;
    previousDesktopNavCountRef.current = null;
    previousDesktopIndicatorLayoutRef.current = null;
    desktopNavItemRefs.current = [];
    setOptimisticDesktopNavIndex(null);
    setDesktopIndicatorState((state) => ({
      ...state,
      hasMounted: false,
      instant: true,
    }));
  }, [displayedDesktopNavIndex, hideDesktop]);

  useLayoutEffect(() => {
    // The sidebar's width transition fires ResizeObserver on every animation
    // frame. Measuring the active tab during that transition forces repeated
    // layouts and React renders, even though the indicator is intentionally
    // frozen until the resize has finished.
    if (sesl || hideDesktop || displayedDesktopNavIndex < 0 || desktopNavIsResizing) {
      return;
    }

    const measureTabAtIndex = (index: number) => {
      const nav = desktopNavRef.current;
      const activeTab = desktopNavItemRefs.current[index];

      if (!nav || !activeTab || nav.offsetWidth === 0 || activeTab.offsetWidth === 0) {
        return null;
      }

      let left = activeTab.offsetLeft;
      let top = activeTab.offsetTop;
      let offsetParent = activeTab.offsetParent as HTMLElement | null;

      while (offsetParent && offsetParent !== nav) {
        left += offsetParent.offsetLeft;
        top += offsetParent.offsetTop;
        offsetParent = offsetParent.offsetParent as HTMLElement | null;
      }

      return {
        left,
        top,
        width: activeTab.offsetWidth,
        height: activeTab.offsetHeight,
      };
    };

    const updateDesktopIndicatorLayout = () => {
      const nextLayout = measureTabAtIndex(displayedDesktopNavIndex);

      if (!nextLayout) {
        return;
      }

      setDesktopIndicatorLayout((layout) => {
        if (
          layout.left === nextLayout.left &&
          layout.top === nextLayout.top &&
          layout.width === nextLayout.width &&
          layout.height === nextLayout.height
        ) {
          return layout;
        }
        return nextLayout;
      });
      previousDesktopIndicatorLayoutRef.current = nextLayout;
    };

    const observeDesktopNavLayout = () => {
      const resizeObserver = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateDesktopIndicatorLayout)
        : null;

      if (resizeObserver && desktopNavRef.current) {
        resizeObserver.observe(desktopNavRef.current);
      }

      window.addEventListener('resize', updateDesktopIndicatorLayout);

      return () => {
        resizeObserver?.disconnect();
        window.removeEventListener('resize', updateDesktopIndicatorLayout);
      };
    };

    const nextLayout = measureTabAtIndex(displayedDesktopNavIndex);

    if (!nextLayout) {
      return observeDesktopNavLayout();
    }

    const previousIndex = previousDesktopNavIndexRef.current;
    const previousCount = previousDesktopNavCountRef.current;
    const previousLayout = previousDesktopIndicatorLayoutRef.current;
    const countChanged = previousCount !== null && previousCount !== desktopNavCount;
    const canAnimate = Boolean(
      previousLayout &&
      previousIndex !== null &&
      previousIndex >= 0 &&
      previousIndex !== displayedDesktopNavIndex &&
      !countChanged
    );

    setDesktopIndicatorLayout(nextLayout);

    if (canAnimate && previousIndex !== null) {
      const direction = displayedDesktopNavIndex > previousIndex ? 1 : -1;
      setDesktopIndicatorState((state) => ({
        animationKey: state.animationKey + 1,
        direction,
        hasMounted: true,
        instant: false,
      }));
    } else {
      const sameMeasuredTarget = Boolean(
        previousLayout &&
        previousIndex === displayedDesktopNavIndex &&
        previousLayout.left === nextLayout.left &&
        previousLayout.top === nextLayout.top &&
        previousLayout.width === nextLayout.width &&
        previousLayout.height === nextLayout.height
      );

      setDesktopIndicatorState((state) => ({
        ...state,
        hasMounted: true,
        instant: state.hasMounted && sameMeasuredTarget ? state.instant : true,
      }));
    }

    previousDesktopNavIndexRef.current = displayedDesktopNavIndex;
    previousDesktopNavCountRef.current = desktopNavCount;
    previousDesktopIndicatorLayoutRef.current = nextLayout;

    return observeDesktopNavLayout();
  }, [desktopNavCount, desktopNavIsResizing, desktopNavItems, displayedDesktopNavIndex, hideDesktop, sesl]);

  useLayoutEffect(() => {
    if (hoverSuppressedDesktopNavIndex === null || optimisticDesktopNavIndex !== null) return;

    // A cached route can commit before the selection pill reaches its target.
    // Wait for the actual animations, including reduced-motion/cancelled ones.
    const indicator = desktopNavRef.current?.querySelector('.desktop-nav-indicator');
    const animations = indicator?.getAnimations({ subtree: true }) ?? [];
    let cancelled = false;
    void Promise.allSettled(animations.map(animation => animation.finished)).then(() => {
      if (!cancelled) setHoverSuppressedDesktopNavIndex(null);
    });
    return () => { cancelled = true; };
  }, [desktopIndicatorState.animationKey, desktopIndicatorState.instant, hoverSuppressedDesktopNavIndex, optimisticDesktopNavIndex]);

  const mobileNavItems = useMemo(() => [
    {
      href: '/',
      label: 'Home',
      matchesPath: pathname === '/',
      icon: (selected: boolean) => <HomeIcon selected={selected} />,
    },
    {
      href: '/shop',
      label: 'Shop',
      matchesPath: pathname === '/shop',
      icon: (selected: boolean) => <ShopIcon selected={selected} />,
    },
    ...(showBlog ? [{
      href: '/blog',
      label: 'Blog',
      matchesPath: pathname === '/blog' || pathname?.startsWith('/blog/'),
      icon: (selected: boolean) => <BlogIcon selected={selected} />,
    }] : []),
    {
      href: '/contact',
      label: 'Contact',
      matchesPath: pathname === '/contact',
      icon: (selected: boolean) => <ContactIcon selected={selected} />,
    },
  ], [pathname, showBlog]);
  const activeMobileNavIndex = mobileNavItems.findIndex((item) => item.matchesPath);
  const displayedMobileNavIndex = optimisticMobileNavIndex
    ?? (activeMobileNavIndex >= 0
      ? activeMobileNavIndex
      : previousMobileNavIndexRef.current ?? 0);
  const mobileNavCount = mobileNavItems.length;
  const shouldHideMobileNav = hideMobile || Boolean(
    pathname?.startsWith('/blog/') ||
    pathname?.startsWith('/settings') ||
    pathname === '/playground' ||
    pathname?.startsWith('/playground/') ||
    pathname?.startsWith('/work/')
  );
  useCompactMobileNav(mobileNavRailRef, compactMobileNav && !shouldHideMobileNav && !searchFabOpen, pathname);
  mobileNavTabRefs.current.length = mobileNavCount;

  useEffect(() => {
    if (!shouldHideMobileNav) {
      return;
    }

    previousMobileNavIndexRef.current = null;
    previousMobileNavCountRef.current = null;
    previousMobileIndicatorLayoutRef.current = null;
    mobileNavTabRefs.current = [];
    setOptimisticMobileNavIndex(null);
    if (!sesl) setMobileIndicatorState((state) => ({
      ...state,
      hasMounted: false,
      instant: true,
    }));
  }, [sesl, shouldHideMobileNav]);

  useLayoutEffect(() => {
    if (sesl || shouldHideMobileNav || displayedMobileNavIndex < 0) {
      return;
    }

    const measureTabAtIndex = (index: number) => {
      const rail = mobileNavRailRef.current;
      const activeTab = mobileNavTabRefs.current[index];

      if (!rail || !activeTab || rail.offsetWidth === 0 || activeTab.offsetWidth === 0) {
        return null;
      }

      return {
        left: activeTab.offsetLeft,
        width: activeTab.offsetWidth,
      };
    };

    const measureActiveTab = () => measureTabAtIndex(displayedMobileNavIndex);

    const updateMobileIndicatorLayout = () => {
      const nextLayout = measureActiveTab();

      if (!nextLayout) {
        return;
      }

      setMobileIndicatorLayout((layout) => {
        if (layout.left === nextLayout.left && layout.width === nextLayout.width) {
          return layout;
        }
        return nextLayout;
      });

      previousMobileIndicatorLayoutRef.current = nextLayout;
    };

    const observeMobileNavLayout = () => {
      const resizeObserver = typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateMobileIndicatorLayout)
        : null;

      if (resizeObserver && mobileNavRailRef.current) {
        resizeObserver.observe(mobileNavRailRef.current);
      }

      window.addEventListener('resize', updateMobileIndicatorLayout);

      return () => {
        resizeObserver?.disconnect();
        window.removeEventListener('resize', updateMobileIndicatorLayout);
      };
    };

    const nextLayout = measureActiveTab();

    if (!nextLayout) {
      return observeMobileNavLayout();
    }

    const previousIndex = previousMobileNavIndexRef.current;
    const previousCount = previousMobileNavCountRef.current;
    let previousLayout = previousMobileIndicatorLayoutRef.current;
    let transitionFromIndex = previousIndex;
    const countChanged = previousCount !== null && previousCount !== mobileNavCount;
    let pendingTransition: PendingMobileNavTransition | null = null;

    if (typeof window !== 'undefined') {
      try {
        const pendingValue = sessionPreferences.getItem(MOBILE_NAV_TRANSITION_KEY);
        pendingTransition = pendingValue ? JSON.parse(pendingValue) as PendingMobileNavTransition : null;
      } catch {
        pendingTransition = null;
      }
    }

    const transitionToHref = displayedMobileNavIndex >= 0
      ? mobileNavItems[displayedMobileNavIndex]?.href
      : null;
    const pathMatchesDisplayedIndex = activeMobileNavIndex === displayedMobileNavIndex;
    const pendingAge = pendingTransition
      ? pendingTransition.createdAt > 1_000_000_000_000
        ? Date.now() - pendingTransition.createdAt
        : performance.now() - pendingTransition.createdAt
      : Number.POSITIVE_INFINITY;
    const pendingIsFresh = pendingAge < MOBILE_NAV_TRANSITION_TTL;
    const pendingMatchesRoute = Boolean(
      pendingTransition &&
      pendingIsFresh &&
      pathMatchesDisplayedIndex &&
      transitionToHref &&
      pendingTransition.toHref === transitionToHref
    );

    if (pendingTransition && !pendingIsFresh && typeof window !== 'undefined') {
      sessionPreferences.removeItem(MOBILE_NAV_TRANSITION_KEY);
    }

    if (pendingMatchesRoute && pendingTransition) {
      const fromIndex = mobileNavItems.findIndex((item) => item.href === pendingTransition.fromHref);
      const fromLayout = fromIndex >= 0 ? measureTabAtIndex(fromIndex) : null;
      const shouldReplayRouteTransition = previousIndex !== displayedMobileNavIndex
        && pendingAge < MOBILE_NAV_ANIMATION_MS;

      if (shouldReplayRouteTransition && fromIndex >= 0 && fromLayout && fromIndex !== displayedMobileNavIndex) {
        transitionFromIndex = fromIndex;
        previousLayout = fromLayout;
      }

      if (typeof window !== 'undefined') {
        sessionPreferences.removeItem(MOBILE_NAV_TRANSITION_KEY);
      }
    }

    const canAnimate = Boolean(
      previousLayout &&
      transitionFromIndex !== null &&
      transitionFromIndex >= 0 &&
      transitionFromIndex !== displayedMobileNavIndex &&
      !countChanged
    );

    if (canAnimate && previousLayout) {
      const direction = displayedMobileNavIndex > transitionFromIndex! ? 1 : -1;

      if (pendingMatchesRoute) {
        setMobileIndicatorLayout(previousLayout);
        setMobileIndicatorState((state) => ({
          ...state,
          direction,
          hasMounted: true,
          instant: true,
        }));

        mobileNavigationFrameRef.current = requestAnimationFrame(() => {
          mobileNavigationFrameRef.current = null;
          setMobileIndicatorLayout(nextLayout);
          setMobileIndicatorState((state) => ({
            animationKey: state.animationKey + 1,
            direction,
            hasMounted: true,
            instant: false,
          }));
        });
      } else {
        setMobileIndicatorLayout(nextLayout);
        setMobileIndicatorState((state) => ({
          animationKey: state.animationKey + 1,
          direction,
          hasMounted: true,
          instant: false,
        }));
      }
    } else {
      const sameMeasuredTarget = Boolean(
        previousLayout &&
        previousIndex === displayedMobileNavIndex &&
        previousLayout.left === nextLayout.left &&
        previousLayout.width === nextLayout.width
      );

      setMobileIndicatorLayout(nextLayout);
      setMobileIndicatorState((state) => ({
        ...state,
        hasMounted: true,
        instant: state.hasMounted && sameMeasuredTarget ? state.instant : true,
      }));
    }

    previousMobileNavIndexRef.current = displayedMobileNavIndex;
    previousMobileNavCountRef.current = mobileNavCount;
    previousMobileIndicatorLayoutRef.current = nextLayout;

    return observeMobileNavLayout();
  }, [activeMobileNavIndex, displayedMobileNavIndex, mobileNavCount, mobileNavItems, sesl, shouldHideMobileNav]);

  const handleDesktopNavClick = (event: MouseEvent<HTMLAnchorElement>, index: number) => {
    if (
      event.defaultPrevented ||
      (typeof event.button === 'number' && event.button !== 0) ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      index === displayedDesktopNavIndex
    ) {
      return;
    }

    if (!sesl) setHoverSuppressedDesktopNavIndex(index);
    setOptimisticDesktopNavIndex(index);
  };

  const toggleDesktopNav = useCallback(() => {
    setDesktopNavIsResizing(!matchMedia('(prefers-reduced-motion: reduce)').matches);
    setDesktopIndicatorState((state) => ({
      ...state,
      instant: true,
    }));
    if (!sesl) sessionPreferences.setItem('sidebar-collapsed', String(!collapsed));
    setCollapsed(!collapsed);
  }, [collapsed, sesl]);

  // Cancellation can mean another spring has already started in reverse.
  // Keep the selection indicator still until the current width settles.
  useEffect(() => {
    if (!desktopNavIsResizing || desktopNavIsDragging) return;
    let cancelled = false;
    const tracks = desktopNavRef.current?.getAnimations().filter(track =>
      'transitionProperty' in track && track.transitionProperty === 'width') ?? [];
    void Promise.allSettled(tracks.map(track => track.finished)).then(() => {
      if (!cancelled) setDesktopNavIsResizing(false);
    });
    return () => { cancelled = true; };
  }, [desktopNavIsResizing, desktopNavIsDragging, collapsed, expandedSidebarWidth]);

  useEffect(() => {
    if (hideDesktop) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.defaultPrevented || event.isComposing || event.repeat || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey || isKeyboardInput(event.target)) return;
      if (event.key === '/' && !document.querySelector('dialog[open], [role=menu]') && window.matchMedia('(min-width: 700px)').matches) {
        event.preventDefault();
        toggleDesktopNav();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [hideDesktop, toggleDesktopNav]);

  useOverlayDismiss(!hideDesktop && !collapsed, desktopNavRef, () => {
    toggleDesktopNav();
    desktopNavRef.current?.querySelector<HTMLElement>('.sidebar-toggle')?.focus();
  });

  useEffect(() => {
    if (hideDesktop || collapsed) return;
    const nav = desktopNavRef.current;
    if (sesl && nav && !nav.contains(document.activeElement)) {
      nav.querySelector<HTMLElement>('.sidebar-toggle')?.focus();
    }
    const navigateTabs = (event: globalThis.KeyboardEvent) => {
      if (!nav?.contains(document.activeElement)) return;
      if (sesl && event.key === 'Tab' && !event.defaultPrevented) {
        const controls = Array.from(nav.querySelectorAll<HTMLElement>('a[href], button:enabled, [tabindex="0"]'))
          .filter(control => control.getClientRects().length);
        const first = controls[0], last = controls.at(-1);
        if (document.activeElement === (event.shiftKey ? first : last)) {
          event.preventDefault();
          (event.shiftKey ? last : first)?.focus();
        }
        return;
      }
      if (!['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(event.key)
        || event.defaultPrevented || event.isComposing || event.metaKey || event.ctrlKey
        || event.altKey || event.shiftKey || isKeyboardInput(event.target)
        || !window.matchMedia('(min-width: 700px)').matches) return;
      // Leave arrow handling to other controls such as sliders and radio groups.
      if (event.target instanceof Element && event.target.closest('[role="slider"], [role="separator"], [role="listbox"], [role="radiogroup"], [role="tablist"], [role="combobox"]')) return;
      const tabs = Array.from(desktopNavRef.current?.querySelectorAll<HTMLAnchorElement>('a[href]') ?? [])
        .filter(tab => tab.getClientRects().length > 0);
      if (!tabs.length) return;
      event.preventDefault();
      const direction = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
      let index = tabs.indexOf(document.activeElement as HTMLAnchorElement);
      if (index < 0) index = tabs.findIndex(tab => tab.classList.contains('nav-icon-container-selected'));
      const next = index < 0 ? (direction > 0 ? 0 : tabs.length - 1) : (index + direction + tabs.length) % tabs.length;
      tabs[next].focus();
    };
    window.addEventListener('keydown', navigateTabs);
    return () => window.removeEventListener('keydown', navigateTabs);
  }, [hideDesktop, collapsed, sesl]);

  useEffect(() => {
    if (hideDesktop || collapsed) {
      return;
    }

    const handlePointerDownOutside = (event: PointerEvent) => {
      const nav = desktopNavRef.current;
      const target = event.target;

      if (
        !window.matchMedia('(min-width: 700px)').matches ||
        !nav ||
        !(target instanceof Node) ||
        nav.contains(target)
      ) {
        return;
      }

      setDesktopNavIsResizing(true);
      setDesktopIndicatorState((state) => ({
        ...state,
        instant: true,
      }));
      setCollapsed(true);
    };

    document.addEventListener('pointerdown', handlePointerDownOutside, true);
    return () => document.removeEventListener('pointerdown', handlePointerDownOutside, true);
  }, [collapsed, hideDesktop]);

  const getSidebarResizeBounds = () => {
    const nav = desktopNavRef.current;
    if (!nav) {
      return sidebarResizeBoundsRef.current;
    }

    const requiredWidths = Array.from(nav.querySelectorAll<HTMLElement>('.desktop-nav-content'))
      .map((content) => {
        const label = content.querySelector<HTMLElement>('.nav-label, .nav-label-selected');
        const icon = content.querySelector<SVGElement>('svg');
        const control = content.closest<HTMLElement>('a, button, [role="button"]');
        const section = content.closest<HTMLElement>('.icon-container, .nav-footer');
        if (!label || !icon || !control || !section) {
          return 0;
        }

        const contentStyles = getComputedStyle(content);
        const controlStyles = getComputedStyle(control);
        const sectionStyles = getComputedStyle(section);
        const gap = Number.parseFloat(contentStyles.columnGap || contentStyles.gap) || 0;
        const horizontalPadding = [
          controlStyles.paddingLeft,
          controlStyles.paddingRight,
          sectionStyles.paddingLeft,
          sectionStyles.paddingRight,
        ].reduce((total, value) => total + (Number.parseFloat(value) || 0), 0);

        return icon.getBoundingClientRect().width + gap + label.scrollWidth + horizontalPadding;
      });
    const measuredMinimum = Math.ceil(Math.max(0, ...requiredWidths) + 4);
    const min = Math.min(
      SIDEBAR_MAX_EXPANDED_WIDTH,
      Math.max(SIDEBAR_MIN_EXPANDED_WIDTH, measuredMinimum),
    );
    const bounds = { min, max: Math.max(min, SIDEBAR_MAX_EXPANDED_WIDTH) };
    sidebarResizeBoundsRef.current = bounds;
    return bounds;
  };

  const resizeSidebarTo = (requestedWidth: number) => {
    const { min, max } = sidebarResizeBoundsRef.current;
    const nextWidth = Math.min(max, Math.max(min, Math.round(requestedWidth)));
    setExpandedSidebarWidth(nextWidth);
    localPreferences.setItem(SIDEBAR_WIDTH_STORAGE_KEY, String(nextWidth));
  };

  const handleSidebarResizePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (collapsed || event.button !== 0) {
      return;
    }

    getSidebarResizeBounds();
    const width = desktopNavRef.current?.offsetWidth ?? DRAWER_WIDTH;
    drawerDrag.current = { width, start: event.clientX, requested: width };
    sidebarResizePointerIdRef.current = event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    document.body.style.cursor = 'col-resize';
    document.body.style.userSelect = 'none';
    setDesktopNavIsResizing(true);
    setDesktopNavIsDragging(true);
    event.preventDefault();
  };

  const handleSidebarResizePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (sidebarResizePointerIdRef.current !== event.pointerId) {
      return;
    }

    const nav = desktopNavRef.current;
    if (!nav) {
      return;
    }

    const drag = drawerDrag.current;
    const requested = drag.width + event.clientX - drag.start;
    const { min, max } = sidebarResizeBoundsRef.current;
    drag.requested = Math.max(sesl ? RAIL_WIDTH : min, requested > max ? max + (requested - max) * .02 : requested);
    // Keep the handle under the pointer without writing storage on each move.
    applySidebarWidth(drag.requested);
  };

  const finishSidebarResize = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (sidebarResizePointerIdRef.current !== event.pointerId) {
      return;
    }

    sidebarResizePointerIdRef.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    document.body.style.removeProperty('cursor');
    document.body.style.removeProperty('user-select');
    const drag = drawerDrag.current;
    const collapse = sesl && event.type === 'pointerup' && drag.requested < (drag.width + RAIL_WIDTH) / 2;
    applySidebarWidth(expandedSidebarWidth);
    setDesktopNavIsDragging(false);
    if (collapse) toggleDesktopNav();
    else {
      if (event.type === 'pointerup' && drag.requested !== drag.width) resizeSidebarTo(drag.requested);
      setDesktopNavIsResizing(false);
    }
  };

  const handleSidebarResizeKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (collapsed || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) {
      return;
    }

    const bounds = getSidebarResizeBounds();
    const currentWidth = expandedSidebarWidth
      ?? desktopNavRef.current?.getBoundingClientRect().width
      ?? bounds.max;
    const nextWidth = event.key === 'Home'
      ? bounds.min
      : event.key === 'End'
        ? bounds.max
        : currentWidth + (event.key === 'ArrowLeft' ? -8 : 8);

    resizeSidebarTo(nextWidth);
    event.preventDefault();
  };

  const resetSidebarWidth = () => {
    setExpandedSidebarWidth(null);
    localPreferences.removeItem(SIDEBAR_WIDTH_STORAGE_KEY);
  };

  const handleMobileNavClick = (event: MouseEvent<HTMLAnchorElement>, index: number, href: string) => {
    if (
      (typeof event.button === 'number' && event.button !== 0) ||
      event.metaKey ||
      event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      index === displayedMobileNavIndex
    ) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (mobileNavigationFrameRef.current !== null) {
      cancelAnimationFrame(mobileNavigationFrameRef.current);
      mobileNavigationFrameRef.current = null;
    }

    const currentItem = mobileNavItems[displayedMobileNavIndex];

    if (!sesl && typeof window !== 'undefined' && currentItem) {
      sessionPreferences.setItem(MOBILE_NAV_TRANSITION_KEY, JSON.stringify({
        fromHref: currentItem.href,
        toHref: href,
        createdAt: event.timeStamp,
      } satisfies PendingMobileNavTransition));
    }

    setOptimisticMobileNavIndex(index);
    router.push(href);
  };

  const handleMobileNavIntent = (index: number, href: string) => {
    if (index !== displayedMobileNavIndex) {
      router.prefetch(href);
    }
  };

  const mobileNavIndicatorStyle = {
    transform: `translateX(${mobileIndicatorLayout.left}px)`,
    width: mobileIndicatorLayout.width,
    '--mobile-nav-direction': mobileIndicatorState.direction,
  } as CSSProperties;

  const desktopNavIndicatorStyle = {
    transform: `translate3d(${desktopIndicatorLayout.left}px, ${desktopIndicatorLayout.top}px, 0)`,
    width: desktopIndicatorLayout.width,
    height: desktopIndicatorLayout.height,
    '--desktop-nav-direction': desktopIndicatorState.direction,
  } as CSSProperties;

  return (
    <NavCollapseContext.Provider value={{ collapsed, setCollapsed }}>
      {!hideDesktop && (
        <>
          <div
            ref={shadowRef}
            className={`desktop-nav-shadow${collapsed ? ' collapsed' : ''}`}
            data-no-smooth-corners=""
            aria-hidden="true"
          />
          <nav
            ref={desktopNavRef}
            className={`tab-container desktop-nav${collapsed ? ' collapsed' : ''}${desktopNavIsResizing ? ' desktop-nav--resizing' : ''}${desktopNavIsDragging ? ' desktop-nav--dragging' : ''}`}
            data-no-smooth-corners=""
          >
          {!sesl && <div
            className={`desktop-nav-indicator${displayedDesktopNavIndex < 0 ? ' desktop-nav-indicator--hidden' : ''}${displayedDesktopNavIndex < 0 || desktopIndicatorState.instant || !desktopIndicatorState.hasMounted ? ' desktop-nav-indicator--instant' : ' desktop-nav-indicator--animate'}`}
            data-direction={desktopIndicatorState.direction}
            style={desktopNavIndicatorStyle}
            aria-hidden="true"
          >
            <div
              key={desktopIndicatorState.animationKey}
              className={`desktop-nav-indicator-pill${!desktopIndicatorState.instant && desktopIndicatorState.animationKey > 0 ? ' desktop-nav-indicator-pill--animate' : ''}`}
            />
          </div>}
          <div className="icon-container">
            <ShortcutPopover title="Navigation" placement="right" content={<span>Press <kbd className="keyboard-shortcut-chip">/</kbd> to expand or collapse navigation.</span>}>
            {(descriptionId) => <div
              className={`sidebar-toggle nav-icon-container ${collapsed ? 'sidebar-toggle-collapsed' : 'sidebar-toggle-expanded'}`}
              tabIndex={0}
              role="button"
              aria-expanded={!collapsed}
              aria-label={collapsed ? 'Expand navigation' : 'Collapse navigation'}
              aria-describedby={descriptionId}
              aria-keyshortcuts="/"
              onClick={toggleDesktopNav}
              onKeyDown={event => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  toggleDesktopNav();
                }
              }}
            >
              <Drawer size={24} color="var(--primary)" />
            </div>}
            </ShortcutPopover>

            {desktopNavItems.map((item, index) => {
              const isSelected = index === displayedDesktopNavIndex;
              return (
                <DesktopNavButton
                  key={item.href}
                  href={item.href}
                  isSelected={isSelected}
                  indicatorManaged
                  suppressHover={hoverSuppressedDesktopNavIndex === index}
                  tabRef={(element) => {
                    desktopNavItemRefs.current[index] = element;
                  }}
                  onClick={(event) => handleDesktopNavClick(event, index)}
                  onNavigateIntent={() => router.prefetch(item.href)}
                >
                  {item.icon(isSelected)}
                  <div className={isSelected ? 'nav-label-selected' : 'nav-label'}>{item.label}</div>
                </DesktopNavButton>
              );
            })}
          </div>
          <div className="nav-footer">
            <DesktopNavButton
              href="/settings"
              isSelected={pathname === '/settings' || pathname?.startsWith('/settings/')}
              onNavigateIntent={() => router.prefetch('/settings')}
            >
              <Settings size={24} color="var(--primary)" />
              <div className={pathname === '/settings' || pathname?.startsWith('/settings/') ? 'nav-label-selected' : 'nav-label'} style={{ color: 'var(--primary)' }}>Settings</div>
            </DesktopNavButton>
          </div>
          {!collapsed && (
            <div
              ref={resizeHandle}
              className="desktop-nav-resize-handle"
              role="separator"
              aria-label="Resize navigation"
              aria-orientation="vertical"
              aria-valuemin={SIDEBAR_MIN_EXPANDED_WIDTH}
              aria-valuemax={SIDEBAR_MAX_EXPANDED_WIDTH}
              aria-valuenow={Math.round(expandedSidebarWidth ?? (sesl ? DRAWER_WIDTH : SIDEBAR_MAX_EXPANDED_WIDTH))}
              tabIndex={0}
              title="Drag to resize navigation. Double-click to reset."
              onPointerDown={handleSidebarResizePointerDown}
              onPointerMove={handleSidebarResizePointerMove}
              onPointerUp={finishSidebarResize}
              onPointerCancel={finishSidebarResize}
              onLostPointerCapture={finishSidebarResize}
              onKeyDown={handleSidebarResizeKeyDown}
              onDoubleClick={resetSidebarWidth}
            />
          )}
          </nav>
          {sesl && !collapsed && <DrawerTip handle={resizeHandle} />}
        </>
      )}

      {(!shouldHideMobileNav || searchFabRoute) && (
        <nav className="mobile-nav-bar" data-search-fab={searchFabAvailable ? (searchFabOpen && !searchFabClosing ? 'open' : '') : undefined}
          data-fab-only={shouldHideMobileNav || undefined} aria-label={shouldHideMobileNav ? 'Search' : undefined}>
          {!shouldHideMobileNav && <div
            ref={mobileNavRailRef}
            className="mobile-nav-tabs"
            data-item-count={mobileNavCount}
            data-indicator-ready={mobileIndicatorLayout.width > 0 ? '' : undefined}
          >
            {!sesl && <div
              className={`mobile-nav-indicator${displayedMobileNavIndex < 0 ? ' mobile-nav-indicator--hidden' : ''}${mobileIndicatorState.instant || !mobileIndicatorState.hasMounted ? ' mobile-nav-indicator--instant' : ' mobile-nav-indicator--animate'}`}
              data-direction={mobileIndicatorState.direction}
              style={mobileNavIndicatorStyle}
              aria-hidden="true"
            >
              <div
                key={mobileIndicatorState.animationKey}
                className={`mobile-nav-indicator-pill${!mobileIndicatorState.instant && mobileIndicatorState.animationKey > 0 ? ' mobile-nav-indicator-pill--animate' : ''}`}
              />
            </div>}
            {mobileNavItems.map((item, index) => {
              const isSelected = index === displayedMobileNavIndex;
              return (
                <MobileNavTab
                  key={item.href}
                  href={item.href}
                  isSelected={isSelected}
                  tabRef={(element) => {
                    mobileNavTabRefs.current[index] = element;
                  }}
                  onClick={(event) => handleMobileNavClick(event, index, item.href)}
                  onNavigateIntent={() => handleMobileNavIntent(index, item.href)}
                >
                  {item.icon(isSelected)}
                  <span className="mobile-nav-label">{item.label}</span>
                </MobileNavTab>
              );
            })}
          </div>}
          <MobileSearchFab />
        </nav>
      )}
    </NavCollapseContext.Provider>
  );
}
