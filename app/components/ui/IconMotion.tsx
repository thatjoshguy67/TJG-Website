'use client';

import { useEffect } from 'react';

const timingScale = 1.15;

const controlSelector = [
  'a[href]', 'button', 'summary', '[role="button"]', '[role="option"]', '[role="slider"]',
  '.floating-search-bar', '.post-search-bar',
].join(',');

const left = ['translateX(-3px)', 'translateX(.6px)'];
const right = ['translateX(3px)', 'translateX(-.6px)'];
const up = ['translateY(-2.5px)', 'translateY(.5px)'];
const down = ['translateY(2.5px)', 'translateY(-.5px)'];
const playButton = ['scale(.88)', 'translateX(1px) scale(.92)'];
const turn = ['rotate(-10deg)', 'rotate(5deg)', 'rotate(-2deg)'];
const unfold = ['scaleX(.51) skewY(-14deg)', 'scaleX(1.04) skewY(1deg)'];

// Transform the artwork inside the viewport. The button, selection indicator,
// and any existing rotation on the outer SVG keep their own coordinate space.
const gestures: Record<string, string[]> = {
  back: left, next: right, arrowright: right, up, down,
  github: turn, youtube: playButton,
  settings: ['rotate(-10deg)', 'rotate(38deg)', 'rotate(-4deg)'],
  search: ['translate(-1px, -1px) scale(1.1)', 'translate(1.6px, -.6px) scale(1.06)', 'translate(-.3px, .4px)'],
  add: ['rotate(-10deg) scale(.9)', 'rotate(96deg) scale(1.08)', 'rotate(88deg)'],
  close: ['rotate(26deg) scale(.82)', 'rotate(-6deg) scale(1.06)'],
  minus: ['scaleX(.65)', 'scaleX(1.1)'],
  refresh: ['rotate(-16deg)', 'rotate(368deg)'],
  grid: ['rotate(-6deg) scale(.94)', 'rotate(94deg) scale(.86)', 'rotate(89deg)'],
  filter: ['translateY(1px) scaleY(.75)', 'scaleY(1.08)'],
  share: ['rotate(-12deg) scale(.9)', 'rotate(6deg) scale(1.05)'],
  heart: ['scale(1.17)', 'scale(.97)', 'scale(1.1)'],
  mail: ['translateY(1px) rotate(-5deg)', 'translateY(-2px) rotate(6deg)', 'rotate(-2deg)'],
  bell: ['rotate(-16deg)', 'rotate(12deg)', 'rotate(-7deg)', 'rotate(3deg)'],
  message: ['scale(.83)', 'scale(1.08) rotate(-5deg)', 'rotate(2deg)'],
  flight: ['translate(-1px, 1px) scale(.89)', 'translate(1.5px, -1.5px) scale(.87)'],
  wings: ['scaleX(.64)', 'scaleX(.97)', 'scaleX(.8)'],
  camera: ['scale(.85) rotate(-7deg)', 'scale(.99) rotate(3deg)'],
  play: playButton,
  tilt: turn, flask: turn,
  compare: ['translateX(-2px)', 'translateX(2px)'],
  shield: ['scaleX(.78)', 'scaleX(1.04)'],
  wrap: ['scaleX(.66)', 'scaleX(1.06)'],
};

// Only separate known, disjoint contours. Paths with holes must keep their
// winding rules. The library path stays mounted and owns the resting artwork.
function separate(path: SVGPathElement, count: number, cleanup: (() => void)[]) {
  const contours = path.getAttribute('d')?.split(/(?=M)/);
  if (contours?.length !== count || !contours.every(d => /^M.*Z$/.test(d))) return [];
  const parts = contours.map(d => {
    const part = path.cloneNode(false) as SVGPathElement;
    part.setAttribute('d', d);
    part.style.pointerEvents = 'none';
    path.after(part);
    return part;
  });
  path.setAttribute('visibility', 'hidden');
  cleanup.push(() => {
    path.removeAttribute('visibility');
    parts.forEach(part => part.remove());
  });
  return parts;
}

// Rich blog components are shared with the editor. Keep site motion local.
function articleMotion(control: Element) {
  if (control.matches('[data-accordion-trigger], [data-slot="select-trigger"]')) return 'down';
  if (control.matches('[data-slot="dialog-close"]')) return 'close';
  if (control.matches('.rich-blog-compare-handle')) return 'compare';
  if (control.matches('.rich-blog-code-actions button')) return control.hasAttribute('aria-pressed') ? 'wrap' : 'copy';
}

