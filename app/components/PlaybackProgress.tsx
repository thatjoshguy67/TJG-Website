'use client';

import { useEffect, useRef, useState } from 'react';
import { artworkPalette } from '../../lib/artwork-palette';
import styles from './HomeActivity.module.css';

function sampleCover(image: HTMLImageElement) {
  const sample = document.createElement('canvas');
  sample.width = sample.height = 32;
  const context = sample.getContext('2d');
  if (!context) return;
  context.drawImage(image, 0, 0, 32, 32);
  const { data } = context.getImageData(0, 0, 32, 32);
  return artworkPalette(data);
}

// Fold8 SystemUI main media player. Frequencies span the full track, not just the fill.
const frequencies = [0.7, 0.9, 1.3, 1.7, 2];
const offsets = [0, 1.26, 2.51, 3.77, 5.03];
const blends: GlobalCompositeOperation[] = ['screen', 'lighter', 'overlay', 'source-over', 'screen'];

export default function PlaybackProgress({ elapsed, total, artwork, paused }: {
  paused: boolean;
  elapsed: number;
  total: number;
  artwork?: string;
}) {
  const [palette, setPalette] = useState<{ src: string } & ReturnType<typeof artworkPalette>>();
  const colours = palette?.src === artwork ? palette : undefined;
  useEffect(() => {
    if (!artwork) return;
    // A CORS failure here must never prevent the original album cover from loading.
    const image = new Image();
    image.crossOrigin = 'anonymous';
    image.onload = () => {
      const sample = sampleCover(image);
      if (sample) setPalette({ src: artwork, ...sample });
    };
    image.src = artwork;
    return () => { image.onload = null; };
  }, [artwork]);

  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const value = Math.max(0, Math.min(elapsed, total));

  useEffect(() => {
    if (paused) return;
    const surface = canvas.current!;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const track = root.current!;
    const fallback = getComputedStyle(track).color;
    const waves = [25, 0, -20, 35, -10].map(offset => !colours
      ? fallback : `hsl(${colours.hue + offset * colours.saturation / 92} ${colours.saturation}% ${offset === 0 ? 58 : 74}%)`);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let visible = false;
    let fraction = 0;
    let scale = 0;

    // Draw in a fixed coordinate space. CSS scales the canvas with the played portion.
    const paint = (time: number) => {
      const width = surface.width;
      const height = surface.height;
      const phase = -4.5 * time / 1000;
      ctx.clearRect(0, 0, width, height);
      waves.forEach((colour, layer) => {
        ctx.globalCompositeOperation = blends[layer];
        ctx.fillStyle = colour;
        ctx.globalAlpha = (220 - layer * 20) / 255;
        ctx.beginPath();
        ctx.moveTo(0, height);
        for (let i = 0; i <= 120; i++) {
          const x = i / 120;
          const envelope = 4 * x * (1 - x);
          const angle = 6 * Math.PI * x * fraction * frequencies[layer] + phase + offsets[layer];
          const crest = envelope * (1 - envelope * Math.sin(angle)) / 2;
          const amplitude = crest * (1 - layer * 0.15) * scale;
          ctx.lineTo(x * width, height * (1 - amplitude));
        }
        ctx.lineTo(width, height);
        ctx.fill();
      });
      if (!reduced.matches) frame = requestAnimationFrame(paint);
    };

    function update() {
      cancelAnimationFrame(frame);
      if (visible) paint(reduced.matches ? 0 : performance.now());
    }
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    const resize = new ResizeObserver(() => {
      const played = surface.getBoundingClientRect().width;
      const firstMeasurement = fraction === 0;
      fraction = played / Math.max(1, track.getBoundingClientRect().width);
      scale = played < 7 ? 0.1 : fraction < 1 / 6 ? 0.3 : 1;
      // Keep the reduced-motion waveform still while the playback marker advances.
      if (reduced.matches && firstMeasurement) update();
    });
    resize.observe(surface);
    resize.observe(track);
    observer.observe(track);
    reduced.addEventListener('change', update);
    return () => {
      observer.disconnect();
      resize.disconnect();
      reduced.removeEventListener('change', update);
      cancelAnimationFrame(frame);
    };
  }, [colours, paused]);

  return (
    <div ref={root} data-paused={paused || undefined} className={styles.track} style={!colours ? undefined : {
      color: `light-dark(hsl(${colours.hue} ${colours.saturation}% 35%), hsl(${colours.hue} ${colours.saturation}% ${82 - colours.saturation * 0.2}%))`,
    }}>
      <progress aria-label="Playback progress" value={value} max={total} />
      <div className={styles.played} style={{ width: `${100 * value / total}%` }}>
        {!paused && <canvas ref={canvas} width={1024} height={32} aria-hidden />}
      </div>
      <div className={styles.remaining} />
    </div>
  );
}
