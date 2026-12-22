import 'server-only';
import { spotifyAccessToken } from './spotify-access';

export type TopItem = { name: string; artist?: string; image?: string; url: string };
export type Rankings = { tracks: TopItem[]; artists: TopItem[] }[];
type SpotifyItem = {
  id: string;
  name: string;
  artists?: { name: string }[];
  images?: { url: string }[];
  album?: { images?: { url: string }[] };
};

const ranges = ['short_term', 'medium_term', 'long_term'];
let cached: { expires: number; data: Rankings } | undefined;
let pending: Promise<Rankings> | undefined;

async function topItems(token: string, type: 'tracks' | 'artists', range: string) {
  const response = await fetch(`https://api.spotify.com/v1/me/top/${type}?time_range=${range}&limit=5`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Spotify rankings returned ${response.status}`);
  const { items }: { items: SpotifyItem[] } = await response.json();
  return items.map(item => {
    const images = item.album?.images ?? item.images;
    const image = images?.[1]?.url ?? images?.[0]?.url;
    return {
      name: item.name,
      artist: item.artists?.map(artist => artist.name).join(', '),
      image: image?.startsWith('https://i.scdn.co/') ? image : undefined,
      url: `https://open.spotify.com/${type === 'tracks' ? 'track' : 'artist'}/${item.id}`,
    };
  });
}

async function loadRankings(): Promise<Rankings> {
  const token = await spotifyAccessToken();
  if (!token) return [];
  return Promise.all(ranges.map(async range => {
    const [tracks, artists] = await Promise.all([
      topItems(token, 'tracks', range), topItems(token, 'artists', range),
    ]);
    return { tracks, artists };
  }));
}

// Only cache display data. Coalesce simultaneous page requests on this server.
export async function getSpotifyRankings(): Promise<Rankings> {
  if (cached && cached.expires > Date.now()) return cached.data;
  pending ??= loadRankings().then(data => {
    cached = { data, expires: Date.now() + 3600_000 };
    return data;
  }).catch(error => {
    console.warn('Spotify rankings unavailable', error.message);
    cached = { data: cached?.data ?? [], expires: Date.now() + 60_000 };
    return cached.data;
  }).finally(() => { pending = undefined; });
  return pending;
}
