'use client';

import '../shop/shop.css';
import { useEffect, useState } from 'react';
import { ActivityCards, ActivityExamples, ActivitySkeleton, DiscordStatus, LocalTime, SpotifyMusic } from '../components/HomeActivity';
import { publicActivity, type Activity } from '../../lib/home-activity';
import ShortcutPopover from '../components/ShortcutPopover';
import SearchShortcutChip from '../components/SearchShortcutChip';
import { ReadingPreferenceRows } from '../blog/ReadingPreferenceControls';
import PostActions from '../blog/PostActions';
import { Button, Chip } from '../components/ui/Button';
import { ChoiceRow, ItemGroup } from '../components/ui/Rows';
import { READING_LAYOUT_CHOICES } from '../blog/readingPreferenceDefinitions';
import { BlogContentCard, CarouselContentCard, ShopContentCard } from '../components/ContentCards';
import type { BlogSummary } from '../../lib/blog';
import './playground.css';

const examplePost: BlogSummary = {
  id: 'playground-post',
  slug: 'getaway-driver-final-major-project',
  title: { rendered: 'Final Major Project Getaway Driver' },
  excerpt: { rendered: 'Research, planning and production from the final major project.' },
  date: '2026-03-16T00:00:00Z',
  categories: ['final-major-project'],
  tags: [],
  featuredImageUrl: '/images/projects/oneui-bento.png',
};

export function PopoverDemo() {
  return (
    <div className="playground-demo-actions playground-demo-centered">
      <ShortcutPopover title="Search" content={<span>Focus the search field with <SearchShortcutChip />.</span>}>
        {descriptionId => <Button aria-describedby={descriptionId}>Search hint</Button>}
      </ShortcutPopover>
      <ShortcutPopover title="Navigation" placement="right" content={<span>Press <kbd className="keyboard-shortcut-chip">/</kbd> to expand or collapse navigation.</span>}>
        {descriptionId => <Button emphasis="medium" aria-describedby={descriptionId}>Navigation hint</Button>}
      </ShortcutPopover>
    </div>
  );
}

export function MenusDemo() {
  const [preferences, setPreferences] = useState({ compact: false, focus: false, search: true });
  return <div className="playground-demo-stack">
    <PostActions slug={examplePost.slug} preview />
    <ItemGroup aria-label="Reading preferences">
      <ChoiceRow label="Reading layout" description="Text size, paragraph spacing, and image size" options={READING_LAYOUT_CHOICES}
        value={preferences.compact} onChange={compact => setPreferences(current => ({ ...current, compact }))} />
      <ReadingPreferenceRows preferences={preferences} setPreferences={setPreferences} />
    </ItemGroup>
  </div>;
}

export function ContentCardsDemo() {
  const [variant, setVariant] = useState<'shop' | 'blog' | 'carousel'>('shop');
  return (
    <div className="playground-demo-stack">
      <div className="playground-demo-actions" role="group" aria-label="Content card variant">
        {(['shop', 'blog', 'carousel'] as const).map(value => (
          <Chip key={value} aria-pressed={variant === value} onClick={() => setVariant(value)}>
            {value === 'carousel' ? 'Home carousel' : value === 'shop' ? 'Shop' : 'Blog'}
          </Chip>
        ))}
      </div>
      {variant === 'shop' && <ShopContentCard product={{ id: 'playground-product', name: 'One UI Design Kit', url: '/shop', imageUrl: '/images/projects/oneui-design-kit-cover-light.png', formattedPrice: 'Example price' }} />}
      {variant === 'blog' && <BlogContentCard post={examplePost} categories={['Final Major Project']} />}
      {variant === 'carousel' && (
        <div className="playground-card-carousel" aria-label="Home content card carousel" tabIndex={0}>
          <CarouselContentCard post={{ id: examplePost.id, slug: examplePost.slug, title: examplePost.title.rendered, thumbnail: examplePost.featuredImageUrl, date: examplePost.date }} />
          <CarouselContentCard post={{ id: 'playground-fallback', slug: examplePost.slug, title: 'Content card without a thumbnail', thumbnail: null, date: examplePost.date }} />
        </div>
      )}
    </div>
  );
}

