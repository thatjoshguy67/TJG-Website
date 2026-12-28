import { cardType } from '../../../lib/agentDiscovery';
import { getSiteContext } from '../../../lib/siteEdition';

export async function GET() {
  const { canonicalOrigin: origin } = await getSiteContext();
  const id = 'urn:air:' + new URL(origin).hostname + ':projects';
  return Response.json({
    specVersion: '0.9',
    entries: [
      {
        identifier: id + ':mcp', type: cardType, url: origin + '/mcp/server-card',
        displayName: 'TJG project search',
        representativeQueries: ['Find Josh’s Android apps', 'Where can I get Twidget?'],
      },
      {
        identifier: id + ':openapi', type: 'application/json', url: origin + '/openapi.json',
        displayName: 'TJG Projects API',
        representativeQueries: ['List all published projects', 'Find One UI design resources'],
      },
    ],
  }, { headers: { 'Content-Type': 'application/ai-catalog+json', 'Access-Control-Allow-Origin': '*' } });
}
