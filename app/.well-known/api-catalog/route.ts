import { getSiteContext } from '../../../lib/siteEdition';

export async function GET() {
  const { canonicalOrigin: origin } = await getSiteContext();
  return Response.json({ linkset: [{
    anchor: origin + '/projects.json',
    'service-desc': [{ href: origin + '/openapi.json', type: 'application/json' }],
    'service-doc': [{ href: origin + '/projects-docs', type: 'text/markdown' }],
    status: [{ href: origin + '/projects-status', type: 'application/json' }],
  }] }, { headers: { 'Content-Type': 'application/linkset+json', 'Access-Control-Allow-Origin': '*' } });
}