function play(icon: Element, kind: string) {
  const animations: Animation[] = [];
  const cleanup: (() => void)[] = [];
  const move = (target: Element, poses: string[], origin = '50% 50%', delay = 0, duration = 420, end = 'none') => {
    const frames = ['none', ...poses, end].map(transform => ({
      transform, transformOrigin: origin, easing: 'cubic-bezier(.33,0,.2,1)',
    }));
    animations.push(target.animate(frames, {
      id: 'icon-motion', duration: duration * timingScale, delay: delay * timingScale,
    }));
  };
  const paths = icon.querySelectorAll('path');
  const path = paths[0];
  if (icon instanceof HTMLImageElement) {
    move(icon, ({ download: down, open: ['translate(2px,-2px)', 'translate(-.5px,.5px)'], link: turn })[kind] ?? gestures[kind]);
  } else if (path) {
    switch (kind) {
      case 'chevron':
        move(icon, ['translateX(2px)', 'translateX(-.4px)']);
        break;
      case 'home':
        move(path, ['scale(1.09,.86)', 'translateY(-1.5px) scale(.94,1.04)', 'scale(1.04,.95)'], '50% 20px');
        break;
      case 'shopping':
      case 'cart':
        move(path, ['translateX(.7px) rotate(-10deg)', 'translateX(1.9px) rotate(2deg)', 'translateX(-.4px)'], '10px 19px');
        break;
      case 'book': {
        // The notebook cover pivots at its binding, leaving the pages behind.
        const paper = path.cloneNode(false) as SVGPathElement;
        paper.setAttribute('opacity', '.32');
        paper.setAttribute('pointer-events', 'none');
        icon.prepend(paper);
        cleanup.push(() => paper.remove());
        move(icon.querySelector('g')!, unfold, '5px 12px');
        break;
      }
      case 'document':
        move(path, unfold, '5px 12px');
        break;
      case 'contact':
        move(path, ['scale(1.05,.93)', 'scale(.98,1.04)'], '50% 21px');
        if (paths[1]) move(paths[1], ['translate(1.5px,1px)', 'translate(-.6px,-1.2px)', 'translateY(.3px)'], '50% 50%', 24);
        break;
      case 'drawer':
      case 'more':
      case 'list':
        separate(path, kind === 'list' ? 6 : 3, cleanup).reverse().forEach((part, index) => {
          const row = kind === 'list' ? Math.floor(index / 2) : index;
          const poses = kind === 'more' ? up : ['scaleX(.54)', 'scaleX(1.06)'];
          move(part, poses, row === 1 ? '20px 12px' : '4px 12px', row * 58, 310);
        });
        break;
      case 'figma':
        paths.forEach((part, index) => move(part, ['translateY(-1.4px)', 'translateY(.4px)'], '50% 50%', index * 38, 300));
        break;
      case 'apps':
        separate(path, 4, cleanup).forEach((part, i) =>
          move(part, ['rotate(18deg) scale(.78)', 'rotate(-3deg) scale(1.05)'], '50% 50%', i * 28));
        break;
      case 'copy':
      case 'link':
      case 'open':
      case 'download': {
        const [base, detail] = separate(path, 2, cleanup);
        if (!detail) break;
        if (kind === 'download') move(detail, ['translateY(-1.5px)', 'translateY(1.4px)', 'translateY(-.4px)']);
        else {
          if (kind !== 'open') move(base, ['translate(-1.3px,1.3px)', 'translate(.3px,-.3px)']);
          move(detail, ['translate(1.8px,-1.8px)', 'translate(-.4px,.4px)']);
        }
        break;
      }
      case 'top':
        if (paths[1]) move(paths[1], ['translateY(1.5px)', 'translateY(-1.7px)']);
        break;
      case 'add':
      case 'refresh':
      case 'grid':
        move(path, gestures[kind], kind === 'grid' ? '11.75px 11.75px' : '50% 50%', 0, 480,
          kind === 'refresh' ? 'rotate(360deg)' : 'rotate(90deg)');
        break;
      default:
        if (gestures[kind]) paths.forEach(part => move(part, gestures[kind]));
    }
  }
  return { animations, cleanup };
}

export default function IconMotion() {
  useEffect(() => {
    if (!Element.prototype.animate) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const active = new Map<Element, () => void>();
    function trigger(event: PointerEvent | FocusEvent) {
      if (reduced.matches || !(event.target instanceof Element)) return;
      const control = event.target.closest(controlSelector);
      if (!control || control.closest(':disabled, [aria-disabled="true"], [inert]')) return;
      if (event instanceof PointerEvent) {
        if (!event.isPrimary) return;
        if (event.type === 'pointerover') {
          if (event.pointerType !== 'mouse' || event.buttons || control.hasAttribute('data-hover-suppressed')) return;
          if (event.relatedTarget instanceof Node && control.contains(event.relatedTarget)) return;
        } else if (event.pointerType === 'mouse' || event.button !== 0) return;
      } else if (!event.target.matches(':focus-visible')) return;

      const article = articleMotion(control);
      const icon = control.querySelector(article ? 'svg' : '[data-icon-motion]');
      if (!icon || active.has(icon) || icon.closest(controlSelector) !== control) return;
      const kind = article ?? icon.getAttribute('data-icon-motion');
      if (!kind) return;
      const { animations, cleanup } = play(icon, kind);
      const finish = () => {
        if (active.get(icon) !== finish) return;
        active.delete(icon);
        animations.forEach(animation => animation.cancel());
        cleanup.forEach(restore => restore());
      };
      active.set(icon, finish);
      void Promise.all(animations.map(animation => animation.finished)).then(finish, finish);
    }
    const stop = () => active.forEach(finish => finish());
    const controller = new AbortController();
    const options = { capture: true, passive: true, signal: controller.signal };
    document.addEventListener('pointerover', trigger, options);
    document.addEventListener('pointerup', trigger, options);
    document.addEventListener('focusin', trigger, options);
    reduced.addEventListener('change', stop, options);
    return () => { controller.abort(); stop(); };
  }, []);
  return null;
}
