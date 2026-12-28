'use client';

import Image from 'next/image';
import { createPortal, flushSync } from 'react-dom';
import { useCallback, useLayoutEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type ReactNode, type PointerEvent } from 'react';
import { AppsOutline, Discord, GameOutline, Music, VideoOutline } from '@thatjoshguy/oneui-icons';
import { activityDuration, activityKey, activityLabel, type Activity } from '../../lib/home-activity';
import { DISCORD_URL, useDiscordInvite } from './DiscordPopup';
import ActivityLine from './ActivityLine';
import { PlaybackWave, useArtworkPalette } from './PlaybackProgress';
import activityStyles from './HomeActivity.module.css';
import styles from './HomeNowBar.module.css';

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMedia = (a: Activity) => a.type === 2 || a.type === 3;
const cover = (a: Activity) => a.artwork || a.gameArt?.hero || a.secondaryArtwork;

function Artwork({ item }: { item: Activity }) {
  const [failed, setFailed] = useState<string>();
  const src = cover(item);
  const Icon = item.type === 2 ? Music : item.type === 3 ? VideoOutline
    : activityLabel(item) === 'Playing' ? GameOutline : AppsOutline;
  return <span className={styles.art} aria-hidden>
    {src && src !== failed
      ? <Image key={src} src={src} alt="" width={40} height={40} unoptimized onError={() => setFailed(src)} />
      : <Icon size={26} color="currentColor" />}
  </span>;
}

type ActivityItem = { key: string; title: string; subtitle: string; label: string; activity: Activity; row: ReactNode };
type BarItem = ActivityItem | { key: 'discord-invite'; label: string; dismiss: () => void };
type Picker = (labels: string[], index: number, select: (index: number) => void) => ReactNode;
type BarProps = { picker?: Picker; allowInvite: boolean; activities?: Activity[]; now?: number; renderRow?: (item: Activity) => ReactNode };

function Card({ entry, now, rear }: { entry: BarItem; now: number; rear: boolean }) {
  if ('dismiss' in entry) return (
    <div className={styles.card} data-rear={rear} inert={rear}>
      <div className={`${styles.pill} ${styles.invite}`}>
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" draggable={false} onClick={entry.dismiss}>
          <span className={styles.art} aria-hidden><Discord size={26} color="white" /></span>
          <strong>{entry.label}</strong>
        </a>
        <button type="button" aria-label="Dismiss Discord invitation" onClick={entry.dismiss}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M3 3l10 10M3 13 13 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>
    </div>
  );
  return <ActivityCard entry={entry} rear={rear} now={now} />;
}