const games: Record<'Steam' | 'Xbox', Activity> = {
  Steam: {
    type: 0, platform: 'Steam', name: 'FINAL FANTASY VII REMAKE INTERGRADE',
    steamAppId: 1462040, playtime: '1.6h', achievements: { earned: 4, total: 63 },
    gameArt: {
      hero: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1462040/library_hero.jpg',
      logo: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/1462040/logo.png',
    },
  },
  Xbox: {
    type: 0, platform: 'Xbox', name: 'Persona 3 Reload',
    gameArt: {
      hero: 'https://store-images.s-microsoft.com/image/apps.8241.13660021874166335.cf99aaa0-1039-41d3-bafe-7239ec9e261c.ac0a1769-521b-48ab-83ff-63960aa88339?w=1080',
      logo: 'https://shared.fastly.steamstatic.com/store_item_assets/steam/apps/2161700/logo.png',
    },
  },
};

export function ActivityCardsDemo() {
  const [platform, setPlatform] = useState<keyof typeof games | null>('Steam');
  const [music, setMusic] = useState(true);
  const [paused, setPaused] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [position, setPosition] = useState(90);
  useEffect(() => {
    const timer = setInterval(() => {
      setSeconds(value => value + 1);
      if (music && !paused) setPosition(value => (value + 1) % 210);
    }, 1000);
    return () => clearInterval(timer);
  }, [music, paused]);

  // A fixed clock keeps the sample independent of live account data and hydration timing.
  const gameStart = 1000;
  const now = gameStart + (43 * 60 + 54 + seconds) * 1000;
  const start = now - position * 1000;
  const activities: Activity[] = [];
  if (music) activities.push({
    type: 2, name: 'Back To U', details: 'runThis', device: 'MacBook Pro',
    spotifyTrackId: '7IcgvSCAHWBIa0UUPlxZwA',
    artwork: 'https://i.scdn.co/image/ab67616d00001e0208428057bb2bcfac916bb6c8',
    timestamps: { start, end: start + 210000 }, pausedAtMs: paused ? position * 1000 : undefined,
  });
  if (platform) activities.push({ ...games[platform], timestamps: { start: gameStart } });

  return (
    <div id="activity-cards" className="playground-demo-stack">
      <div className="playground-demo-actions" role="group" aria-label="Activity card variants">
        <Chip aria-pressed={music} disabled={!platform} onClick={() => setMusic(!music)}>Spotify</Chip>
        {(['Steam', 'Xbox'] as const).map(value => (
          <Chip key={value} aria-pressed={platform === value} disabled={!music && platform === value}
            onClick={() => setPlatform(platform === value ? null : value)}>{value}</Chip>
        ))}
        {music && <Chip kind="action" onClick={() => setPaused(!paused)}>{paused ? 'Resume' : 'Pause'}</Chip>}
      </div>
      <ActivityCards activities={activities} now={now} />
    </div>
  );
}

// Static examples using Discord’s VS Code asset and PreMiD application artwork.
const presenceExamples: (Activity & { icon?: string; elapsed: number; duration?: number })[] = [
  { type: 0, name: 'Visual Studio Code', icon: 'vscode', secondaryArtwork: '/images/playground/rich-presence/tsx.png', secondaryTitle: 'TypeScript JSX', details: 'Editing HomeActivity.tsx', state: 'Workspace: TJG-Website', elapsed: 1234 },
  { type: 0, name: 'Figma', icon: 'figma', details: 'One UI Design Kit', state: 'Designing components', elapsed: 936 },
  { type: 3, name: 'YouTube', icon: 'youtube', duration: 634, details: 'Big Buck Bunny 60fps 4K', state: 'Blender', elapsed: 273 },
  { type: 1, name: 'Twitch', icon: 'twitch', details: 'Summer Games Done Quick 2023', state: 'GamesDoneQuick · Pre-Show', elapsed: 3704 },
  { type: 2, name: 'Apple Music', icon: 'apple-music', duration: 210, details: 'Back To U', state: 'runThis', elapsed: 102 },
  { type: 5, name: 'Chess.com', icon: 'chess', party: [2, 2], details: 'Hikaru vs MacDaddyMac', state: 'Blitz · 3 min', elapsed: 80 },
  { type: 0, name: 'Roblox', icon: 'roblox', party: [3, 8], details: 'Playing Adopt Me!', elapsed: 1452 },
  { type: 99, name: 'GitHub', icon: 'github', details: 'PreMiD/Activities', state: 'Browsing repository', elapsed: 247 },
];

