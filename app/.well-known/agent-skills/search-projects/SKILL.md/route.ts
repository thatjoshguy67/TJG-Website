import { skillMarkdown } from '../../../../../lib/agentDiscovery';
import { getSiteContext } from '../../../../../lib/siteEdition';

export async function GET() {
  return new Response(skillMarkdown((await getSiteContext()).canonicalOrigin), {
    headers: { 'Content-Type': 'text/markdown; charset=utf-8', 'Access-Control-Allow-Origin': '*' },
  });
}