function ActivityCard({ entry, now, rear }: { entry: ActivityItem; now: number; rear: boolean }) {
  const { activity: item, title, subtitle, label, row } = entry;
  const colours = useArtworkPalette(cover(item));
  const media = isMedia(item);
  const paused = item.pausedAtMs !== undefined;
  const start = item.timestamps?.start;
  const elapsed = start != null && now >= start ? activityDuration(now - start) : null;
  const game = activityLabel(item) === 'Playing';
  const platform = item.platform ?? (item.steamAppId ? 'Steam' : undefined);
  const tint = colours ? `hsl(${colours.hue} ${colours.saturation * .79}% ${22 + colours.saturation * .08}%)` : undefined;
  const prepareGame = !rear && !!(item.steamAppId || item.platform || item.gameArt);
  const [open, setOpen] = useState(false);
  const panel = useRef<HTMLDialogElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const swipeStart = useRef<number | null>(null);

  // Capture both layouts in the same update, including on outside dismissal.
  const expanded = useRef(false);
  const changeState = useCallback((next: boolean, restoreFocus = false) => {
    if (expanded.current === next) return;
    expanded.current = next;
    function update() {
      flushSync(() => setOpen(next));
      if (restoreFocus) button.current?.focus({ preventScroll: true });
    }
    if (reduced() || !document.startViewTransition || !CSS.supports('selector(:active-view-transition-type(now-bar))')) {
      update();
      return;
    }
    const types = ['now-bar', next ? 'now-expand' : 'now-collapse'];
    if (prepareGame) types.push('now-game');
    document.startViewTransition({ types, update });
  }, [prepareGame]);

  useLayoutEffect(() => {
    if (!open) return;
    const element = panel.current!;
    const anchor = button.current!.parentElement!;
    function align() {
      const rect = anchor.getBoundingClientRect();
      element.style.left = rect.left + rect.width / 2 + 'px';
      const height = element.offsetHeight;
      const scale = Math.min(1, (innerHeight - 32) / Math.max(1, height));
      const bottom = Math.min(innerHeight - height * scale - 16, innerHeight - rect.bottom);
      element.style.bottom = Math.max(16, bottom) + 'px';
      element.style.scale = String(scale);
    }
    function minimise() {
      changeState(false);
    }
    function outside(event: MouseEvent) {
      if (event.target === element) return changeState(false, true);
      // While the browser is painting transition snapshots it can route a
      // backdrop click to the document root instead of the dialog.
      if (event.target !== document.documentElement) return;
      const { left, right, top, bottom } = element.getBoundingClientRect();
      if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) {
        changeState(false, true);
      }
    }
    element.showModal();
    align();
    const resize = new ResizeObserver(align);
    resize.observe(element);
    resize.observe(anchor);
    element.focus({ preventScroll: true });
    window.addEventListener('resize', align);
    window.addEventListener('scroll', minimise, { passive: true });
    document.addEventListener('click', outside, true);
    return () => {
      resize.disconnect();
      document.removeEventListener('click', outside, true);
      window.removeEventListener('scroll', minimise);
      window.removeEventListener('resize', align);
      element.close();
    };
  }, [open, changeState]);

  return <div className={styles.card} data-rear={rear} style={{ '--tint': tint } as CSSProperties}>
    <button ref={button} type="button" className={styles.pill} aria-hidden={rear || open} tabIndex={rear || open ? -1 : 0} aria-expanded={open}
      aria-haspopup="dialog" aria-label={label}
      onClick={() => changeState(true)}>
      <Artwork item={item} />
      <span className={styles.text}>
        <ActivityLine title inactive={rear || open}>{title}</ActivityLine>
        {game ? <span className={styles.playing}>{elapsed ? `Playing for ${elapsed}` : 'Playing'}</span>
          : <ActivityLine inactive={rear || open}>{subtitle}</ActivityLine>}
      </span>
      {game && platform && <span role="img" title={platform} aria-label={platform}
        className={platform === 'Steam' ? activityStyles.steamIcon : activityStyles.xboxIcon} />}
      {!game && !media && elapsed && <span className={styles.elapsed}>{elapsed}</span>}
      {media && <PlaybackWave colours={colours} inactive={rear || open} edge elapsed={1} total={1} paused={paused} />}
    </button>
    {(open || prepareGame) && <dialog ref={panel} className={open ? styles.panel : undefined}
      role="dialog" aria-label={title}
      onCancel={event => { event.preventDefault(); changeState(false, true); }}
      onPointerDown={event => { swipeStart.current = event.clientY; }}
      onPointerCancel={() => { swipeStart.current = null; }}
      onPointerUp={event => {
        if (swipeStart.current !== null && event.clientY - swipeStart.current > 45) changeState(false, true);
        swipeStart.current = null;
      }}>
      {row}
    </dialog>}
  </div>;
}

// Samsung's collapsed stack has three depth slots. The ordered activity list
// can be longer, but only the visible window participates in the gesture.
const slots = [
  { y: 0, scale: 1, opacity: 1 },
  { y: 8, scale: .92, opacity: .82 },
  { y: 17, scale: .8, opacity: .65 },
];

function dragOffset(depth: number, dy: number) {
  if (depth === 1) return dy * .1;
  if (depth === 2) return dy * .05;

  // Resist further travel after one pill height plus the 56dp overscroll allowance.
  return Math.max(dy, -120) * .8 + Math.min(dy + 120, 0) * .1;
}

// Unit-mass spring response from rest. Sampling elapsed time keeps the
// trajectory independent of browser refresh rate and dropped frames.
function spring(seconds: number, stiffness: number, damping: number) {
  const t = Math.sqrt(stiffness) * seconds;
  if (damping === 1) return 1 - (1 + t) * Math.exp(-t);
  const w = Math.sqrt(1 - damping * damping);
  return 1 - Math.exp(-damping * t) * (Math.cos(w * t) + damping / w * Math.sin(w * t));
}

const liftDistance = 92;

