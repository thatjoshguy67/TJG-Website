import { useState, type ReactNode } from 'react';

// Player origins don't always serve the icon used by their parent site.
const providers = new Map([
  ['embed.figma.com', 'www.figma.com'],
  ['www.youtube-nocookie.com', 'www.youtube.com'],
  ['youtu.be', 'www.youtube.com'],
  ['player.vimeo.com', 'vimeo.com'],
]);

export default function SiteFavicon({ host, fallback }: { host: string; fallback: ReactNode }) {
  const [failed, setFailed] = useState<string>();
  const source = providers.get(host) ?? host;
  if (failed === source) return fallback;
  // Request only the site's root icon, without sharing the article URL.
  return <img key={source} className="site-favicon" width="20" height="20" alt="" loading="lazy"
    decoding="async" referrerPolicy="no-referrer" src={`https://${source}/favicon.ico`} onError={() => setFailed(source)} />;
}
