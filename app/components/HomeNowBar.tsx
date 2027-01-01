'use client';

import { useSyncExternalStore, type ReactNode } from 'react';
import { NowBar, type NowBarProps } from '@thatjoshguy/oneui';
import { AppsOutline, Discord, GameOutline, Music, VideoOutline } from '@thatjoshguy/oneui-icons';
import { activityDuration, activityKey, activityLabel, type Activity } from '../../lib/home-activity';
import { DISCORD_URL, useDiscordInvite } from './DiscordPopup';
import activityStyles from './HomeActivity.module.css';
import styles from './HomeNowBar.module.css';

const isMedia = (a: Activity) => a.type === 2 || a.type === 3;
const cover = (a: Activity) => a.artwork || a.gameArt?.hero || a.secondaryArtwork;

type Picker = (labels: string[], index: number, select: (index: number) => void) => ReactNode;
type BarProps = { picker?: Picker; allowInvite: boolean; activities?: Activity[]; now?: number; renderRow?: (item: Activity) => ReactNode };

// The streamed section can hydrate after the theme provider is already ready.
// Wait for this boundary to hydrate before inserting the portal.
const subscribe = () => () => {};
const getHost = () => document.getElementById('hero-now-bar');
const serverHost = () => null;

export default function HomeNowBar({ allowInvite, ...props }: BarProps) {
  const dismiss = useDiscordInvite(!!props.picker);
  const host = useSyncExternalStore(subscribe, getHost, serverHost);
  return host ? <NowBarStack {...props} host={host} dismiss={allowInvite ? dismiss : null} /> : null;
}

// Only Home needs a portal into the hero. The showcase renders the same stack in flow.
export function NowBarStack({ activities = [], now = 0, renderRow, picker, host, dismiss }:
  Omit<BarProps, 'allowInvite'> & { host?: HTMLElement; dismiss?: (() => void) | null }) {
  const entries: NowBarProps['items'][number][] = activities.map(activity => {
    const label = activityLabel(activity);
    const media = isMedia(activity);
    const game = label === 'Playing';
    const platform = activity.platform ?? (activity.steamAppId ? 'Steam' : undefined);
    const start = activity.timestamps?.start;
    const elapsed = start != null && now >= start ? activityDuration(now - start) : null;
    const subtitle = media ? activity.details || activity.state || label : label;
    const Icon = activity.type === 2 ? Music : activity.type === 3 ? VideoOutline
      : game ? GameOutline : AppsOutline;
    return {
      key: activityKey(activity),
      title: activity.name,
      label: [label + ' ' + activity.name, media ? subtitle : platform].filter(Boolean).join(', '),
      subtitle: game && elapsed ? `Playing for ${elapsed}` : subtitle,
      game, media, paused: activity.pausedAtMs !== undefined,
      gameTransition: !!(activity.steamAppId || activity.platform || activity.gameArt),
      icon: <Icon size={26} color="currentColor" />,
      artwork: cover(activity),
      trailing: game && platform ? <span role="img" title={platform} aria-label={platform}
        className={platform === 'Steam' ? activityStyles.steamIcon : activityStyles.xboxIcon} />
        : !game && !media && elapsed ? <span className="oneui-now-elapsed">{elapsed}</span> : undefined,
      panel: renderRow?.(activity),
    };
  });
  const inviteLabel = 'Join the TJG Discord server';
  if (dismiss) entries.push({
    key: 'discord-invite', label: inviteLabel,
    custom: <div className={`oneui-now-pill ${styles.invite}`}>
        <a href={DISCORD_URL} target="_blank" rel="noopener noreferrer" draggable={false} onClick={dismiss}>
          <span className="oneui-now-art" aria-hidden><Discord size={26} color="white" /></span>
          <strong>{inviteLabel}</strong>
        </a>
        <button type="button" aria-label="Dismiss Discord invitation" onClick={dismiss}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
            <path d="M3 3l10 10M3 13 13 3" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </button>
      </div>,
  });
  return <NowBar items={entries} host={host} label={host ? 'Live activity' : 'Simulated activity'}
    picker={picker && ((_, index, select) => {
      const labels = activities.map(item => (item.platform || activityLabel(item)) + ' · ' + item.name);
      if (dismiss) labels.push(inviteLabel);
      return picker(labels, index, select);
    })} />;
}
