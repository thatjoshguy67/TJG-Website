import { DomUtils, parseDocument } from 'htmlparser2';
import type { AnyNode } from 'domhandler';
import type { Activity } from './home-activity';

const steamId = '76561199802964008';

function text(node: AnyNode, tag: string) {
  return DomUtils.textContent(DomUtils.getElementsByTagName(tag, node, true, 1)).trim();
}

function parseSteamActivity(xml: string): Activity | null {
  const profile = parseDocument(xml, { xmlMode: true });
  if (text(profile, 'steamID64') !== steamId || text(profile, 'privacyState') !== 'public' ||
      text(profile, 'onlineState') !== 'in-game') return null;

  // The same fields occur in mostPlayedGames, even when the player is offline.
  const current = DomUtils.getElementsByTagName('inGameInfo', profile, true, 1)[0];
  if (!current) return null;
  const name = text(current, 'gameName');
  const id = text(current, 'gameLink')?.match(/^https?:\/\/(?:steamcommunity\.com|store\.steampowered\.com)\/app\/(\d+)(?:\/|$)/)?.[1];
  if (!name || !id) return null;
  const icon = text(current, 'gameIcon');
  return {
    type: 0, name, platform: 'Steam', steamAppId: Number(id),
    artwork: icon && /^https:\/\/[\w.-]+\.steamstatic\.com\//.test(icon) ? icon : undefined,
  };
}

export async function steamActivity() {
  const response = await fetch(`https://steamcommunity.com/profiles/${steamId}/?xml=1`, {
    cache: 'no-store', signal: AbortSignal.timeout(5000),
  });
  const game = response.ok ? parseSteamActivity(await response.text()) : null;
  if (!game?.steamAppId) return null;
  const stats = await gameStats(game.steamAppId).catch(() => ({}));
  return { ...game, ...stats };
}

function byClass(node: AnyNode, name: string) {
  return DomUtils.getElementsByTagName('*', node, true)
    .filter(el => el.attribs.class?.split(/\s+/).includes(name));
}

export function recentStats(html: string, appId: number) {
  const game = byClass(parseDocument(html), 'recent_game').find(row =>
    DomUtils.getElementsByTagName('a', row, true).some(link =>
      link.attribs.href === `https://steamcommunity.com/app/${appId}`));
  if (!game) return {};
  const time = DomUtils.innerText(byClass(game, 'game_info_details')).match(/([\d,.]+)\s+(hrs?|mins?) on record/i);
  const count = DomUtils.innerText(byClass(game, 'game_info_achievement_summary')).match(/(\d+)\s*\/\s*(\d+)/);
  return {
    playtime: time ? time[1] + (time[2].startsWith('h') ? 'h' : 'm') : undefined,
    achievements: count && +count[2] > 0 ? { earned: +count[1], total: +count[2] } : undefined,
  };
}

async function gameStats(appId: number) {
  const response = await fetch(`https://steamcommunity.com/profiles/${steamId}/?l=english`, {
    next: { revalidate: 300 }, signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) return {};
  return recentStats(await response.text(), appId);
}

export function parseRecentGame(html: string) {
  const row = byClass(parseDocument(html), 'recent_game')[0];
  if (!row) return null;
  const nameNode = byClass(row, 'game_name')[0];
  if (!nameNode) return null;
  const link = DomUtils.getElementsByTagName('a', nameNode, true, 1)[0];
  const id = link?.attribs.href?.match(/^https:\/\/steamcommunity\.com\/app\/(\d+)\/?$/)?.[1];
  const name = DomUtils.innerText(nameNode).trim();
  return id && name ? { name, steamAppId: Number(id) } : null;
}

async function desktopIcon(appid: number) {
  const response = await fetch(`https://api.steamcmd.net/v1/info/${appid}`, {
    next: { revalidate: 86400 }, signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) return;
  const hash = (await response.json()).data?.[appid]?.common?.clienticon;
  if (typeof hash === 'string' && /^[a-f0-9]{40}$/.test(hash)) {
    return `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${appid}/${hash}.ico`;
  }
}

async function communityIcon(appid: number) {
  const query = new URLSearchParams({ input_json: JSON.stringify({
    ids: [{ appid }], context: { language: 'english', country_code: 'GB' },
    data_request: { include_assets: true },
  }) });
  const response = await fetch(`https://api.steampowered.com/IStoreBrowseService/GetItems/v1/?${query}`, {
    next: { revalidate: 86400 }, signal: AbortSignal.timeout(5000),
  });
  if (!response.ok) return;
  const hash = (await response.json()).response?.store_items?.[0]?.assets?.community_icon;
  if (typeof hash === 'string' && /^[a-f0-9]{40}$/.test(hash)) {
    return `https://cdn.fastly.steamstatic.com/steamcommunity/public/images/apps/${appid}/${hash}.jpg`;
  }
}

export async function recentGame(includeIcons = true) {
  const response = await fetch(`https://steamcommunity.com/profiles/${steamId}/?l=english`, {
    next: { revalidate: includeIcons ? 300 : 30 }, signal: AbortSignal.timeout(3000),
  });
  if (!response.ok) return null;
  const html = await response.text();
  const game = parseRecentGame(html);
  if (!game) return null;
  if (!includeIcons) return { ...game, ...recentStats(html, game.steamAppId) };
  const [desktop, community] = await Promise.all([
    desktopIcon(game.steamAppId).catch(() => undefined),
    communityIcon(game.steamAppId).catch(() => undefined),
  ]);
  return { ...game, icon: desktop ?? community, fallbackIcon: desktop ? community : undefined };
}
