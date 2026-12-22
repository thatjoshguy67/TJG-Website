import { cookies } from 'next/headers';
import { homeActivityEnabled } from '../flags';

export async function getHomeActivityEnabled(): Promise<boolean> {
  const override = (await cookies()).get('ff-home-activity-enabled')?.value;
  if (override === 'true' || override === 'false') return override === 'true';
  return (await homeActivityEnabled()) === true;
}
