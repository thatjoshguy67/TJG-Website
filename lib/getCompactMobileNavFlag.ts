import { cookies } from 'next/headers';
import { compactMobileNavEnabled } from '../flags';

export async function getCompactMobileNavEnabled(): Promise<boolean> {
  try {
    const override = (await cookies()).get('ff-compact-mobile-nav-enabled');
    if (override) return override.value === 'true';
    if (process.env.FLAGS) return Boolean(await compactMobileNavEnabled());
  } catch {
    // Use the same environment default as Settings when evaluation is unavailable.
  }
  return compactMobileNavEnabled.defaultValue === true;
}
