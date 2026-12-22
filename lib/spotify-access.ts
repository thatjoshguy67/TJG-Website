import 'server-only';

let access: { token: string; expires: number } | undefined;
let refreshing: Promise<string> | undefined;

async function refreshAccess(clientId: string, refreshToken: string) {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({ grant_type: 'refresh_token', client_id: clientId, refresh_token: refreshToken }),
    cache: 'no-store',
    signal: AbortSignal.timeout(6000),
  });
  if (!response.ok) throw new Error(`Spotify authorisation returned ${response.status}`);
  const { access_token, expires_in } = await response.json();
  if (!access_token) throw new Error('Missing Spotify access token');
  access = { token: access_token, expires: Date.now() + (expires_in - 60) * 1000 };
  return access.token;
}

export async function spotifyAccessToken() {
  const { SPOTIFY_CLIENT_ID, SPOTIFY_REFRESH_TOKEN } = process.env;
  if (!SPOTIFY_CLIENT_ID || !SPOTIFY_REFRESH_TOKEN) return;
  if (access && access.expires > Date.now()) return access.token;
  refreshing ??= refreshAccess(SPOTIFY_CLIENT_ID, SPOTIFY_REFRESH_TOKEN)
    .finally(() => { refreshing = undefined; });
  return refreshing;
}
