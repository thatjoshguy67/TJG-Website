import { cardType, serverInfo } from '../../../lib/agentDiscovery';
import { getSiteContext } from '../../../lib/siteEdition';

export async function GET() {
  return Response.json({
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    ...serverInfo,
    remotes: [{ type: 'streamable-http', url: (await getSiteContext()).canonicalOrigin + '/mcp' }],
  }, { headers: {
    'Content-Type': cardType, 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'public, max-age=3600',
  } });
}
