import { cookies } from 'next/headers';
import { oneUiSansFlexEnabled } from '../flags';

export async function getOneUiSansFlexEnabled(): Promise<boolean> {
  try {
    const override = (await cookies()).get(`ff-${oneUiSansFlexEnabled.key}`);
    if (override?.value === 'true' || override?.value === 'false') return override.value === 'true';
    if (process.env.FLAGS) {
      const value = await oneUiSansFlexEnabled();
      if (typeof value === 'boolean') return value;
    }
  } catch {
    // Match the Settings default if the flag provider is unavailable.
  }
  return oneUiSansFlexEnabled.defaultValue === true;
}
