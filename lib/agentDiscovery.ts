export const serverInfo = {
  name: 'gg.tjg/projects',
  version: '1.0.0',
  description: 'Search Josh’s public portfolio for apps, design kits and other projects.',
};
export const cardType = 'application/mcp-server-card+json';
export const skill = {
  name: 'search-projects',
  description: 'Find published projects and their official links in Josh’s portfolio.',
};

export function skillMarkdown(origin: string) {
  return `---
name: ${skill.name}
description: ${skill.description}
---

# Search projects

GET ${origin}/projects.json to list projects. To filter by title or description,
pass a URL-encoded q parameter of up to 200 characters, for example
${origin}/projects.json?q=One%20UI.

Read the projects array and show the matching titles, descriptions and links.
If it is empty, report that no published projects matched.
`;
}
