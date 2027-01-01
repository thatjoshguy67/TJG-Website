import Showcase from './Showcase';
import { getHomeDebugMenuEnabled, getHomeNowBarEnabled } from '../../lib/getHomeActivityFlag';

export default async function Playground() {
  const nowBar = await getHomeDebugMenuEnabled() && await getHomeNowBarEnabled();
  return <Showcase nowBar={nowBar} />;
}
