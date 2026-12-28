import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import { z } from 'zod';
import { serverInfo } from '../../lib/agentDiscovery';
import { searchProjects } from '../../lib/agentProjects';
import { projectTool, querySchema } from '../../lib/projectTool';
import { getSiteContext } from '../../lib/siteEdition';

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  if (origin && origin !== (await getSiteContext()).origin) return new Response(null, { status: 403 });

  const server = new McpServer(serverInfo);
  const { name, ...metadata } = projectTool;
  server.registerTool(name, {
    ...metadata, inputSchema: { query: z.string().max(querySchema.maxLength).optional() },
  }, async ({ query }) => {
    const results = await searchProjects(query);
    return { content: [{ type: 'text', text: JSON.stringify(results) }], structuredContent: results };
  });
  const transport = new WebStandardStreamableHTTPServerTransport({
    sessionIdGenerator: undefined, enableJsonResponse: true,
  });
  await server.connect(transport);
  try {
    return await transport.handleRequest(request);
  } finally {
    await server.close();
  }
}
