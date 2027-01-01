'use client';

import { useEffect, type ComponentProps } from 'react';
import { FitTitle as SharedTitle, ActionLabel as SharedLabel } from '@thatjoshguy/oneui/composition';
import { useFlexEffects } from './ThemeProvider';

export function ActionLabel({ children }: { children: string }) {
  return <SharedLabel flexEffects={useFlexEffects()}>{children}</SharedLabel>;
}

export function FitTitle(props: Omit<ComponentProps<typeof SharedTitle>, 'flexEffects'>) {
  return <SharedTitle {...props} flexEffects={useFlexEffects()} />;
}

const plates = '.mobile-nav-tabs, .top-app-bar-title, .post-search-bar, .floating-search-bar';
const artwork = 'img, video, .post-hero-text, .story-card, .design-project-card, .blog-card-background, .shop-product-card';

// The controls are translucent. Hit-test the content under the centre of
// each visible plate without reading pixels or downloading a second image.
function updateGlass() {
  const changes = Array.from(document.querySelectorAll<HTMLElement>(plates), plate => {
    const box = plate.getBoundingClientRect();
    const busy = box.width > 0 && box.height > 0 && document
      .elementsFromPoint(box.left + box.width / 2, box.top + box.height / 2)
      .some(el => !plate.contains(el) && el.closest(artwork));
    return { plate, busy };
  });
  for (const { plate, busy } of changes) plate.toggleAttribute('data-over-artwork', busy);
}

export default function FlexTypography() {
  useEffect(() => {
    let timer = 0;
    const schedule = () => {
      if (!timer) timer = window.setTimeout(() => {
        timer = 0;
        updateGlass();
      }, 80);
    };
    const observer = new MutationObserver(records => {
      if (records.some(record => Array.from(record.addedNodes).some(node =>
        node instanceof HTMLElement && (node.matches(plates) || node.querySelector(plates))))) schedule();
    });
    observer.observe(document.body, { subtree: true, childList: true });
    schedule();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    document.addEventListener('load', schedule, true);
    return () => {
      observer.disconnect();
      clearTimeout(timer);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      document.removeEventListener('load', schedule, true);
      document.querySelectorAll('[data-over-artwork]').forEach(el => el.removeAttribute('data-over-artwork'));
    };
  }, []);
  return null;
}
