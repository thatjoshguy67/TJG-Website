'use client';

import Image from 'next/image';
import { useLanyard, type Types } from 'use-lanyard';
import {
  AppsOutline, GameOutline, VideoOutline, VideoCallOutline, Music, ControlPause, Sports, Discord, FilterBy, FoldOutline, Laptop, LaptopOutline, SystemuiIcBuds4Solid, Tv,
  ListIcMobile, Desktop, Tablet, Headphones, ListIcTrueWirelessEarbuds,
  ListIcAiSpeaker, ListIcGameDevice, Car, Watch,
} from '@thatjoshguy/oneui-icons';
import { activityLabel, matchSteamGame, mediaTiming, mergeGameActivities, needsSteamMatch, type RecentSteamGame, partyLabel, publicActivity, publicActivityText, type Activity } from '../../lib/home-activity';
import type { Rankings } from "../../lib/spotify-top";
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Spinner from './ui/Spinner';
import { CategoryHeader, ItemGroup, NavigationRow } from './ui/Rows';
import { IconAction, LinkButton } from './ui/Button';
import PlaybackProgress from './PlaybackProgress';
import styles from './HomeActivity.module.css';

const clockFormat = { hour: '2-digit', minute: '2-digit', timeZoneName: 'long' } as const;
const ukTime = new Intl.DateTimeFormat('en-GB', { ...clockFormat, timeZone: 'Europe/London' });

function clockReading(format: Intl.DateTimeFormat, now: Date) {
  const parts = Object.fromEntries(format.formatToParts(now).map(({ type, value }) => [type, value]));
  return { digits: parts.hour + ':' + parts.minute, zone: parts.timeZoneName };
}

function clockTimes(now: Date) {
  return {
    uk: clockReading(ukTime, now),
    local: clockReading(new Intl.DateTimeFormat('en-GB', clockFormat), now),
  };
}

// Samsung Clock's small analogue widget uses a 360-unit dial.
const dialMarks = Array.from({ length: 60 }, (_, index) => (
  <g key={index} transform={`rotate(${index * 6} 180 180)`}>
    <path d="M180 5v8" strokeWidth="3" />
    {index % 5 === 0 && <path d="M180 22.4v15.7" strokeWidth="5.5" />}
  </g>
));

function ClockHand({ angle, length }: { angle: number; length: number }) {
  // Keep completed turns so CSS always interpolates towards a larger angle.
  const [rotation, setRotation] = useState(angle);
  const advance = (angle - rotation % 360 + 360) % 360;
  if (advance) setRotation(rotation + advance);

  return (
    <g className={styles.clockHand} style={{ transform: `rotate(${rotation}deg)` }}>
      <path d={`M180 180v-${length}`} />
    </g>
  );
}

