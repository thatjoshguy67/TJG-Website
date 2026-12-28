import { getHomeActivityEnabled, getHomeNowBarEnabled } from '../../../lib/getHomeActivityFlag';
import { gameKey } from '../../../lib/home-activity';

type Product = { LocalizedProperties: { ProductTitle: string; Images: { ImagePurpose: string; Uri: string }[] }[] };
type SteamItem = { name: string; id: number; type: string };
type GridImage = { url: string; style?: string; language?: string; nsfw: boolean; humor: boolean; epilepsy: boolean };

async function lookup<T>(url: string, key?: string): Promise<T | undefined> {
  try {
    const response = await fetch(url, {
      headers: key ? { Authorization: `Bearer ${key}` } : undefined,
      next: { revalidate: 86400 }, signal: AbortSignal.timeout(4000),
    });
    if (response.ok) return await response.json();
  } catch {
    // Each catalogue is optional. Keep any assets the other sources supplied.
  }
}

async function steamMatch(title: string) {
  const store = await lookup<{ items: SteamItem[] }>(
    `https://store.steampowered.com/api/storesearch/?term=${encodeURIComponent(title)}&l=english&cc=GB`);
  const key = gameKey(title);
  const matches = store?.items?.filter(item => item.type === 'app' && gameKey(item.name) === key);
  return matches?.length === 1 ? matches[0].id : undefined;
}

async function xboxArtwork(title: string) {
  const term = encodeURIComponent(title);
  const [catalogue, steamId] = await Promise.all([
    lookup<{ Products: Product[] }>(`https://displaycatalog.mp.microsoft.com/v7.0/productFamilies/Games/products?query=${term}&market=GB&languages=en-GB&fieldsTemplate=details&platform=Windows.Xbox`),
    steamMatch(title),
  ]);
  const match = gameKey(title);
  const product = catalogue?.Products?.flatMap(p => p.LocalizedProperties)
    .find(p => p?.ProductTitle && gameKey(p.ProductTitle) === match);
  function image(purpose: string, width: number) {
    const uri = product?.Images?.find(i => i.ImagePurpose === purpose)?.Uri;
    if (!uri || !/^(?:https:)?\/\/store-images\.s-microsoft\.com\/image\//.test(uri)) return;
    const url = new URL(uri, 'https://store-images.s-microsoft.com');
    url.searchParams.set('w', String(width));
    return url.href;
  }
  return { hero: image('SuperHeroArt', 1080), logo: image('TitleLogo', 320), steamId };
}

async function gridArtwork(title: string, steamId: string | null) {
  const key = process.env.STEAMGRIDDB_API_KEY;
  if (!key) return {};
  const base = 'https://www.steamgriddb.com/api/v2';
  let game = `steam/${steamId}`;
  if (!steamId) {
    const results = await lookup<{ data: { id: number; name: string }[] }>(
      `${base}/search/autocomplete/${encodeURIComponent(title)}`, key);
    const matches = results?.data?.filter(i => gameKey(i.name) === gameKey(title));
    if (matches?.length !== 1) return {};
    game = `game/${matches[0].id}`;
  }
  async function asset(kind: string) {
    const result = await lookup<{ data: GridImage[] }>(
      `${base}/${kind}/${game}?types=static&nsfw=false&humor=false&epilepsy=false`, key);
    const images = result?.data?.filter(i => !i.nsfw && !i.humor && !i.epilepsy &&
      (!i.language || i.language === 'en') &&
      /^https:\/\/cdn\d*\.steamgriddb\.com\//.test(i.url)) ?? [];
    if (kind === 'logos') {
      return (images.find(i => i.style === 'white') ?? images.find(i => i.style === 'official')
        ?? images.find(i => i.style !== 'black') ?? images[0])?.url;
    }
    return images[0]?.url;
  }
  const [hero, logo] = await Promise.all([asset('heroes'), asset('logos')]);
  return { hero, logo };
}

export async function GET(request: Request) {
  if (!(await getHomeActivityEnabled()) && !(await getHomeNowBarEnabled())) return new Response(null, { status: 404 });
  const params = new URL(request.url).searchParams;
  const title = params.get('title')?.trim();
  const id = params.get('steamId');
  if (!title || title.length > 128 || !gameKey(title) || (id !== null && !/^[1-9]\d{0,9}$/.test(id))) {
    return new Response(null, { status: 400 });
  }
  const result = params.has('grid') ? await gridArtwork(title, id)
    : params.has('steam') ? { steamId: await steamMatch(title) }
    : await xboxArtwork(title);
  return Response.json(result, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}
