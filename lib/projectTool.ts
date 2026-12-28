export const projectTool = {
  name: 'search_projects',
  title: 'Search projects',
  description: 'Find Josh’s published projects by title or description. Omit query to list all projects.',
  annotations: { readOnlyHint: true },
};
export const querySchema = { type: 'string', maxLength: 200 } as const;
export const projectResults = {
  type: 'object',
  required: ['projects'],
  properties: {
    projects: {
      type: 'array',
      items: {
        type: 'object',
        required: ['title', 'description', 'url'],
        properties: { title: { type: 'string' }, description: { type: 'string' }, url: { type: 'string', format: 'uri' } },
      },
    },
  },
};