function AnalogueClock({ times, visitor }: { times?: ReturnType<typeof clockTimes>; visitor: boolean }) {
  const seconds = useRef<SVGGElement>(null);
  const ready = !!times;
  useEffect(() => {
    const hand = seconds.current;
    if (!hand) return;
    const tick = () => hand.setAttribute('transform', `rotate(${new Date().getSeconds() * 6} 180 180)`);
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [ready]);

  const time = visitor ? times?.local : times?.uk;
  const [hour, minute] = time?.digits.split(':').map(Number) ?? [0, 0];
  return (
    <svg className={styles.dial} viewBox="0 0 360 360" strokeLinecap="round" aria-hidden>
      <circle cx="180" cy="180" r="180" fill="var(--dial-face)" />
      <g stroke="var(--dial-marks)">{dialMarks}</g>
      {time && <>
        <g stroke="currentColor" strokeWidth="12">
          <ClockHand angle={(hour % 12) * 30 + minute / 2} length={88} />
          <ClockHand angle={minute * 6} length={149} />
        </g>
        <g ref={seconds} fill="#f02819" stroke="#f02819">
          <path d="M180 8V180" strokeWidth="3" />
          <path d="M180 168V201" strokeWidth="6" />
          <circle cx="180" cy="180" r="9" />
        </g>
      </>}
    </svg>
  );
}

function ClockFace({ times, visitor }: { times?: ReturnType<typeof clockTimes>; visitor: boolean }) {
  const uk = times?.uk.digits ?? '––:––';
  const local = times?.local.digits ?? uk;
  return (
    <span className={styles.clockFace}>
      <span className={styles.clockPlace}>
        <strong>{visitor ? 'Your time' : 'UK'}</strong>
        <span>{visitor ? times?.local.zone : times?.uk.zone}</span>
      </span>
      <span className={styles.clockDigits} aria-hidden>
        {Array.from(uk, (digit, index) => (
          <span key={index} className={styles.clockDigit}>
            {digit === local[index] ? digit : (
              <span className={styles.digitStrip}>
                <span>{digit}</span>
                <span>{local[index]}</span>
              </span>
            )}
          </span>
        ))}
      </span>
    </span>
  );
}

export function LocalTime() {
  const [times, setTimes] = useState<ReturnType<typeof clockTimes>>();
  const [visitor, setVisitor] = useState(false);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const update = () => {
      clearTimeout(timer);
      const now = new Date();
      setTimes(clockTimes(now));
      timer = setTimeout(update, 60000 - now.getTime() % 60000);
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, []);

  const reading = visitor ? times?.local : times?.uk;
  return (
    <button type="button" className={styles.clock} aria-pressed={visitor}
      aria-label={reading && `${visitor ? 'Your time' : 'UK'}, ${reading.digits}, ${reading.zone}`}
      onPointerEnter={event => { if (event.pointerType === 'mouse') setVisitor(true); }}
      onPointerLeave={event => { if (event.pointerType === 'mouse') setVisitor(false); }}
      onBlur={() => setVisitor(false)}
      onClick={() => setVisitor(value => !value)}>
      <AnalogueClock times={times} visitor={visitor} />
      <ClockFace times={times} visitor={visitor} />
    </button>
  );
}

// Discord application IDs are not Steam IDs. Only link confirmed titles.
const steamGames = new Map([['persona 3 reload', 2161700]]);

function discordArtwork(image?: string, applicationId?: string) {
  if (image?.startsWith('mp:external/')) {
    return 'https://media.discordapp.net/' + image.slice(3);
  }
  if (applicationId && image && /^\d+$/.test(image)) {
    return `https://cdn.discordapp.com/app-assets/${applicationId}/${image}.png?size=256`;
  }
}

function spotifyActivity(song: Types.Spotify): Activity {
  return {
    type: 2,
    name: song.song,
    details: song.artist?.replace(/;\s*/g, ', '),
    state: song.album !== song.song ? song.album ?? undefined : undefined,
    artwork: song.album_art_url?.startsWith('https://i.scdn.co/') ? song.album_art_url : undefined,
    artworkTitle: song.album ?? undefined,
    timestamps: song.timestamps,
    spotifyTrackId: song.track_id ?? undefined,
  };
}

function activityHeading(activity: Activity) {
  const heading = activityLabel(activity);
  if (activity.pausedAtMs !== undefined) {
    return (
      <span className={styles.iconHeading}>
        <ControlPause size={15} color="currentColor" aria-hidden />
        {heading}
      </span>
    );
  }
  if (activity.type !== 0 || (activity.platform !== 'Steam' && activity.platform !== 'Xbox')) return heading;
  const icon = activity.platform === 'Steam' ? styles.steamIcon : styles.xboxIcon;
  return (
    <span className={styles.iconHeading}>
      <span className={icon} role="img" aria-label={activity.platform} />
      {heading}
    </span>
  );
}

function currentActivities(presence: Types.Presence | undefined, now: number): Activity[] {
  const activities: Activity[] = [];
  if (!presence || presence.discord_status === 'offline') return activities;
  const song = presence.spotify;
  if (presence.listening_to_spotify && song && song.timestamps.end > now) {
    activities.push(spotifyActivity(song));
  }

  for (const rpc of presence.activities) {
    // Custom statuses are personal text, not app activity.
    if (!Number.isInteger(rpc.type) || rpc.type === 4 || !rpc.name?.trim() || (rpc.timestamps?.end && rpc.timestamps.end <= now)) continue;
    // Lanyard also includes the Spotify session in its generic activity list.
    if (rpc.type === 2 && rpc.name === 'Spotify') continue;
    // Discord supplies platform on console activities, outside the Lanyard typings.
    const xbox = rpc.type === 0 && 'platform' in rpc && String(rpc.platform).toLowerCase() === 'xbox';
    if (rpc.type !== 0 && activities.some(item => item.type === rpc.type && item.name === rpc.name && item.details === rpc.details)) continue;
    const large = discordArtwork(rpc.assets?.large_image, rpc.application_id);
    const small = discordArtwork(rpc.assets?.small_image, rpc.application_id);
    activities.push(publicActivity({
      type: rpc.type,
      name: rpc.name,
      details: rpc.details,
      state: rpc.state,
      artwork: large ?? small,
      artworkTitle: large ? rpc.assets?.large_text : rpc.assets?.small_text,
      secondaryArtwork: large && small !== large ? small : undefined,
      secondaryTitle: rpc.assets?.small_text,
      party: rpc.party?.size,
      timestamps: rpc.timestamps,
      platform: xbox ? 'Xbox' : undefined,
      steamAppId: rpc.type === 0 && !xbox ? steamGames.get(rpc.name.toLowerCase()) : undefined,
    }));
  }
  return activities;
}

function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return seconds >= 3600
    ? `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${pad(seconds % 60)}`
    : `${minutes}:${pad(seconds % 60)}`;
}

