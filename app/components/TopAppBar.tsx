"use client";

import { IconButton } from './ui/IconButton';
import { ActionLabel, FitTitle } from './FlexTypography';
import Menu from './ui/Menu';
import { Back, More, Settings } from "@thatjoshguy/oneui-icons";
import Link from "next/link";
import { CLOSE_TRANSITION, OPEN_TRANSITION } from './ui/transitionTypes';
import { useSesl } from './ThemeProvider';
import { useSeslAppBar, type AppBarPhase } from './useSeslAppBar';
import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ComponentPropsWithRef,
  type CSSProperties,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";

function subscribeScroll(change: () => void) {
  window.addEventListener('scroll', change, { passive: true });
  return () => window.removeEventListener('scroll', change);
}

const subscribeNever = () => () => {};

// Restore the exact history entry, including its scroll position and filters.
// Deep links and unrelated history entries keep the normal Link destination.
function returnToParent(event: { preventDefault(): void }, href: string, sesl: boolean) {
  const current = window.navigation?.currentEntry;
  if (!current || current.index < 1 || !href.startsWith('/')) return;
  const previous = window.navigation.entries()[current.index - 1];
  if (!previous?.sameDocument || !previous.url) return;
  const parent = new URL(href, location.href);
  const url = new URL(previous.url);
  if (url.origin !== parent.origin || url.pathname !== parent.pathname ||
      (parent.search && url.search !== parent.search) || (parent.hash && url.hash !== parent.hash)) return;
  event.preventDefault();

  // React skips its ViewTransition on history traversals. Reuse the same
  // close animation for the two page snapshots when the browser supports it.
  if (!sesl || !document.startViewTransition || !CSS.supports('selector(:active-view-transition-type(sesl-close))')
      || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.history.back();
    return;
  }
  document.startViewTransition({
    types: [...CLOSE_TRANSITION, 'sesl-history'],
    async update() {
      const outgoing = document.querySelector('.site-main > .page');
      await window.navigation.traverseTo(previous.key).finished;
      // Chromium can finish traversal before React swaps the page. Wait for
      // that commit, with a short ceiling if the route needs fresh data.
      if (!outgoing?.isConnected || !outgoing.parentElement) return;
      const parent = outgoing.parentElement;
      await new Promise<void>(resolve => {
        const finish = () => { observer.disconnect(); clearTimeout(timeout); resolve(); };
        const observer = new MutationObserver(() => { if (!outgoing.isConnected) finish(); });
        const timeout = setTimeout(finish, 250);
        observer.observe(parent, { childList: true });
      });
    },
  });
}

const SCROLL_RANGE = 530;
const PULL_EXPAND_DISTANCE = 130;
const COLLAPSED_HERO_HEIGHT = 48;
const EXPANDED_HERO_VIEWPORT_HEIGHT = 25;
const COLLAPSED_HERO_PADDING_TOP = 0;
const EXPANDED_HERO_PADDING_TOP = 0;

export type ToolbarAction = { id: string; label: string; icon: ReactNode; onSelect: () => void };

/** Actions are in priority order. Reserve the last slot for overflow. */
function AdaptiveActions({ items, slots }: { items: ToolbarAction[]; slots: number }) {
  const count = items.length <= slots ? items.length : Math.max(0, slots - 1);
  return <>
    {items.slice(0, count).map(item => <IconButton key={item.id}
      data-hint aria-label={item.label} onClick={item.onSelect}>{item.icon}</IconButton>)}
    {count < items.length && <Menu label="More actions" items={items.slice(count)} trigger={props =>
      <IconButton {...props} data-hint aria-label="More actions"><More data-icon-motion="more" size={24} color="currentColor" aria-hidden="true" /></IconButton>} />}
  </>;
}

interface TopAppBarProps {
  /** Omit on Home, where the page hero already provides the identity. */
  title?: string;
  subtitle?: string;
  titleOverflow?: 'ellipsis' | 'scroll';
  /** Adds the standard leading back button. */
  backHref?: string;
  /** Controls placed at the trailing edge, such as contents and refresh. */
  actions?: ReactNode;
  adaptiveActions?: ToolbarAction[];
  /** Replace the compact controls while retaining the expanded heading and scroll geometry. */
  contextualControls?: ReactNode;
  /** Start collapsed and allow a pull-down gesture to reveal the large title. */
  defaultCollapsed?: boolean;
  /** Use an existing hero as the expanded heading and reveal the bar title after it scrolls away. */
  collapseTarget?: string;
  /** Hide only the collapsed bar title on mobile while retaining the expanded page heading. */
  hideBarTitleOnMobile?: boolean;
  /** Restore the mobile-only Settings entry point without adding an empty desktop action. */
  mobileSettingsHref?: string;
  floatOnScroll?: boolean;
}

