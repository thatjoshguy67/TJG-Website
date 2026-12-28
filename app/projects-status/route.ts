import { searchProjects } from '../../lib/agentProjects';

export async function GET() {
  try {
    await searchProjects();
    return Response.json({ status: 'ok' });
  } catch {
    return Response.json({ status: 'unavailable' }, { status: 503 });
  }
}