function activityAction({ type, spotifyTrackId, steamAppId }: Activity) {
  if (type === 2 && spotifyTrackId && /^[A-Za-z0-9]{22}$/.test(spotifyTrackId)) {
    return { icon: styles.spotifyIcon, label: 'Listen on Spotify', url: `https://open.spotify.com/track/${spotifyTrackId}` };
  }
  if (type === 0 && steamAppId && Number.isSafeInteger(steamAppId) && steamAppId > 0) {
    return { icon: styles.steamIcon, label: 'View on Steam', url: `https://store.steampowered.com/app/${steamAppId}/` };
  }
}

const discordUserId = '1096693785137795162';

const statusLabels = {
  online: 'Online', idle: 'Idle', dnd: 'Do Not Disturb', offline: 'Offline',
};

type RecentGame = { name: string; steamAppId: number; icon?: string; fallbackIcon?: string };
type Profile = {
  status?: keyof typeof statusLabels;
  name?: string;
  avatar?: string;
  custom?: string;
};

export function ActivitySkeleton() {
  return (
    <div className={styles.skeleton} role="status" aria-label="Loading activity">
      <span /><span /><span />
    </div>
  );
}

function IdleActivity({ presence, connected }: { presence?: Types.Presence; connected: boolean }) {
  const [recent, setRecent] = useState<RecentGame | null>(null);
  useEffect(() => {
    if (!connected) return;
    const controller = new AbortController();
    fetch('/api/home-activity?recent=1', { signal: controller.signal })
      .then(response => response.ok ? response.json() : null)
      .then(game => { if (game?.name && Number.isSafeInteger(game.steamAppId)) setRecent(game); })
      .catch(() => {});
    return () => controller.abort();
  }, [connected]);
  const user = presence?.discord_user;
  const status = presence?.discord_status;
  const custom = status !== 'offline' && presence?.activities.find(item => item.type === 4);
  const message = custom ? [custom.emoji?.id ? undefined : custom.emoji?.name, publicActivityText(custom.state)].filter(Boolean).join(' ') : undefined;
  return (
    <DiscordStatus profile={{
      name: user?.global_name || user?.username, status, custom: message,
      avatar: user?.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.webp?size=128` : undefined,
    }} recent={recent} />
  );
}

export function DiscordStatus({ profile, recent }: { profile: Profile; recent?: RecentGame | null }) {
  const [failedIcons, setFailedIcons] = useState<string[]>([]);
  const icon = [recent?.icon, recent?.fallbackIcon].find(url => url && !failedIcons.includes(url));
  const [failedAvatar, setFailedAvatar] = useState<string>();
  const { status, name, custom } = profile;
  const avatar = profile.avatar && profile.avatar !== failedAvatar ? profile.avatar : '/images/footer/discord.png';

  return (
    <section aria-label="Discord status" className={styles.activityEntry}>
      <CategoryHeader as="h3">Discord</CategoryHeader>
      <ItemGroup className={styles.presence}>
        <div className={styles.summary}>
          <span className={styles.avatar}>
            <Image src={avatar} unoptimized alt="" width={56} height={56}
              onError={() => setFailedAvatar(profile.avatar)} />
            {status && <span className={styles.dot} data-status={status} />}
          </span>
          <span className={styles.details}>
            <strong>{name || 'Discord'}</strong>
            <span>{status ? statusLabels[status] : 'Status unavailable'}</span>
            {custom && <ActivityLine>{custom}</ActivityLine>}
          </span>
          <IconAction label="View Discord profile" className={styles.profileLink}
            href={`https://discord.com/users/${discordUserId}`}>
            <Discord size={20} color="currentColor" aria-hidden="true" />
          </IconAction>
        </div>
        {recent && (
          <NavigationRow className={styles.recentGame}
            href={`https://store.steampowered.com/app/${recent.steamAppId}/`}
            target="_blank" rel="noopener noreferrer"
            leading={icon ? (
              <Image src={icon} width={32} height={32} unoptimized alt=""
                onError={() => setFailedIcons(previous => [...previous, icon])} />
            ) : <GameOutline size={32} color="currentColor" aria-hidden />}
            label={<span className={styles.details}>
              <small className={styles.iconHeading}>
                <span className={styles.steamIcon} role="img" aria-label="Steam" />
                Recently played
              </small>
              <ActivityLine>{recent.name}</ActivityLine>
            </span>}
          />
        )}
      </ItemGroup>
    </section>
  );
}

function ActivityLine({ children, title = false }: { children: string; title?: boolean }) {
  const text = useRef<HTMLSpanElement>(null);
  const Tag = title ? 'strong' : 'span';

  useEffect(() => {
    const line = text.current!;
    const viewport = line.parentElement!;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let visible = false;
    let animations: Animation[] = [];

    function stop() {
      animations.forEach(animation => animation.cancel());
      animations = [];
    }

    function update() {
      stop();
      if (!visible || reduced.matches) return;
      const distance = Math.ceil(line.getBoundingClientRect().width - viewport.getBoundingClientRect().width);
      if (distance <= 0) return;

      // Hold each end for two seconds and travel at 32 CSS pixels per second.
      const travel = Math.max(1000, distance / 32 * 1000);
      const duration = travel + 2000;
      // Each turn joins two one-second holds. Add the missing half on first view.
      const timing: KeyframeAnimationOptions = {
        duration, delay: 1000, fill: 'backwards', direction: 'alternate', iterations: Infinity,
      };
      const start = 1000 / duration;
      const fade = 240 / duration;
      const edges = (left: string, right: string) =>
        `linear-gradient(to right, ${left}, black 14px, black calc(100% - 14px), ${right})`;
      animations = [
        line.animate([
          { transform: 'translateX(0)', offset: 0 },
          { transform: 'translateX(0)', offset: start },
          { transform: `translateX(-${distance}px)`, offset: 1 - start },
          { transform: `translateX(-${distance}px)`, offset: 1 },
        ], timing),
        viewport.animate([
          { maskImage: edges('black', 'transparent'), offset: 0 },
          { maskImage: edges('black', 'transparent'), offset: start },
          { maskImage: edges('transparent', 'transparent'), offset: start + fade },
          { maskImage: edges('transparent', 'transparent'), offset: 1 - start - fade },
          { maskImage: edges('transparent', 'black'), offset: 1 - start },
          { maskImage: edges('transparent', 'black'), offset: 1 },
        ], timing),
      ];
    }

    const resize = new ResizeObserver(update);
    resize.observe(viewport);
    resize.observe(line);
    const visibility = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      update();
    });
    visibility.observe(viewport);
    reduced.addEventListener('change', update);
    return () => {
      stop();
      resize.disconnect();
      visibility.disconnect();
      reduced.removeEventListener('change', update);
    };
  }, [children]);

  return <Tag className={styles.line}><span ref={text}>{children}</span></Tag>;
}

