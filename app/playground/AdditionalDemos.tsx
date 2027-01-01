'use client';

import { Activity as ReactActivity, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { ActivityCards, ActivityExamples, ActivitySkeleton, DiscordStatus, LocalTime, SpotifyMusic } from '../components/HomeActivity';
import { games, presenceExamples, spotify } from './activitySamples';
import { publicActivity, type Activity } from '../../lib/home-activity';
import ShortcutPopover from '../components/ShortcutPopover';
import SearchShortcutChip from '../components/SearchShortcutChip';
import PostActions from '../blog/PostActions';
import { Button, Chip } from '../components/ui/Button';
import { Subtabs } from '../components/ui/Controls';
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
  return <div className="playground-demo-actions"><PostActions slug={examplePost.slug} preview /></div>;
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
    ...spotify,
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

function RichPresenceDemo() {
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

function DiscordStatusDemo() {
  const [state, setState] = useState<typeof states[number]>('online');
  return (
    <div className="playground-demo-stack">
      <div className="playground-demo-actions" role="group" aria-label="Discord availability">
        {states.map(value => (
          <Chip key={value} aria-pressed={state === value} onClick={() => setState(value)}>
            {value === 'dnd' ? 'Do not disturb' : value[0].toUpperCase() + value.slice(1)}
          </Chip>
        ))}
      </div>
      <ActivityExamples>
        <ActivityCards activities={[]} now={0} idle={state === 'loading' ? <ActivitySkeleton /> : (
          <DiscordStatus profile={{
            name: 'That Josh Guy', status: state === 'unavailable' ? undefined : state,
            custom: state === 'online' ? '🎧 On repeat' : undefined,
          }} recent={state === 'unavailable' ? null : {
            name: games.Steam.name, steamAppId: 1462040,
            icon: 'https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/1462040/6c18dc2f0df085da17e70d379ba85815192d7160.ico',
          }} />
        )} />
      </ActivityExamples>
    </div>
  );
}

const discordViews = [
  { id: 'status', label: 'Discord status' },
  { id: 'presence', label: 'Rich Presence' },
] as const;

export function ProfileDemo() {
  const params = useSearchParams();
  const [view, setView] = useState<typeof discordViews[number]['id']>(
    params.get('view') === 'presence' || /presence/i.test(params.get('q') ?? '') ? 'presence' : 'status',
  );
  return (
    <div className="playground-demo-stack" id="profile-demo">
      <ActivityExamples><LocalTime /></ActivityExamples>
      <Subtabs label="Discord" options={discordViews} value={view} onChange={setView}>
        <ReactActivity mode={view === 'status' ? 'visible' : 'hidden'}><DiscordStatusDemo /></ReactActivity>
        <ReactActivity mode={view === 'presence' ? 'visible' : 'hidden'}><RichPresenceDemo /></ReactActivity>
      </Subtabs>
      <ActivityExamples><SpotifyMusic rankings={sampleRankings} /></ActivityExamples>
    </div>
  );
}
