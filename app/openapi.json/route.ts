import { projectResults, projectTool, querySchema } from '../../lib/projectTool';
import { getSiteContext } from '../../lib/siteEdition';

export async function GET() {
  return Response.json({
    openapi: '3.1.0',
    info: { title: 'TJG Projects', version: '1.0.0' },
    servers: [{ url: (await getSiteContext()).canonicalOrigin }],
    paths: {
      '/projects.json': {
        get: {
          operationId: projectTool.name, summary: projectTool.description,
          parameters: [{ name: 'q', in: 'query', schema: querySchema }],
          responses: {
            200: { description: 'Matching projects', content: { 'application/json': { schema: projectResults } } },
            400: { description: 'Query exceeds 200 characters' },
          },
        },
      },
    },
  }, { headers: { 'Access-Control-Allow-Origin': '*' } });
}
