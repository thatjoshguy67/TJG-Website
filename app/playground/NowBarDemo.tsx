'use client';

import { useEffect, useState } from 'react';
import type { Activity } from '../../lib/home-activity';
import { useTheme } from '../components/ThemeProvider';
import HomeNowBar from '../components/HomeNowBar';
import { NowBarRow } from '../components/HomeActivity';
import { games, presenceExamples, spotify } from './activitySamples';
import Menu, { type MenuItem } from '../components/ui/Menu';
import { Tool } from '@thatjoshguy/oneui-icons';

function samples(seconds: number, now: number): Activity[] {
  const time = (elapsed: number, duration?: number) => {
    const position = duration ? (elapsed + seconds) % duration : elapsed + seconds;
    const start = now - position * 1000;
    return { start, end: duration ? start + duration * 1000 : undefined };
  };
  return [
    { ...spotify, timestamps: time(90, 210) },
    { ...games.Steam, timestamps: time(2634) },
    { ...games.Xbox, timestamps: time(724) },
    ...presenceExamples.map(({ icon, elapsed, duration, ...activity }) => ({
      ...activity, artwork: `/images/playground/rich-presence/${icon}.png`, timestamps: time(elapsed, duration),
    })),
    { ...spotify, name: 'Afterglow', details: 'North Harbour', device: 'Galaxy Z Fold8',
      spotifyTrackId: undefined, artwork: undefined, pausedAtMs: 64000, timestamps: time(64, 210) },
    { type: 0, name: 'Blender', details: 'Rendering a scene', timestamps: time(125) },
  ];
}

function DebugMenu({ items }: { items: MenuItem[] }) {
  const { theme, setTheme } = useTheme();
  const themes = (['light', 'dark', 'auto'] as const).map((mode): MenuItem => ({
    id: mode, section: mode === 'light' ? 'Theme' : undefined,
    label: { light: 'Light', dark: 'Dark', auto: 'Use system setting' }[mode],
    kind: 'radio', checked: theme === mode, keepOpen: true,
    onSelect: () => setTheme(mode),
  }));
  return <Menu label="Home debug" items={[...themes, ...items]} trigger={props =>
    <button {...props} className="top-app-bar-icon" aria-label="Home debug" data-hint>
      <Tool size={24} color="currentColor" aria-hidden="true" />
    </button>} />;
}

export default function HomeDebug({ demo, enabled }: { demo: boolean; enabled: boolean }) {
  if (demo) return <NowBarDemo />;
  return <DebugMenu items={[{
    id: 'samples', section: 'Now Bar', label: enabled ? 'Show sample cards' : 'Now Bar flag is off',
    disabled: !enabled, href: '/?nowbar=all', onSelect: () => {},
  }]} />;
}

function NowBarDemo() {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const now = (7200 + seconds) * 1000;
  return <HomeNowBar activities={samples(seconds, now)} now={now} allowInvite
    renderRow={activity => <NowBarRow activity={activity} now={now} />}
    picker={(labels, index, select) => <DebugMenu items={[
      { id: 'exit', section: true, label: 'Return to live activity', href: '/', onSelect: () => {} },
      ...labels.map((label, i) => ({
        id: String(i), kind: 'radio' as const, label, checked: index === i,
        section: i === 0 ? 'Sample cards' : undefined, onSelect: () => select(i),
      })),
    ]} />} />;
}
