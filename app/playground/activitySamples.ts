import type { Activity } from '../../lib/home-activity';

export const games: Record<'Steam' | 'Xbox', Activity> = {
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

// Static examples using Discord’s VS Code asset and PreMiD application artwork.
export const presenceExamples: (Activity & { icon?: string; elapsed: number; duration?: number })[] = [
  { type: 0, name: 'Visual Studio Code', icon: 'vscode', secondaryArtwork: '/images/playground/rich-presence/tsx.png', secondaryTitle: 'TypeScript JSX', details: 'Editing HomeActivity.tsx', state: 'Workspace: TJG-Website', elapsed: 1234 },
  { type: 0, name: 'Figma', icon: 'figma', details: 'One UI Design Kit', state: 'Designing components', elapsed: 936 },
  { type: 3, name: 'YouTube', icon: 'youtube', duration: 634, details: 'Big Buck Bunny 60fps 4K', state: 'Blender', elapsed: 273 },
  { type: 1, name: 'Twitch', icon: 'twitch', details: 'Summer Games Done Quick 2023', state: 'GamesDoneQuick · Pre-Show', elapsed: 3704 },
  { type: 2, name: 'Apple Music', icon: 'apple-music', duration: 210, details: 'Back To U', state: 'runThis', elapsed: 102 },
  { type: 5, name: 'Chess.com', icon: 'chess', party: [2, 2], details: 'Hikaru vs MacDaddyMac', state: 'Blitz · 3 min', elapsed: 80 },
  { type: 0, name: 'Roblox', icon: 'roblox', party: [3, 8], details: 'Playing Adopt Me!', elapsed: 1452 },
  { type: 99, name: 'GitHub', icon: 'github', details: 'PreMiD/Activities', state: 'Browsing repository', elapsed: 247 },
];

export const spotify: Activity = {
  type: 2, name: 'Back To U', details: 'runThis', device: 'MacBook Pro',
  spotifyTrackId: '7IcgvSCAHWBIa0UUPlxZwA',
  artwork: 'https://i.scdn.co/image/ab67616d00001e0208428057bb2bcfac916bb6c8',
};