function useFallbackActivities(enabled: boolean, song: Types.Spotify | null) {
  // Discord drops its Spotify activity on pause. Hold the player until Spotify
  // confirms a paused position, a different track, or an ended session.
  const [previous, setPrevious] = useState(song);
  const [fallback, setFallback] = useState<Activity[]>([]);
  const [loaded, setLoaded] = useState(false);
  if (previous !== song) {
    setPrevious(song);
    if (previous && !song) {
      setFallback([spotifyActivity(previous), ...fallback.filter(item => item.type !== 2)]);
    }
  }
  const hasSong = !!song;
  const trackId = song?.track_id;
  const initial = useRef(true);
  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let checking = false;
    async function check() {
      if (controller.signal.aborted || checking || document.hidden) return;
      clearTimeout(timer);
      checking = true;
      let playing = hasSong;
      try {
        const response = await fetch(hasSong ? '/api/home-activity?discord=1' : '/api/home-activity', {
          signal: controller.signal, cache: 'no-store',
        });
        const data = response.ok ? await response.json() : null;
        if (controller.signal.aborted) return;
        const items: Activity[] = Array.isArray(data) ? data : [];
        playing ||= items.some(item => item.spotifyTrackId);
        setFallback(items);
      } catch {
        if (!controller.signal.aborted) setFallback([]);
      } finally {
        checking = false;
        if (!controller.signal.aborted) {
          setLoaded(true);
          timer = setTimeout(check, playing ? 5000 : 15_000);
        }
      }
    }
    // Allow the initial Lanyard snapshot to arrive before requesting a fallback.
    timer = setTimeout(check, initial.current ? 1500 : 0);
    initial.current = false;
    document.addEventListener('visibilitychange', check);
    window.addEventListener('focus', check);
    window.addEventListener('pageshow', check);
    return () => {
      document.removeEventListener('visibilitychange', check);
      window.removeEventListener('focus', check);
      window.removeEventListener('pageshow', check);
      clearTimeout(timer);
      controller.abort();
    };
  }, [enabled, hasSong, trackId]);
  return { fallback, loaded };
}