export function TopAppBarTextAction({ children, ...props }: Omit<ComponentPropsWithRef<'button'>, 'className'>) {
  return <button type="button" data-pressable="" className="top-app-bar-icon top-app-bar-text-action" {...props}>
    {typeof children === 'string' ? <ActionLabel>{children}</ActionLabel> : children}
  </button>;
}

function ScrollingBarTitle({ title, hidden, opacity, hideOnMobile, decorative = false }: {
  title: string; hidden: boolean; opacity: number; hideOnMobile: boolean;
  /** The expanded h1 already names the page; the compact copy is visual only. */
  decorative?: boolean;
}) {
  const sesl = useSesl();
  const viewport = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLSpanElement>(null);
  const [overflow, setOverflow] = useState(0);
  useLayoutEffect(() => {
    const update = () => {
      if (viewport.current && text.current) {
        setOverflow(Math.max(0, text.current.scrollWidth - viewport.current.clientWidth));
      }
    };
    const observer = new ResizeObserver(update);
    if (viewport.current) observer.observe(viewport.current);
    if (text.current) observer.observe(text.current);
    update();
    return () => observer.disconnect();
  }, [title]);
  return <div ref={viewport}
    className={`top-app-bar-title${hideOnMobile ? ' top-app-bar-title--mobile-hidden' : ''}`}
    aria-hidden={hidden || decorative} data-overflow={overflow > 1}
    style={{ opacity, '--title-travel': `${-overflow}px`, '--title-duration': `${Math.max(8, overflow / 22 + 4)}s` } as CSSProperties}>
    <span ref={text} className={`top-app-bar-title-text${sesl ? ' sesl-type-toolbar-title' : ''}`} key={title}
      style={{ animationPlayState: hidden ? 'paused' : 'running' }}>{title}</span>
  </div>;
}