export function RichPresenceDemo() {
  const [selected, setSelected] = useState(presenceExamples[0]);
  const [seconds, setSeconds] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setSeconds(value => value + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  const [hideArt, setHideArt] = useState(false);
  const [privacy, setPrivacy] = useState(false);
  const [multiple, setMultiple] = useState(false);
  const { icon, elapsed, duration, ...activity } = selected;
  const artwork = hideArt ? undefined : `/images/playground/rich-presence/${icon}.png`;
  const position = duration ? (elapsed + seconds) % duration : elapsed + seconds;
  const activities: Activity[] = [{
    ...activity, artwork,
    secondaryArtwork: hideArt ? undefined : activity.secondaryArtwork,
    timestamps: { start: 1000, end: duration ? (duration + 1) * 1000 : undefined },
  }];
  if (multiple) activities.push(activity.name === 'Figma'
    ? { type: 1, name: 'Twitch', details: 'Live design session', artwork: '/images/playground/rich-presence/twitch.png' }
    : { type: 0, name: 'Figma', details: 'One UI Design Kit', artwork: '/images/playground/rich-presence/figma.png' });
  return (
    <div id="rich-presence" className="playground-demo-stack">
      <div className="playground-demo-actions" role="group" aria-label="Rich Presence examples">
        {presenceExamples.map(example => (
          <Chip key={example.name} aria-pressed={selected === example} onClick={() => setSelected(example)}>
            {example.name}
          </Chip>
        ))}
      </div>
      <div className="playground-demo-actions" role="group" aria-label="Presence options">
        <Chip kind="filter" aria-pressed={hideArt} onClick={() => setHideArt(!hideArt)}>Missing artwork</Chip>
        <Chip kind="filter" aria-pressed={multiple} onClick={() => setMultiple(!multiple)}>Multiple activities</Chip>
        <Chip kind="filter" aria-pressed={privacy} onClick={() => setPrivacy(!privacy)}>Privacy filter</Chip>
      </div>
      <ActivityCards activities={privacy ? activities.map(publicActivity) : activities} now={(position + 1) * 1000} />
    </div>
  );
}

const tracks = [
  ['Back To U', 'runThis', '7IcgvSCAHWBIa0UUPlxZwA', '08428057bb2bcfac916bb6c8'],
  ['CSIRAC - DJ_Dave Live Code Edit', 'Ninajirachi, DJ_Dave', '2LjltXxSe0gSBrFegMTbwG', '5627491f58da1415e3d01f08'],
  ['Mona Lisa - Maybe Mashup', 'Porter Robinson, Frost Children, G. Jones', '7gxYk1VcxkIE7p5SjzZr8T', '884aadc746fecbdb9ec28db3'],
].map(([name, artist, id, image]) => ({
  name, artist, url: `https://open.spotify.com/track/${id}`, image: `https://i.scdn.co/image/ab67616d00001e02${image}`,
}));
const artists = [
  ['runThis', '0vppaWfrkLPKrb7GJBTjWY', '2f538dc782c56eac2412963e'],
  ['Porter Robinson', '3dz0NnIZhtKKeXZxLOxCam', 'f67786cf70976b5d87b27b5a'],
  ['Linkin Park', '6XyY86QOPPrYVGvF9ch6wz', '527d95dabbe8b8b527e8136f'],
].map(([name, id, image]) => ({
  name, url: `https://open.spotify.com/artist/${id}`, image: `https://i.scdn.co/image/ab67616100005174${image}`,
}));
const sampleRankings = [0, 1, 2].map(offset => ({
  tracks: tracks.slice(offset).concat(tracks.slice(0, offset)),
  artists: artists.slice(offset).concat(artists.slice(0, offset)),
}));
const states = ['online', 'idle', 'dnd', 'offline', 'loading', 'unavailable'] as const;

export function ProfileDemo() {
  const [state, setState] = useState<typeof states[number]>('online');
  return (
    <div className="playground-demo-stack" id="profile-demo">
      <div className="playground-demo-actions" role="group" aria-label="Discord availability">
        {states.map(value => (
          <Chip key={value} aria-pressed={state === value} onClick={() => setState(value)}>
            {value === 'dnd' ? 'Do not disturb' : value[0].toUpperCase() + value.slice(1)}
          </Chip>
        ))}
      </div>
      <ActivityExamples>
        <LocalTime />
        <ActivityCards activities={[]} now={0} idle={state === 'loading' ? <ActivitySkeleton /> : (
          <DiscordStatus profile={{
            name: 'That Josh Guy', status: state === 'unavailable' ? undefined : state,
            custom: state === 'online' ? '🎧 On repeat' : undefined,
          }} recent={state === 'unavailable' ? null : {
            name: games.Steam.name, steamAppId: 1462040,
            icon: 'https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/1462040/6c18dc2f0df085da17e70d379ba85815192d7160.ico',
          }} />
        )} />
        <SpotifyMusic rankings={sampleRankings} />
      </ActivityExamples>
    </div>
  );
}