function useSteamMatch(activities: Activity[]) {
  const [recent, setRecent] = useState<RecentSteamGame | null>(null);
  const candidates = activities.filter(needsSteamMatch).map(item => item.name).join('\n');
  useEffect(() => {
    if (!candidates) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    async function check() {
      if (!document.hidden) {
        try {
          const response = await fetch('/api/home-activity?recent=match', { signal: controller.signal });
          const game = response.ok ? await response.json() : null;
          if (!controller.signal.aborted) setRecent(game?.name && Number.isSafeInteger(game.steamAppId) ? game : null);
        } catch {
          // Keep the last exact match on transient failures.
        }
      }
      if (!controller.signal.aborted) timer = setTimeout(check, 30_000);
    }
    void check();
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [candidates]);
  return activities.map(item => matchSteamGame(item, recent));
}

function DiscordActivity() {
  const presence = useLanyard(discordUserId);
  const [connected, setConnected] = useState(true);
  useEffect(() => {
    const update = () => setConnected(navigator.onLine);
    update();
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
    };
  }, []);
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!connected) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [connected]);

  const discord = currentActivities(presence, now);
  const hasSpotify = discord.some(item => 'spotifyTrackId' in item);
  const { fallback, loaded } = useFallbackActivities(connected, hasSpotify ? presence?.spotify ?? null : null);
  const [timedOut, setTimedOut] = useState(false);
  useEffect(() => {
    if (presence || !connected) return;
    const timeout = setTimeout(() => setTimedOut(true), 10000);
    return () => clearTimeout(timeout);
  }, [presence, connected]);

  const combined = [...discord];
  for (const item of fallback) {
    if (item.pausedAtMs === undefined && item.timestamps?.end && item.timestamps.end <= now) continue;
    if (item.type === 2) {
      if (!hasSpotify) combined.unshift(item);
      else if (item.spotifyTrackId && item.device) {
        const track = combined.find(activity => activity.spotifyTrackId === item.spotifyTrackId);
        if (track) track.device = item.device;
      }
      continue;
    }
    combined.push(item);
  }
  const activities = useSteamMatch(connected ? mergeGameActivities(combined) : []);
  const loading = connected && !timedOut && (!loaded || !presence);
  return <ActivityCards activities={activities} now={now} idle={loading
    ? <ActivitySkeleton /> : <IdleActivity presence={connected ? presence : undefined} connected={connected} />} />;
}

export function ActivityCards({ activities, now, idle }: {
  activities: Activity[]; now: number; idle?: ReactNode;
}) {
  const frame = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const container = frame.current!;
    const content = container.firstElementChild!;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    let height = content.getBoundingClientRect().height;
    let animation: Animation | undefined;
    const observer = new ResizeObserver(([entry]) => {
      const next = entry.contentRect.height;
      if (Math.abs(next - height) < 1) return;
      const from = animation?.playState === 'running' ? container.getBoundingClientRect().height : height;
      animation?.cancel();
      if (!reduced.matches && next && from) {
        animation = container.animate([{ height: from + 'px' }, { height: next + 'px' }],
          { duration: 280, easing: 'cubic-bezier(.2, 0, 0, 1)' });
      }
      height = next;
    });
    observer.observe(content);
    return () => {
      observer.disconnect();
      animation?.cancel();
    };
  }, []);

  return (
    <div className={styles.activityFrame} ref={frame}>
      <div className={styles.activityContent}>
        {activities.length ? <ActivityList activities={activities} now={now} /> : idle}
      </div>
    </div>
  );
}

function ActivityList({ activities, now }: { activities: Activity[]; now: number }) {
  const split = activities.some(item => item.type === 2 || item.type === 3) && activities.some(item => item.type !== 2 && item.type !== 3);
  const groups = split ? activities.map(item => [item]) : [activities];
  return (
    <section aria-label="Discord activity" className={`${styles.activity} ${styles.activityCards}`}>
      {groups.map(group => {
        const grouped = group.length > 1;
        const first = group[0];
        return (
          <div className={styles.activityEntry} key={grouped ? 'group' : activityKey(first)}>
            <CategoryHeader as="h3">{grouped ? 'Activities' : activityHeading(first)}</CategoryHeader>
            <ItemGroup role="list" className={styles.activityGroup}>
              {group.map(activity => (
                <ActivityRow key={activityKey(activity)} activity={activity} now={now} grouped={grouped} />
              ))}
            </ItemGroup>
          </div>
        );
      })}
    </section>
  );
}