function paintStack(node: HTMLElement, dy: number, seconds = 0, promote = false) {
  const count = node.childElementCount;
  const backward = dy > 0;
  // Both gestures pass through the same lifted pose. For a reverse swipe,
  // index the cards as they were before the last advance, then unwind the
  // promotion on the way out and the drag on the way back.
  const pull = backward ? Math.min(1, dy / liftDistance) : 1;
  const distance = -Math.max(backward ? liftDistance : 0, Math.abs(dy));
  const springY = promote ? spring(seconds, 250, 1) : spring(seconds, 200, .78);
  const springScale = promote ? spring(seconds, 200, .6) : springY;
  const start = backward ? 1 - pull : 0;
  const end = backward === promote ? 0 : 1;
  const position = start + (end - start) * springY;
  const size = start + (end - start) * springScale;
  const separation = slots[1].y + dragOffset(1, distance) - dragOffset(0, distance);
  const reveal = Math.max(0, Math.min(1, (separation - 40) / 22));
  const fade = Math.min(1, seconds / .12);
  for (let i = 0; i < count; i++) {
    const card = node.children[i] as HTMLElement;
    const depth = backward ? (i + 1) % count : i;
    const next = (depth + count - 1) % count;
    const from = slots[Math.min(depth, 2)], to = slots[Math.min(next, 2)];
    const scale = from.scale + (to.scale - from.scale) * size;
    const offset = depth < slots.length ? dragOffset(depth, distance) : 0;
    const y = from.y + (to.y - from.y) * position + offset * pull * (1 - springY);
    const face = depth === 0 ? (backward ? Math.max(0, (pull - .65) / .35) : 1)
      : depth === 1 ? (backward ? 1 : reveal) : 0;
    const target = end === 0 ? depth : next;
    const opacity = depth < slots.length ? from.opacity : 0;
    const endOpacity = next < slots.length ? to.opacity : 0;
    card.style.transform = `translateY(${y}px) scale(${scale})`;
    card.style.zIndex = String(count - target);
    card.style.setProperty('--shell', String(opacity + (endOpacity - opacity) * position));
    card.style.setProperty('--face', String(face + (Number(target === 0) - face) * fade));
  }
}

function clearPose(node: HTMLElement) {
  for (const card of node.children) {
    for (const prop of ['transform', '--shell', 'z-index', '--face']) (card as HTMLElement).style.removeProperty(prop);
  }
}

type Gesture = { id: number; x: number; y: number; last: number; time: number; velocity: number; dy: number };

