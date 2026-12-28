import { cookies, headers } from 'next/headers';
import { homeActivityEnabled, homeDebugMenuEnabled, homeNowBarEnabled, homeWallpaperEnabled } from '../flags';

async function enabled(key: string, evaluate: () => Promise<boolean>) {
  const override = (await cookies()).get('ff-' + key)?.value;
  if (override === 'true' || override === 'false') return override === 'true';
  return (await evaluate()) === true;
}

export const getHomeActivityEnabled = () => enabled('home-activity-enabled', homeActivityEnabled);
export const getHomeNowBarEnabled = () => enabled('home-now-bar-enabled', homeNowBarEnabled);
export const getHomeWallpaperEnabled = () => enabled('home-wallpaper-enabled', homeWallpaperEnabled);

export async function getHomeDebugMenuEnabled() {
  if (process.env.NODE_ENV !== 'development') return false;
  const host = (await headers()).get('host') ?? '';
  if (!/^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d+)?$/i.test(host)) return false;
  return enabled('home-debug-menu-enabled', homeDebugMenuEnabled);
}
