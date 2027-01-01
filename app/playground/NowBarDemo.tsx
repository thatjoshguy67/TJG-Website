'use client';

import { IconButton } from '../components/ui/IconButton';
import { useEffect, useState } from 'react';
import type { Activity } from '../../lib/home-activity';
import HomeNowBar, { NowBarStack } from '../components/HomeNowBar';
import { useThemeMenuItems } from '../components/ui/useThemeMenuItems';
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
  const themes = useThemeMenuItems();
  return <Menu label="Home debug" items={[...themes, ...items]} trigger={props =>
    <IconButton {...props} aria-label="Home debug" data-hint>
      <Tool size={24} color="currentColor" aria-hidden="true" />
    </IconButton>} />;
}

export default function HomeDebug({ demo, enabled }: { demo: boolean; enabled: boolean }) {
  if (demo) return <NowBarDemo />;
  return <DebugMenu items={[{
    id: 'samples', section: 'Now Bar', label: enabled ? 'Show sample cards' : 'Now Bar flag is off',
    disabled: !enabled, href: '/?nowbar=all', onSelect: () => {},
  }]} />;
}

export function NowBarDemo({ inline = false }: { inline?: boolean }) {
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const now = (7200 + seconds) * 1000;
  const activities = samples(seconds, now);
  const renderRow = (activity: Activity) => <NowBarRow activity={activity} now={now} />;
  if (inline) return <NowBarStack activities={activities} now={now} renderRow={renderRow} />;
  return <HomeNowBar activities={activities} now={now} renderRow={renderRow} allowInvite
    picker={(labels, index, select) => <DebugMenu items={[
      { id: 'exit', section: true, label: 'Return to live activity', href: '/', onSelect: () => {} },
      ...labels.map((label, i) => ({
        id: String(i), kind: 'radio' as const, label, checked: index === i,
        section: i === 0 ? 'Sample cards' : undefined, onSelect: () => select(i),
      })),
    ]} />} />;
}
