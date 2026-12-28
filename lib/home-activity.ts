export type Activity = {
  type: number;
  name: string;
  details?: string;
  state?: string;
  artwork?: string;
  artworkTitle?: string;
  secondaryArtwork?: string;
  secondaryTitle?: string;
  party?: [number, number];
  timestamps?: { start?: number; end?: number };
  spotifyTrackId?: string;
  device?: ReturnType<typeof playbackDevice>;
  pausedAtMs?: number;
  platform?: 'Steam' | 'Xbox';
  steamAppId?: number;
  gameArt?: { hero: string; logo: string };
  playtime?: string;
  achievements?: { earned: number; total: number };
};


export function activityDuration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const pad = (n: number) => String(n).padStart(2, '0');
  return seconds >= 3600
    ? `${Math.floor(minutes / 60)}:${pad(minutes % 60)}:${pad(seconds % 60)}`
    : `${minutes}:${pad(seconds % 60)}`;
}

export function mediaTiming(activity: Activity, now: number) {
  const { start, end } = activity.timestamps ?? {};
  if ((activity.type !== 2 && activity.type !== 3) || start == null || end == null ||
      !Number.isFinite(start) || !Number.isFinite(end) || end <= start) return;
  const total = end - start;
  const elapsed = Math.max(0, Math.min(activity.pausedAtMs ?? now - start, total));
  return { total, elapsed, paused: activity.pausedAtMs !== undefined };
}

// Discord uses the Playing type for many desktop tools as well as games.
const workApps = new Set([
  'visual studio code', 'visual studio code insiders', 'vscode', 'vs code', 'visual studio',
  'cursor', 'zed', 'android studio', 'intellij idea', 'webstorm', 'pycharm', 'xcode',
  'figma', 'blender', 'adobe photoshop', 'adobe illustrator', 'adobe premiere pro',
  'visual studio code - insiders', 'vscodium', 'windsurf', 'antigravity', 'sublime text',
  'neovim', 'vim', 'rider', 'rustrover', 'clion', 'goland', 'phpstorm', 'jetbrains rider',
  'jetbrains intellij idea', 'intellij idea ultimate', 'android studio preview', 'godot engine',
  'after effects', 'adobe after effects', 'adobe lightroom', 'illustrator', 'photoshop',
  'premiere pro', 'adobe indesign', 'affinity designer', 'sketch', 'framer', 'obsidian',
  'ableton live', 'fl studio', 'logic pro', 'audacity', 'github desktop', 'terminal', 'warp',
  'davinci resolve', 'unity', 'unreal engine', 'godot', 'notion', 'obs studio',
]);

export function activityLabel(activity: Activity) {
  if (activity.pausedAtMs !== undefined) return 'Paused';
  switch (activity.type) {
    case 0:
      if (activity.platform || activity.steamAppId) return 'Playing';
      return workApps.has(activity.name.trim().toLowerCase()) ? 'Working in' : 'Playing';
    case 1: return 'Streaming';
    case 2: return 'Listening to';
    case 3: return 'Watching';
    case 5: return 'Competing in';
    default: return 'Using';
  }
}