function activityKey(activity: Activity) {
  // Discord and Spotify can format the same track's metadata differently.
  if (activity.spotifyTrackId) return `spotify:${activity.spotifyTrackId}`;
  return JSON.stringify([activity.type, activity.name, activity.details, activity.platform, activity.steamAppId]);
}

const deviceIcons: Record<string, typeof ListIcMobile> = {
  'Galaxy Z Fold8': FoldOutline, 'Foldable phone': FoldOutline, 'Galaxy Buds4 Pro': SystemuiIcBuds4Solid,
  'Galaxy Buds4': SystemuiIcBuds4Solid, 'MacBook Pro': Laptop, 'MacBook Air': Laptop,
  MacBook: Laptop, Laptop, 'Apple TV': Tv, TV: Tv, Computer: Desktop, Phone: ListIcMobile,
  '55" Neo QLED': Tv, '34" Odyssey OLED G8': Desktop,
  Tablet, Earbuds: ListIcTrueWirelessEarbuds, Headphones, Speaker: ListIcAiSpeaker,
  'Audio receiver': ListIcAiSpeaker, XBOX: ListIcGameDevice, Car, Watch,
};

type GameArt = { hero?: string; logo?: string; steamId?: number };

function useGameArt(activity: Activity) {
  const xbox = activity.platform === 'Xbox';
  const [catalogue, setCatalogue] = useState<GameArt>();
  const official: GameArt | undefined = activity.gameArt ?? catalogue;
  const [grid, setGrid] = useState<GameArt>();
  const [failed, setFailed] = useState<string[]>([]);
  const id = activity.steamAppId ?? official?.steamId;
  const steam = id ? `https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/${id}` : undefined;
  const usable = (url?: string) => url && !failed.includes(url) ? url : undefined;
  const hero = usable(official?.hero) ?? usable(steam && `${steam}/library_hero.jpg`);
  const logo = usable(official?.logo) ?? usable(steam && `${steam}/logo.png`);
  const unconfirmed = needsSteamMatch(activity);
  const needsCatalogue = (xbox || unconfirmed) && !official;
  const needsGrid = !activity.gameArt && !needsCatalogue && (xbox || !!steam || unconfirmed) && (!hero || !logo) && !grid;

  useEffect(() => {
    if (!needsCatalogue && !needsGrid) return;
    const params = new URLSearchParams({ title: activity.name });
    if (unconfirmed && needsCatalogue) params.set('steam', '1');
    if (needsGrid) {
      params.set('grid', '1');
      if (id) params.set('steamId', String(id));
    }
    const controller = new AbortController();
    const update = needsCatalogue ? setCatalogue : setGrid;
    fetch(`/api/game-artwork?${params}`, { signal: controller.signal })
      .then(response => response.ok ? response.json() : {})
      .then(data => { if (!controller.signal.aborted) update(data); })
      .catch(() => { if (!controller.signal.aborted) update({}); });
    return () => controller.abort();
  }, [activity.name, id, needsCatalogue, needsGrid, unconfirmed]);

  return {
    hero: hero ?? usable(grid?.hero) ?? usable(steam && `${steam}/header.jpg`),
    logo: logo ?? usable(grid?.logo),
    fail: (url: string) => setFailed(previous => [...previous, url]),
  };
}

type RowProps = { activity: Activity; now: number; grouped: boolean };

const fallbackIcons = {
  'Working in': LaptopOutline,
  Using: AppsOutline,
  Playing: GameOutline,
  Streaming: VideoCallOutline,
  Watching: VideoOutline,
  'Listening to': Music,
  'Competing in': Sports,
  Paused: Music,
};

function SecondaryArtwork({ activity }: { activity: Activity }) {
  const [failed, setFailed] = useState<string>();
  const src = activity.secondaryArtwork;
  if (!src || failed === src) return null;
  return <Image className={styles.secondaryArt} src={src} unoptimized width={24} height={24}
    alt={activity.secondaryTitle ?? ''} title={activity.secondaryTitle} onError={() => setFailed(src)} />;
}

