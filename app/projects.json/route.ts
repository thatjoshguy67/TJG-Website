import { searchProjects } from '../../lib/agentProjects';
import { querySchema } from '../../lib/projectTool';

export async function GET(request: Request) {
  const query = new URL(request.url).searchParams.get('q') ?? '';
  if (query.length > querySchema.maxLength) return Response.json({ error: 'Query too long' }, { status: 400 });
  return Response.json(await searchProjects(query), { headers: { 'Cache-Control': 'private, no-store' } });
}
