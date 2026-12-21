import { cookies } from 'next/headers';
import { cache } from 'react';

const requestCookies = cache(async () => cookies());

export async function resolveBooleanFlag(flag: { (): Promise<boolean>; key: string; defaultValue?: boolean }): Promise<boolean> {
  try {
    const override = (await requestCookies()).get(`ff-${flag.key}`);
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