function MediaProgress({ timing, artwork }: {
  timing: NonNullable<ReturnType<typeof mediaTiming>>; artwork?: string;
}) {
  return (
    <div className={styles.playback}>
      <PlaybackProgress {...timing} artwork={artwork} />
      <small>{duration(timing.elapsed)}</small>
      <small>{duration(timing.total)}</small>
    </div>
  );
}

function RichPresenceRow({ activity, now, grouped }: RowProps) {
  const [failed, setFailed] = useState<string[]>([]);
  const label = activityLabel(activity);
  const Icon = fallbackIcons[label];
  const timing = mediaTiming(activity, now);
  const artwork = [activity.artwork, activity.secondaryArtwork].find(src => src && !failed.includes(src));

  const { start, end } = activity.timestamps ?? {};
  const details = [...new Set([activity.details, activity.state])]
    .filter((line): line is string => !!line?.trim() && line !== activity.name);
  return (
    <div role="listitem" className={styles.activityRow}>
      {grouped && <div className={styles.activityHeader}><div className={styles.activityLabel}>{label}</div></div>}
      <div className={`${styles.summary} ${styles.richPresence}`}>
        {artwork ? (
          <span className={styles.rpcArtwork}>
            <Image src={artwork} alt="" width={56} height={56} unoptimized
              title={artwork === activity.artwork ? activity.artworkTitle : activity.secondaryTitle}
              onError={() => setFailed(previous => [...previous, artwork])} />
            {artwork === activity.artwork && <SecondaryArtwork activity={activity} />}
          </span>
        ) : (
          <span className={styles.appIcon} aria-hidden><Icon size={28} color="currentColor" /></span>
        )}
        <span className={styles.details}>
          <strong className={styles.gameTitle}>{activity.name}</strong>
          {details.map(line => <ActivityLine key={line}>{line}</ActivityLine>)}
          {activity.party && <ActivityParty activity={activity} />}
          {timing ? null : end && end > now ? <small>{duration(end - now)} remaining</small>
            : start && start <= now ? <small>{duration(now - start)} elapsed</small> : null}
        </span>
      </div>
      {timing && <MediaProgress timing={timing} artwork={artwork} />}
    </div>
  );
}

function ActivityParty({ activity }: { activity: Activity }) {
  const label = partyLabel(activity.party);
  return label && ![activity.details, activity.state].includes(label) ? <small>{label}</small> : null;
}

function ActivityRow(props: RowProps) {
  const { activity } = props;
  const art = useGameArt(activity);
  if (!art.hero && !art.logo && !activity.platform && !activity.steamAppId && !('spotifyTrackId' in activity)) {
    return <RichPresenceRow {...props} />;
  }
  return <MediaRow {...props} art={art} />;
}

