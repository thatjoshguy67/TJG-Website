import { getProjects } from './projects';
import { getProjectsEnabled } from './getProjectsEnabledFlag';
import { getSiteContext } from './siteEdition';

export async function searchProjects(query = '') {
  const { canonicalOrigin } = await getSiteContext();
  const projects = await getProjectsEnabled() ? await getProjects() : [];
  const term = query.trim().toLowerCase();
  return {
    projects: projects.filter(({ title, description }) =>
      `${title} ${description}`.toLowerCase().includes(term)
    ).map(({ title, description, bodyUrl, actionUrl }) => ({
      title, description, url: new URL(bodyUrl || actionUrl || '/', canonicalOrigin).href,
    })),
  };
}
