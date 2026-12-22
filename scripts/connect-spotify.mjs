// Run locally with the public Client ID from the Spotify Developer Dashboard.
// Register http://127.0.0.1:43821/callback as the app's redirect URI.
import { createHash, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { readFile, writeFile } from 'node:fs/promises';

const clientId = process.argv[2];
if (!/^[a-zA-Z0-9]{32}$/.test(clientId ?? '')) {
  throw new Error('Usage: node scripts/connect-spotify.mjs <public-client-id>');
}
const redirect = 'http://127.0.0.1:43821/callback';
const state = randomBytes(32).toString('base64url');
const verifier = randomBytes(64).toString('base64url');
const scopes = ['user-top-read', 'user-read-playback-state'];
const params = new URLSearchParams({
  client_id: clientId, response_type: 'code', redirect_uri: redirect,
  scope: scopes.join(' '), state, code_challenge_method: 'S256',
  code_challenge: createHash('sha256').update(verifier).digest('base64url'),
});

async function saveConnection(code) {
  const response = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    body: new URLSearchParams({
      client_id: clientId, grant_type: 'authorization_code', redirect_uri: redirect,
      code_verifier: verifier, code,
    }),
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error('Spotify rejected the code');
  const token = await response.json();
  if (!scopes.every(scope => token.scope?.split(' ').includes(scope)) || !/^[\w.~-]+$/.test(token.refresh_token ?? '')) {
    throw new Error('Missing permission or refresh token');
  }
  const file = new URL('../.env.local', import.meta.url);
  const existing = await readFile(file, 'utf8').catch(error => {
    if (error.code === 'ENOENT') return '';
    throw error;
  });
  const keep = existing.replace(/^SPOTIFY_(CLIENT_ID|REFRESH_TOKEN)=.*\r?\n?/gm, '');
  const values = `SPOTIFY_CLIENT_ID=${clientId}\nSPOTIFY_REFRESH_TOKEN=${token.refresh_token}\n`;
  await writeFile(file, keep + (keep && !keep.endsWith('\n') ? '\n' : '') + values, { mode: 0o600 });
}

const server = createServer(async (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Referrer-Policy', 'no-referrer');
  const url = new URL(req.url, redirect);
  if (req.headers.host !== '127.0.0.1:43821' || req.method !== 'GET' ||
      url.pathname !== '/callback' || url.searchParams.get('state') !== state) {
    res.writeHead(400).end('Invalid callback');
    return;
  }
  server.close();
  clearTimeout(timeout);
  const code = url.searchParams.get('code');
  try {
    if (!code) throw new Error('Cancelled');
    await saveConnection(code);
    res.end('Spotify connected. You can close this tab.');
    console.log('Saved Spotify connection to .env.local');
  } catch {
    res.writeHead(400).end('Spotify connection failed. Run the helper again to retry.');
    process.exitCode = 1;
  }
});
const timeout = setTimeout(() => server.close(), 600000);
server.listen(43821, '127.0.0.1', () => console.log(`https://accounts.spotify.com/authorize?${params}`));