function MediaRow({ activity, now, grouped, art }: RowProps & { art: ReturnType<typeof useGameArt> }) {
  const [loadedLogo, setLoadedLogo] = useState<string>();
  const [failedImage, setFailedImage] = useState<string>();
  const action = activityAction(activity);
  const heading = activityHeading(activity);
  const { start, end } = activity.timestamps ?? {};
  const timing = mediaTiming(activity, now);
  const artwork = activity.artwork !== failedImage ? activity.artwork : undefined;

  const DeviceIcon = activity.device?.startsWith('iPhone') ? ListIcMobile
    : activity.device?.startsWith('iPad') ? Tablet
    : activity.device?.startsWith('Galaxy Watch') ? Watch
    : activity.device && deviceIcons[activity.device];
  const { hero, logo, fail } = art;
  const showLogo = !!logo && loadedLogo === logo;
  const cover = activity.type === 2 && 'spotifyTrackId' in activity ? artwork : hero;
  const { playtime, achievements } = activity;
  const deviceChip = DeviceIcon && (
    <span className={`ui-rim ${styles.deviceChip}`}>
      <DeviceIcon size={18} color="currentColor" aria-hidden />
      {activity.device}
    </span>
  );

  return (
    <div role="listitem" className={styles.activityRow} data-cover={cover ? true : undefined}>
      {cover && (
        <Image className={styles.albumCover} src={cover} unoptimized fill alt=""
          onError={() => hero ? fail(hero) : setFailedImage(cover)} />
      )}
      {grouped && (
        <div className={styles.activityHeader}>
          <div className={styles.activityLabel}>{heading}</div>
          {deviceChip}
        </div>
      )}
      {logo && (
        <div className={styles.brandArtwork} style={showLogo ? undefined : { position: 'absolute', visibility: 'hidden' }}>
          <Image className={styles.gameBrand} src={logo} alt={activity.name} unoptimized width={128} height={72} loading="eager"
            onLoad={() => setLoadedLogo(logo)}
            onError={() => fail(logo)} />
          <SecondaryArtwork activity={activity} />
        </div>
      )}
      <div className={styles.summary}>
        {!cover && !logo && (
          <span className={styles.artwork}>
            {!artwork && activity.platform === 'Xbox' ? (
              <span className={styles.xboxIcon} aria-hidden />
            ) : (
              <Image src={artwork || '/images/footer/discord.png'} unoptimized alt="" width={72} height={72}
                title={activity.artworkTitle || activity.name} onError={() => setFailedImage(activity.artwork)} />
            )}
            <SecondaryArtwork activity={activity} />
          </span>
        )}
        <span className={styles.details}>
          {activity.type === 0 ? (
            <>
              {!showLogo && <strong className={styles.gameTitle}>{activity.name}</strong>}
              {start && start <= now ? <small>Playing for {duration(now - start)}</small> : null}
            </>
          ) : <ActivityLine title>{activity.name}</ActivityLine>}
          {!grouped && deviceChip}
          {activity.details && activity.details !== activity.platform && <ActivityLine>{activity.details}</ActivityLine>}
          {activity.state && <ActivityLine>{activity.state}</ActivityLine>}
          {activity.party && <ActivityParty activity={activity} />}
          {end && !start ? <small>{duration(end - now)} remaining</small> : null}
          {activity.type !== 0 && start && !end ? <small>{duration(now - start)} elapsed</small> : null}
        </span>
      </div>
      {(playtime || achievements) && (
        <div className={styles.gameStats}>
          {playtime && <span><b>{playtime}</b> total playtime</span>}
          {achievements && <span><b>{achievements.earned} / {achievements.total}</b> achievements</span>}
          {achievements && <progress aria-label="Steam achievements" value={achievements.earned} max={achievements.total} />}
        </div>
      )}
      {timing && <MediaProgress timing={timing} artwork={artwork} />}
      {action && (
        <LinkButton className={`ui-rim ${styles.action}`} emphasis="medium" size="compact"
          href={action.url} target="_blank" rel="noopener noreferrer">
          <span className={action.icon} aria-hidden="true" />
          {action.label}
        </LinkButton>
      )}
    </div>
  );
}

export function ActivityExamples({ children }: { children: ReactNode }) {
  return <div className={`${styles.activity} ${styles.activityCards}`}>{children}</div>;
}

export default function HomeActivity({ children }: { children: ReactNode }) {
  return (
    <aside className={`about-aside ${styles.activity}`} aria-label="Profile details">
      <LocalTime />
      <DiscordActivity />
      {children}
    </aside>
  );
}

const periods = ['Last 4 weeks', 'Last 6 months', 'Last year'].map((label, index) => ({ label, value: String(index) }));

export function SpotifyMusic({ rankings }: { rankings: Rankings }) {
  const [showArtists, setShowArtists] = useState(false);
  const [period, setPeriod] = useState(0);
  const items = rankings[period][showArtists ? 'artists' : 'tracks'];
  return (
    <section className={styles.rankings}>
      <CategoryHeader as="h3">
        <span className={styles.iconHeading}>
          <span className={styles.spotifyIcon} aria-hidden="true" />
          My music
        </span>
      </CategoryHeader>
      <div className={styles.period}>
        <Spinner narrow label="Spotify time range" options={periods} value={String(period)}
          leadingIcon={<FilterBy size={18} color="currentColor" aria-hidden="true" />}
          onChange={value => setPeriod(Number(value))} />
      </div>
      <div className={styles.music}>
        <div className={`ui-rim ${styles.tabs}`}>
          {['Top tracks', 'Top artists'].map((label, i) => (
            <button type="button" key={label} aria-pressed={showArtists === Boolean(i)}
              onClick={() => setShowArtists(Boolean(i))}>{label}</button>
          ))}
        </div>
        {items.length ? (
          <ol>
            {items.map(({ name, artist, image, url }, rank) => (
              <li key={url}>
                <a href={url} target="_blank" rel="noopener noreferrer" title={artist ? `${name} — ${artist}` : name}>
                  <span>{rank + 1}</span>
                  {image && <Image className={showArtists ? styles.artist : undefined}
                    src={image} width={32} height={32} unoptimized alt="" />}
                  <div className={styles.details}>
                    <ActivityLine title>{name}</ActivityLine>
                    {artist && <ActivityLine>{artist}</ActivityLine>}
                  </div>
                </a>
              </li>
            ))}
          </ol>
        ) : <p>No listening data for this period.</p>}
      </div>
    </section>
  );
}
