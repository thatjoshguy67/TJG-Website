import { getHomeActivityEnabled, getHomeNowBarEnabled } from '../../../lib/getHomeActivityFlag';
import { recentGame, steamActivity, steamRankings } from '../../../lib/steam-activity';
import { spotifyAccessToken } from '../../../lib/spotify-access';
import { playbackDevice, type Activity } from '../../../lib/home-activity';

async function spotifyPlayback(): Promise<Activity | null> {
  const token = await spotifyAccessToken();
  if (!token) return null;
  const response = await fetch('https://api.spotify.com/v1/me/player', {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(5000),
  });
  if (response.status !== 200) return null;
  const { device, item, is_playing, progress_ms } = await response.json();
  if (typeof is_playing !== 'boolean' || (!is_playing && !device?.is_active) ||
      device?.is_private_session !== false || item?.type !== 'track' ||
      item.is_local || !item.id || !Number.isFinite(progress_ms) || progress_ms < 0 ||
      !Number.isFinite(item.duration_ms) || progress_ms >= item.duration_ms) return null;
  const start = Date.now() - progress_ms;
  const image = item.album?.images?.[0]?.url;
  return {
    type: 2,
    name: item.name,
    details: item.artists.map((artist: { name: string }) => artist.name).join(', '),
    state: item.album?.name === item.name ? undefined : item.album?.name,
    artwork: image?.startsWith('https://i.scdn.co/') ? image : undefined,
    artworkTitle: item.album?.name,
    spotifyTrackId: item.id,
    device: playbackDevice(device.name ?? '', device.type ?? ''),
    pausedAtMs: is_playing ? undefined : progress_ms,
    timestamps: { start, end: start + item.duration_ms },
  };
}

function cachedProvider(load: () => Promise<Activity | null>, ttlMs: number) {
  let snapshot: { expires: number; activity: Promise<Activity | null> } | undefined;
  return () => {
    if (!snapshot || snapshot.expires <= Date.now()) {
      snapshot = { expires: Date.now() + ttlMs, activity: load().catch(() => null) };
    }
    return snapshot.activity;
  };
}

const spotify = cachedProvider(spotifyPlayback, 4000);
// Keep the Discord enrichment cache separate so a pause triggers a fresh playback check.
const discordPlayback = cachedProvider(spotifyPlayback, 4000);
const steam = cachedProvider(steamActivity, 12_000);

export async function GET(request?: Request) {
  const params = request && new URL(request.url).searchParams;
  const live = !params?.has('recent') || params.get('recent') === 'match';
  if (!(await getHomeActivityEnabled()) && !(live && await getHomeNowBarEnabled())) {
    return new Response(null, { status: 404 });
  }
  if (params?.get('recent') === 'games') {
    return Response.json(await steamRankings(), { headers: { 'Cache-Control': 'private, max-age=300' } });
  }
  if (params?.has('recent')) {
    const match = params.get('recent') === 'match';
    return Response.json(await recentGame(!match).catch(() => null), {
      headers: { 'Cache-Control': match ? 'private, no-store' : 'private, max-age=300' },
    });
  }
  const player = params?.has('discord') ? discordPlayback : spotify;
  const activities = await Promise.all([params?.has('steamOnly') ? null : player(), steam()]);
  return Response.json(activities.filter(Boolean), { headers: { 'Cache-Control': 'private, no-store' } });
}
