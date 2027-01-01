import Showcase from './Showcase';
import { getHomeDebugMenuEnabled, getHomeNowBarEnabled } from '../../lib/getHomeActivityFlag';
import { getSiteContext } from '../../lib/siteEdition';

export default async function Playground() {
  // The inline sample uses simulated activities and needs no Home debug access.
  const { environment } = await getSiteContext();
  if (environment === 'preview') return <Showcase nowBar="inline" />;
  const homeDemo = await getHomeDebugMenuEnabled() && await getHomeNowBarEnabled();
  return <Showcase nowBar={homeDemo ? 'home' : false} />;
}
