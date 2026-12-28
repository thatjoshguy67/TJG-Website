import { test, expect } from '@playwright/test';
import { createHash } from 'node:crypto';

test('negotiates page content and keeps router cache keys', async ({ request }) => {
  for (const accept of ['*/*', 'text/markdown;q=0, text/html', 'text/html, text/markdown;q=0.5', 'text/markdown']) {
    const response = await request.get('/', { headers: { accept } });
    expect(response.status()).toBe(200);
    const headers = response.headers();
    expect(headers.vary).toMatch(/\bAccept\b(?!-)/i);
    expect(headers.link).toContain('rel="api-catalog"');
    expect(headers.link).toContain('rel="ai-catalog"');
    if (accept === 'text/markdown') {
      expect(headers['content-type']).toBe('text/markdown; charset=utf-8');
      const body = await response.text();
      expect(body).toContain('Josh');
      expect(body).not.toMatch(/<script|self\.__next_f/);
    } else {
      expect(headers.vary).toMatch(/\brsc\b/i);
      expect(headers['content-type']).toContain('text/html');
    }
  }
});

test('serves linked resources and the exact advertised skill digest', async ({ request, baseURL }) => {
  const get = async (path: string, type: string) => {
    const url = new URL(path, baseURL);
    expect(url.origin).toBe(new URL(baseURL!).origin);
    const response = await request.get(url.href);
    expect(response.status()).toBe(200);
    expect(response.headers()['content-type'].split(';')[0]).toBe(type);
    return response;
  };
  const { linkset: [api] } = await (await get('/.well-known/api-catalog', 'application/linkset+json')).json();
  await get(api.anchor, 'application/json');
  for (const rel of ['service-doc', 'service-desc', 'status']) await get(api[rel][0].href, api[rel][0].type);
  const catalog = await get('/.well-known/ai-catalog.json', 'application/ai-catalog+json');
  expect(catalog.headers()['access-control-allow-origin']).toBe('*');
  const entry = (await catalog.json()).entries.find((item: { type: string }) => item.type === 'application/mcp-server-card+json');
  const card = await get(entry.url, entry.type);
  expect(card.headers()['cache-control']).toBe('public, max-age=3600');
  expect(card.headers()['access-control-allow-origin']).toBe('*');
  expect((await card.json()).remotes[0].url).toBe(new URL('/mcp', baseURL).href);
  const index = await get('/.well-known/agent-skills/index.json', 'application/json');
  const [skill] = (await index.json()).skills;
  const artifact = await get(skill.url, 'text/markdown');
  expect(await artifact.text()).toContain(api.anchor);
  expect(skill.digest).toBe('sha256:' + createHash('sha256').update(await artifact.body()).digest('hex'));
});

test('MCP initializes, lists and calls the public search tool', async ({ request }) => {
  const rpc = async (method: string, params = {}) => {
    const response = await request.post('/mcp', {
      headers: { Accept: 'application/json, text/event-stream' },
      data: { jsonrpc: '2.0', id: 1, method, params },
    });
    expect(response.status()).toBe(200);
    return (await response.json()).result;
  };
  const init = await rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'test', version: '1' } });
  expect(init.serverInfo.name).toBe('gg.tjg/projects');
  const [tool] = (await rpc('tools/list')).tools;
  expect(tool.name).toBe('search_projects');
  const result = await rpc('tools/call', { name: tool.name, arguments: { query: 'One UI' } });
  expect(result.structuredContent).toEqual(await (await request.get('/projects.json?q=One%20UI')).json());
});

for (const modern of [true, false]) {
  test('WebMCP registers and executes with ' + (modern ? 'toolManager' : 'modelContext'), async ({ page }) => {
    await page.addInitScript(modern => {
      const registry = {
        async registerTool(tool: object, { signal }: { signal: AbortSignal }) {
          Object.assign(window, { registered: tool });
          signal.addEventListener('abort', () => Object.assign(window, { registered: undefined }));
        },
      };
      Object.defineProperty(window, 'toolManager', { value: modern ? registry : undefined });
      Object.defineProperty(document, 'modelContext', { value: modern ? undefined : registry });
    }, modern);
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => 'registered' in window && Reflect.get(window, 'registered'));
    const result = await page.evaluate(async () => {
      const tool = Reflect.get(window, 'registered');
      return { name: tool.name, nested: !!tool.naturalLanguageProperties, data: await tool.execute({ query: 'Twidget' }) };
    });
    expect(result.name).toBe('search_projects');
    expect(result.nested).toBe(modern);
    expect(result.data).toEqual(await (await page.request.get('/projects.json?q=Twidget')).json());
  });
}
