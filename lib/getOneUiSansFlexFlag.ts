import { cookies } from 'next/headers';
import { oneUiSansFlexEnabled, oneUiSansFlexEffectsEnabled } from '../flags';

async function resolveFlag(flag: typeof oneUiSansFlexEnabled): Promise<boolean> {
  try {
    const override = (await cookies()).get(`ff-${flag.key}`);
    if (override?.value === 'true' || override?.value === 'false') return override.value === 'true';
    if (process.env.FLAGS) {
      const value = await flag();
      if (typeof value === 'boolean') return value;
    }
  } catch {
    // Match the Settings default if the flag provider is unavailable.
  }
  return flag.defaultValue === true;
}

export const getOneUiSansFlexEnabled = () => resolveFlag(oneUiSansFlexEnabled);
export const getOneUiSansFlexEffectsEnabled = () => resolveFlag(oneUiSansFlexEffectsEnabled);