export function playbackDevice(name = '', type = '') {
  // Never expose custom Spotify Connect names, which can include names or rooms.
  const deviceType = type.toLowerCase();
  if (deviceType === 'gameconsole') return 'XBOX';
  if (deviceType === 'castvideo' || deviceType === 'tv') {
    if (/^(living room|55" neo qled)$/i.test(name.trim())) return '55" Neo QLED';
    if (/^34" odyssey oled g8$/i.test(name.trim())) return '34" Odyssey OLED G8';
  }
  if (/\bfold\s*8\b|\bSM-F971/i.test(name)) return 'Galaxy Z Fold8';
  if (/\bfold\s*\d*\b/i.test(name)) return 'Foldable phone';
  if (/\bbuds?\s*4\s*pro\b/i.test(name)) return 'Galaxy Buds4 Pro';
  if (/\bbuds?\s*4\b/i.test(name)) return 'Galaxy Buds4';
  if (/\bmacbook\s*pro\b/i.test(name)) return 'MacBook Pro';
  if (/\bmacbook\s*air\b/i.test(name)) return 'MacBook Air';
  if (/\bmacbook\b/i.test(name)) return 'MacBook';
  if (/\bapple\s*tv\b/i.test(name)) return 'Apple TV';
  const watch = name.match(/\bgalaxy\s*watch\s*(\d{1,2})?\s*(classic|pro|ultra|fe)?\b/i);
  if (watch) {
    const edition = ['Classic', 'Pro', 'Ultra', 'FE'].find(value => value.toLowerCase() === watch[2]?.toLowerCase());
    return `Galaxy Watch${watch[1] ?? ''}${edition ? ' ' + edition : ''}` as const;
  }
  const iphone = name.match(/\biphone\b(?:\s+([1-9]\d?e?|SE|XS?|XR|Air)(?:\s+(Pro Max|Pro|Plus|mini|Max))?\b)?/i);
  if (iphone) {
    if (!iphone[1]) return 'iPhone 15 Pro';
    const model = iphone[1].toLowerCase();
    const series = ['SE', 'X', 'XS', 'XR', 'Air'].find(value => value.toLowerCase() === model) ?? model;
    const variant = ['Pro Max', 'Pro', 'Plus', 'mini', 'Max'].find(value => value.toLowerCase() === iphone[2]?.toLowerCase());
    return ['iPhone', series, variant].filter(Boolean).join(' ') as `iPhone${string}`;
  }
  if (/\bipad\s+pro\b/i.test(name)) return 'iPad Pro';
  if (/\bipad\s+air\b/i.test(name)) return 'iPad Air';
  if (/\bipad\s+mini\b/i.test(name)) return 'iPad mini';
  if (/\bipad\b/i.test(name)) return 'iPad';
  if (/\blaptop\b/i.test(name)) return 'Laptop';
  if (/\b(airpods|buds|earbuds)\b/i.test(name)) return 'Earbuds';
  switch (deviceType) {
    case 'computer': return 'Computer';
    case 'smartphone': return 'Phone';
    case 'tablet': return 'Tablet';
    case 'castvideo':
    case 'tv': return 'TV';
    case 'speaker': return 'Speaker';
    case 'avr': return 'Audio receiver';
    case 'automobile': return 'Car';
    case 'smartwatch':
    case 'watch': return 'Watch';
    case 'headphones': return 'Headphones';
  }
}

// Compare titles across stores without dropping sequel numbers or edition names.
export function gameKey(name: string) {
  return name.replace(/[™®©]/g, '').normalize('NFKC').toLowerCase()
    .replace(/[’']/g, '').replace(/[\s:–—-]+/g, ' ').trim();
}

export type RecentSteamGame = Pick<Activity, 'name' | 'playtime' | 'achievements'> & { steamAppId: number };

export function needsSteamMatch(item: Activity) {
  return item.type === 0 && !item.platform && !item.steamAppId && activityLabel(item) === 'Playing';
}

// Recent history can identify an active Discord game, never create a session.
export function matchSteamGame(item: Activity, recent: RecentSteamGame | null): Activity {
  if (!recent || !needsSteamMatch(item) || !gameKey(recent.name) || gameKey(item.name) !== gameKey(recent.name)) return item;
  return { ...item, platform: 'Steam', steamAppId: recent.steamAppId,
    playtime: recent.playtime, achievements: recent.achievements };
}

export function mergeGameActivities(items: Activity[]) {
  const result: Activity[] = [];
  const games = new Map<string, Activity>();
  for (const item of items) {
    const key = item.type === 0 && gameKey(item.name);
    if (!key) {
      result.push(item);
      continue;
    }
    const existing = games.get(key);
    if (!existing) {
      const game = { ...item };
      games.set(key, game);
      result.push(game);
      continue;
    }
    if (item.platform === 'Steam' || (!existing.platform && item.platform === 'Xbox')) {
      existing.platform = item.platform;
      existing.steamAppId = item.steamAppId;
      existing.name = item.name;
      existing.playtime = item.playtime;
      existing.achievements = item.achievements;
      existing.artwork = item.artwork ?? existing.artwork;
    }
    existing.party ??= item.party;
    existing.secondaryArtwork ??= item.secondaryArtwork;
    existing.secondaryTitle ??= item.secondaryTitle;
    existing.timestamps ??= item.timestamps;
    existing.artwork ??= item.artwork;
    existing.details ??= item.details;
    existing.state ??= item.state;
  }
  return result;
}

export function partyLabel(size?: [number, number]) {
  if (!size) return;
  const [current, max] = size;
  if (Number.isSafeInteger(current) && Number.isSafeInteger(max) && current > 0 && max > 1 && current <= max) {
    return `${current} / ${max} players`;
  }
}

// Suppress editor metadata and common project identifiers on the public card.
export function publicActivityText(value?: string) {
  if (!value || /(?:workspace|repository|project|branch|file)\s*:|(?:^|\s)(?:[a-z]:\\|~?\/)|\S+\.(?:[jt]sx?|py|java|kt|swift|rs|go|cpp|css|html|json|md|env|psd|fig)\b/i.test(value)) return;
  return value.trim() || undefined;
}

export function publicActivity(activity: Activity): Activity {
  const work = activityLabel(activity) === 'Working in';
  const safe = (value?: string) => work ? undefined : publicActivityText(value);
  return {
    ...activity, details: safe(activity.details), state: safe(activity.state),
    artworkTitle: safe(activity.artworkTitle), secondaryTitle: safe(activity.secondaryTitle),
  };
}

export function activityKey(activity: Activity) {
  // Discord and Spotify can format the same track's metadata differently.
  if (activity.spotifyTrackId) return `spotify:${activity.spotifyTrackId}`;
  return JSON.stringify([activity.type, activity.name, activity.details, activity.platform, activity.steamAppId]);
}
