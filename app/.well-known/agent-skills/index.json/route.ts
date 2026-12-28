import { createHash } from 'node:crypto';
import { skill, skillMarkdown } from '../../../../lib/agentDiscovery';
import { getSiteContext } from '../../../../lib/siteEdition';

export async function GET() {
  const { canonicalOrigin: origin } = await getSiteContext();
  return Response.json({
    $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
    skills: [{
      ...skill, type: 'skill-md',
      url: origin + '/.well-known/agent-skills/search-projects/SKILL.md',
      digest: 'sha256:' + createHash('sha256').update(skillMarkdown(origin)).digest('hex'),
    }],
  }, { headers: { 'Access-Control-Allow-Origin': '*' } });
}