function Stack({ host, activities, now, picker }: { host: HTMLElement; activities: BarItem[]; now: number; picker?: Picker }) {
  const [selected, setSelected] = useState('');
  const order = JSON.stringify(activities.map(item => item.key));
  const [handoff, setHandoff] = useState<{ order: string; backward: boolean } | null>(null);
  if (handoff && handoff.order !== order) setHandoff(null);
  const index = Math.max(0, activities.findIndex(a => a.key === selected));
  const visible = slots.slice(0, activities.length).map((_, i) => activities[(index + i) % activities.length]);
  if (handoff?.order === order && activities.length > slots.length) {
    const offset = handoff.backward ? activities.length - 1 : slots.length;
    visible.push(activities[(index + offset) % activities.length]);
  }
  const stack = useRef<HTMLDivElement>(null);
  const gesture = useRef<Gesture | null>(null);
  const frame = useRef(0);
  const pendingIndex = useRef<number | null>(null);
  const dragged = useRef(false);

  useLayoutEffect(() => {
    const node = stack.current!;
    function reset() {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      pendingIndex.current = null;
      gesture.current = null;
      clearPose(node);
    }
    function stop() {
      reset();
      setHandoff(null);
    }
    window.addEventListener('blur', stop);
    return () => {
      window.removeEventListener('blur', stop);
      reset();
    };
  }, [order, selected]);

  function select(i: number) {
    const node = stack.current!;
    const focused = node.contains(document.activeElement);
    flushSync(() => {
      setHandoff(null);
      setSelected(activities[i].key);
    });
    if (focused) node.querySelector<HTMLElement>('[data-rear=false] :is(button[aria-haspopup], a)')?.focus({ preventScroll: true });
  }

  function completeMotion() {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    clearPose(stack.current!);
    const target = pendingIndex.current;
    pendingIndex.current = null;
    if (target !== null) select(target);
    else setHandoff(null);
  }

  function settle(dy: number, promote: boolean, keyboard = false) {
    const node = stack.current!;
    const start = performance.now();
    const backward = dy > 0;
    pendingIndex.current = promote ? (index + (backward ? activities.length - 1 : 1)) % activities.length : null;
    const initial = keyboard ? 0 : dy;
    const peak = promote ? Math.sign(dy) * Math.max(liftDistance, Math.abs(dy)) : dy;
    const lift = .14 * Math.abs(peak - initial) / liftDistance;
    if (promote && activities.length > slots.length && !reduced()) setHandoff({ order, backward });
    function step(time: number) {
      const elapsed = Math.max(0, (time - start) / 1000);
      if (reduced() || elapsed >= lift + .52) {
        completeMotion();
        return;
      }
      if (elapsed < lift) {
        paintStack(node, initial + (peak - initial) * Math.sin(elapsed / lift * Math.PI / 2));
      } else {
        paintStack(node, peak, elapsed - lift, promote);
      }
      frame.current = requestAnimationFrame(step);
    }
    frame.current = requestAnimationFrame(step);
  }

  function drag(e: PointerEvent<HTMLDivElement>) {
    const g = gesture.current;
    if (!g || e.pointerId !== g.id) return;
    const dy = e.clientY - g.y;
    if (!dragged.current && Math.abs(dy) < 5) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragged.current = true;
    g.velocity = (e.clientY - g.last) / Math.max(1, e.timeStamp - g.time);
    g.last = e.clientY;
    g.time = e.timeStamp;
    if (activities.length > slots.length && !reduced() && (dy > 0) !== (g.dy > 0)) {
      flushSync(() => setHandoff(dy > 0 ? { order, backward: true } : null));
    }
    g.dy = dy;
    if (!reduced()) paintStack(e.currentTarget, dy);
  }

  function finish(e: PointerEvent<HTMLDivElement>) {
    // Touch starts with implicit capture on the child. Its loss bubbles
    // when drag() moves capture to the stack, while the swipe is still live.
    if (e.type === 'lostpointercapture' && e.target !== e.currentTarget) return;
    const g = gesture.current;
    if (!g || g.id !== e.pointerId) return;
    gesture.current = null;
    if (!dragged.current) return;
    // Measure finger travel before drag resistance, even on wide foldables.
    const threshold = Math.max(16, Math.min(32, innerHeight * .03));
    const fling = e.timeStamp - g.time < 95 && g.velocity * Math.sign(g.dy) > 3;
    const vertical = Math.abs(g.dy) > Math.abs(e.clientX - g.x);
    const farEnough = Math.abs(g.dy) >= threshold;
    const commit = e.type === 'pointerup' && vertical && (fling || farEnough);
    settle(g.dy, commit);
  }

  return <>
    {picker?.(activities.map(item => 'activity' in item ? (item.activity.platform || activityLabel(item.activity)) + ' · ' + item.title : item.label), index, i => {
      setHandoff(null);
      setSelected(activities[i].key);
    })}
    {createPortal(<div className={styles.stack} ref={stack} data-stacked={activities.length > 1}
      role="group" aria-label={activities.length > 1 ? 'Live activity. Swipe up or down or use arrow keys to switch.' : visible[0].label}
      onPointerDown={e => {
        if (!e.isPrimary || e.button) return;
        dragged.current = false;
        if (activities.length < 2 || (e.target as Element).closest('[role="dialog"]')) return;
        if (frame.current) {
          // The touched card may leave the DOM when we finish the last swipe.
          e.currentTarget.setPointerCapture(e.pointerId);
          completeMotion();
        }
        gesture.current = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientY, time: e.timeStamp, velocity: 0, dy: 0 };
      }}
      onPointerMove={drag} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onClickCapture={e => {
        if ((dragged.current && e.detail) || frame.current) {
          e.preventDefault();
          e.stopPropagation();
        }
      }}
      onKeyDown={e => {
        if (activities.length < 2 || frame.current || gesture.current || (e.target as Element).closest('[role="dialog"]')) return;
        if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
        e.preventDefault();
        settle(e.key === 'ArrowUp' ? -liftDistance : liftDistance, true, true);
      }}>
      {visible.map((entry, depth) => <Card key={entry.key} entry={entry} now={now} rear={depth !== 0} />)}
    </div>, host)}
  </>;
}

// The streamed section can hydrate after the theme provider is already ready.
// Wait for this boundary to hydrate before inserting the portal.
const subscribe = () => () => {};
const getHost = () => document.getElementById('hero-now-bar');
const serverHost = () => null;

export default function HomeNowBar({ activities = [], now = 0, renderRow, allowInvite, picker }: BarProps) {
  const dismiss = useDiscordInvite(!!picker);
  const host = useSyncExternalStore(subscribe, getHost, serverHost);
  if (!host) return null;
  const entries: BarItem[] = activities.map(activity => {
    const label = activityLabel(activity);
    const subtitle = isMedia(activity) ? activity.details || activity.state || label
      : label;
    return {
      key: activityKey(activity), activity, title: activity.name, subtitle,
      label: [label + ' ' + activity.name, isMedia(activity) ? subtitle : activity.platform ?? (activity.steamAppId ? 'Steam' : undefined)].filter(Boolean).join(', '),
      row: renderRow?.(activity),
    };
  });
  if (allowInvite && dismiss) entries.push({
    key: 'discord-invite', label: 'Join the TJG Discord server', dismiss,
  });
  return entries.length ? <Stack host={host} activities={entries} now={now} picker={picker} /> : null;
}