export default function TopAppBar({
  title,
  subtitle,
  titleOverflow = 'ellipsis',
  backHref,
  actions: customActions,
  adaptiveActions,
  contextualControls,
  defaultCollapsed = false,
  collapseTarget,
  hideBarTitleOnMobile = false,
  mobileSettingsHref,
  floatOnScroll = false,
}: TopAppBarProps) {
  const sesl = useSesl();
  const anchorRef = useRef<HTMLSpanElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  const heroRef = useRef<HTMLDivElement>(null);
  const supportingTitle = sesl && !collapseTarget ? subtitle : undefined;
  const seslStandard = sesl && Boolean(title) && !collapseTarget && !defaultCollapsed;
  const seslHeader = useSeslAppBar(seslStandard, heroRef);
  const touchStartY = useRef(0);
  const pullProgressRef = useRef(0);
  const isPullingRef = useRef(false);
  // True from the first render after a client navigation, so the portaled bar exists when a
  // page transition snapshots the incoming page; false only for the server render and hydration.
  const mounted = useSyncExternalStore(subscribeNever, () => true, () => false);
  const [progress, setProgress] = useState(defaultCollapsed ? 1 : 0);
  const [headingReveal, setHeadingReveal] = useState(0);
  const [pullProgress, setPullProgress] = useState(0);
  const [pullExpanded, setPullExpanded] = useState(false);
  const [barLayout, setBarLayout] = useState({
    width: 0,
    left: 20,
    right: 20,
    paddingLeft: 20,
    paddingRight: 20,
  });
  const [layoutReady, setLayoutReady] = useState(false);

  useLayoutEffect(() => {
    // Remember how this page entered. The browser clears the transition
    // pseudo-class after the slide, but the page mustn't then fade in again.
    const selector = ":active-view-transition-type(sesl-open, sesl-close)";
    if (document.documentElement.hasAttribute('data-restoring-history') ||
        (CSS.supports(`selector(${selector})`) && document.documentElement.matches(selector))) {
      anchorRef.current?.closest(".main-content")?.setAttribute("data-slide-entry", "");
    }
  }, []);

  const overlaysPageHero = Boolean(collapseTarget && progress < 1);
  useLayoutEffect(() => {
    const mainContent = anchorRef.current?.closest<HTMLElement>(".main-content");
    if (!mainContent) return;

    // The centred article cover can be narrower than the page, even after hydration.
    const cover = collapseTarget === ".post-hero-card"
      ? mainContent.querySelector<HTMLElement>(collapseTarget)
      : null;
    let frame = 0;
    const applyInsets = () => {
      const rect = (cover ?? mainContent).getBoundingClientRect();
      const styles = window.getComputedStyle(mainContent);
      const paddingLeft = Number.parseFloat(styles.paddingLeft) || 0;
      const paddingRight = Number.parseFloat(styles.paddingRight) || 0;
      const left = rect.left + (overlaysPageHero && !cover ? paddingLeft : 0);
      const right = window.innerWidth - rect.right + (overlaysPageHero && !cover ? paddingRight : 0);

      const nextLayout = {
        width: innerWidth,
        left: Math.max(0, left),
        right: Math.max(0, right),
        paddingLeft: overlaysPageHero ? 10 : cover ? 0 : paddingLeft,
        paddingRight: overlaysPageHero ? 10 : cover ? 0 : paddingRight,
      };
      setBarLayout((current) => (
        nextLayout.width === current.width &&
        Math.abs(current.left - nextLayout.left) < 0.5 &&
        Math.abs(current.right - nextLayout.right) < 0.5 &&
        Math.abs(current.paddingLeft - nextLayout.paddingLeft) < 0.5 &&
        Math.abs(current.paddingRight - nextLayout.paddingRight) < 0.5
          ? current
          : nextLayout
      ));
    };
    const updateInsets = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(applyInsets);
    };
    // Measure before the first paint so a freshly mounted bar starts in place rather than
    // sliding in from the fallback inset; its position transition is enabled a frame later.
    applyInsets();
    const readyFrame = requestAnimationFrame(() => setLayoutReady(true));

    const resizeObserver = new ResizeObserver(updateInsets);
    const bodyObserver = new MutationObserver(updateInsets);
    resizeObserver.observe(mainContent);
    if (cover) resizeObserver.observe(cover);
    bodyObserver.observe(document.body, { attributes: true, attributeFilter: ["class", "style"] });
    window.addEventListener("resize", updateInsets, { passive: true });
    updateInsets();

    return () => {
      cancelAnimationFrame(frame);
      cancelAnimationFrame(readyFrame);
      resizeObserver.disconnect();
      bodyObserver.disconnect();
      window.removeEventListener("resize", updateInsets);
    };
  }, [collapseTarget, overlaysPageHero]);

  useEffect(() => {
    if (seslStandard || (!title && !collapseTarget && !defaultCollapsed)) return;
    let frame = 0;
    const updateProgress = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        if (collapseTarget) {
          const target = document.querySelector(collapseTarget);
          setProgress(target && target.getBoundingClientRect().bottom > 0 ? 0 : 1);
          return;
        }

        const scrollProgress = Math.min(1, Math.max(0, window.scrollY / SCROLL_RANGE));
        if (defaultCollapsed) setProgress(pullExpanded ? scrollProgress : 1);

        if (!defaultCollapsed && heroTitleRef.current) {
          const heading = heroTitleRef.current.getBoundingClientRect();
          const blur = document.querySelector('.progressive-blur-overlay--top');
          const bar = document.querySelector('.top-app-bar');
          const boundary = blur && window.getComputedStyle(blur).display !== 'none'
            ? blur.getBoundingClientRect().bottom
            : bar?.getBoundingClientRect().bottom ?? 0;
          // Crossfade while the actual heading enters the top overlay, rather
          // than waiting for a fixed scroll distance on every viewport.
          setHeadingReveal(Math.min(1, Math.max(0,
            (boundary - heading.top) / Math.max(1, heading.height),
          )));
        }

        if (defaultCollapsed && window.scrollY > 8 && pullExpanded) {
          setPullExpanded(false);
        }
      });
    };

    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    const observer = new ResizeObserver(updateProgress);
    if (heroTitleRef.current) observer.observe(heroTitleRef.current);
    updateProgress();

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
      observer.disconnect();
    };
  }, [collapseTarget, defaultCollapsed, pullExpanded, seslStandard, title]);

  useEffect(() => {
    if (!defaultCollapsed || collapseTarget || sesl) return;

    function onTouchStart(event: TouchEvent) {
      if (window.scrollY > 0) return;
      touchStartY.current = event.touches[0]?.clientY ?? 0;
      pullProgressRef.current = 0;
      isPullingRef.current = true;
    }

    function onTouchMove(event: TouchEvent) {
      if (!isPullingRef.current || window.scrollY > 0) return;

      const currentY = event.touches[0]?.clientY ?? touchStartY.current;
      const deltaY = Math.max(0, currentY - touchStartY.current);
      if (deltaY <= 0) return;

      event.preventDefault();
      const nextPullProgress = Math.min(1, deltaY / PULL_EXPAND_DISTANCE);
      pullProgressRef.current = nextPullProgress;
      setPullProgress(nextPullProgress);
      setProgress(1 - nextPullProgress);
    }

    function onTouchEnd() {
      if (!isPullingRef.current) return;

      const shouldExpand = pullProgressRef.current >= 0.55;
      setPullExpanded(shouldExpand);
      setPullProgress(0);
      setProgress(shouldExpand ? 0 : 1);
      pullProgressRef.current = 0;
      isPullingRef.current = false;
    }

    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onTouchEnd);
    window.addEventListener("touchcancel", onTouchEnd);

    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onTouchEnd);
      window.removeEventListener("touchcancel", onTouchEnd);
    };
  }, [collapseTarget, defaultCollapsed, sesl]);

  const usesHeadingPosition = !defaultCollapsed && !collapseTarget;
  const heroOpacity = seslHeader ? seslHeader.extendedAlpha : usesHeadingPosition ? 1 - headingReveal : Math.max(0, 1 - progress / 0.7);
  const titleOpacity = seslHeader ? seslHeader.compactAlpha : usesHeadingPosition ? headingReveal : Math.min(1, Math.max(0, (progress - 0.4) / 0.4));
  // The two title copies fade over different parts of the same scroll.
  const titleCollapse = collapseTarget || seslHeader?.phase === 'floating' ? 1 : (1 - heroOpacity + titleOpacity) / 2;
  const scrolled = useSyncExternalStore(floatOnScroll ? subscribeScroll : subscribeNever,
    () => floatOnScroll && window.scrollY > 0, () => false);
  const phase: AppBarPhase | undefined = floatOnScroll
    ? (scrolled ? 'floating' : 'expanded')
    : seslHeader?.phase ?? (sesl ? 'collapsed' : undefined);
  const titleHidden = titleOpacity < 0.1;
  const expandProgress = 1 - progress;
  const heroStyle: CSSProperties | undefined = seslHeader
    ? { minHeight: seslHeader.height || "var(--sesl-compact-header-height)", height: seslHeader.height, overflow: seslHeader.height ? undefined : 'hidden' }
    : defaultCollapsed
    ? {
        minHeight: `calc(${COLLAPSED_HERO_HEIGHT * progress}px + max(${EXPANDED_HERO_VIEWPORT_HEIGHT * expandProgress}vh, calc(var(--top-app-bar-expanded-min-height) * ${expandProgress})))`,
        paddingTop: COLLAPSED_HERO_PADDING_TOP + (EXPANDED_HERO_PADDING_TOP - COLLAPSED_HERO_PADDING_TOP) * expandProgress,
        transition: pullProgress > 0
          ? "none"
          : "min-height 0.26s cubic-bezier(0.2, 0.9, 0.3, 1), padding-top 0.26s cubic-bezier(0.2, 0.9, 0.3, 1)",
      }
    : undefined;

  const available = barLayout.width - barLayout.left - barLayout.right - barLayout.paddingLeft - barLayout.paddingRight;
  const reserve = (title ? 168 : 0) + (backHref ? 48 : 0) + (mobileSettingsHref && barLayout.width < 700 ? 48 : 0);
  const actions = adaptiveActions?.length ? <AdaptiveActions items={adaptiveActions}
    slots={Math.max(1, Math.floor((available - reserve) / 48))} /> : customActions;
  const hasBarContent = Boolean(title || backHref || actions || mobileSettingsHref);
  const hasDesktopButtons = Boolean(backHref || actions);
  const hasMobileButtons = Boolean(backHref || actions || mobileSettingsHref);
  const hasDesktopHeading = Boolean(title);
  const hasMobileHeading = Boolean(title);
  const settingsAction = mobileSettingsHref && (
    <Link
      href={mobileSettingsHref}
      data-float-on-scroll={floatOnScroll || undefined}
      transitionTypes={sesl ? OPEN_TRANSITION : undefined}
      data-pressable="" className="top-app-bar-icon top-app-bar-settings"
      aria-label="Settings"
      data-hint={sesl || undefined} title={sesl ? undefined : "Open settings"}
    >
      <Settings data-icon-motion="settings" size={24} color="var(--primary)" />
    </Link>
  );

  return (
    <>
      <span
        ref={anchorRef}
        className="top-app-bar-anchor"
        data-desktop-buttons={hasDesktopButtons ? "" : undefined}
        data-mobile-buttons={hasMobileButtons ? "" : undefined}
        data-desktop-heading={hasDesktopHeading ? "" : undefined}
        data-mobile-heading={hasMobileHeading ? "" : undefined}
        aria-hidden="true"
      />

      {title && !collapseTarget && (
        <div ref={heroRef} className="top-app-bar-hero" data-subtitle={supportingTitle ? true : undefined} data-expandable={seslStandard || undefined} style={heroStyle}>
          <FitTitle as="h1" ref={heroTitleRef} className={`top-app-bar-hero-title${sesl ? ' sesl-type-expanded-title' : ''}`}
            style={{ '--title-collapse': titleCollapse, opacity: heroOpacity,
              transform: seslHeader ? `translateY(${seslHeader.offset / 3}px)` : undefined } as CSSProperties}>
            {title}
          </FitTitle>
          {supportingTitle && <span className="sesl-type-expanded-subtitle" style={{ opacity: heroOpacity,
            transform: seslHeader ? `translateY(${seslHeader.offset / 3}px)` : undefined }}>{supportingTitle}</span>}
        </div>
      )}

      {mounted && hasBarContent && createPortal(
        <div
          className="top-app-bar"
          role="navigation"
          aria-label="Page controls"
          data-appbar-phase={phase}
          data-expandable={seslHeader?.height ? true : undefined}
          data-layout-ready={layoutReady || undefined}
          style={{
            "--title-collapse": titleCollapse,
            "--top-app-bar-left": `${barLayout.left}px`,
            "--top-app-bar-right": `${barLayout.right}px`,
            "--top-app-bar-padding-left": `${barLayout.paddingLeft}px`,
            "--top-app-bar-padding-right": `${barLayout.paddingRight}px`,
          } as CSSProperties}
        >
          <div className={contextualControls ? "top-app-bar-container ui-context-bar" : "top-app-bar-container"}>
            {contextualControls ?? <>
              {backHref && (
                <Link
                  href={backHref}
                  onNavigate={event => returnToParent(event, backHref, sesl)}
                  transitionTypes={sesl ? CLOSE_TRANSITION : undefined}
                  data-pressable="" className="top-app-bar-icon" aria-label="Back" data-hint={sesl || undefined} title={sesl ? undefined : "Back"}
                >
                  <Back data-icon-motion="back" color="var(--primary)" />
                </Link>
              )}

              {title && sesl && (supportingTitle || titleOverflow === 'ellipsis') ? (
                <div className={`top-app-bar-title sesl-static-title${hideBarTitleOnMobile ? ' top-app-bar-title--mobile-hidden' : ''}`}
                  aria-hidden={titleHidden || !collapseTarget} style={{ opacity: titleOpacity }}>
                  <span className="top-app-bar-title-text sesl-type-toolbar-title">{title}</span>
                  {supportingTitle && <span className="sesl-toolbar-subtitle">{supportingTitle}</span>}
                </div>
              ) : title && (
                <ScrollingBarTitle title={title} hidden={titleHidden} opacity={titleOpacity}
                  hideOnMobile={hideBarTitleOnMobile} decorative={sesl && !collapseTarget} />
              )}

              {(actions || mobileSettingsHref) && (
                <div className="top-app-bar-actions">
                  {/* Direct child icons get their own surface. Grouped icons share one. */}
                  {actions && (settingsAction || adaptiveActions) ? (
                    <div className="top-app-bar-action-group">
                      {actions}
                      {settingsAction}
                    </div>
                  ) : actions || settingsAction}
                </div>
              )}
            </>}
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}
