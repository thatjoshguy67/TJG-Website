/**
 * Gets the sesl-redesign-enabled flag value.
 * Checks for a local developer override cookie (ff-sesl-redesign-enabled) first.
 * Uses Vercel Flags when FLAGS env var is set. Without Vercel Flags it follows the
 * intended rollout: on for development and preview deployments, off in production.
 * Set SESL_REDESIGN_ENABLED=true or false in .env.local to force a value locally.
 */
export async function getSeslRedesignEnabled(): Promise<boolean> {
  try {
    const { cookies } = await import('next/headers');
    const cookieStore = await cookies();
    const override = cookieStore.get('ff-sesl-redesign-enabled');
    if (override) return override.value === 'true';
  } catch {
    // cookies() not available during static generation
  }
  if (process.env.SESL_REDESIGN_ENABLED === 'true' || process.env.SESL_REDESIGN_ENABLED === 'false') {
    return process.env.SESL_REDESIGN_ENABLED === 'true';
  }
  const fallback = (process.env.VERCEL_ENV ?? process.env.NODE_ENV) !== 'production';
  if (!process.env.FLAGS) return fallback;
  try {
    const { seslRedesignEnabled } = await import('../flags');
    return Boolean(await seslRedesignEnabled());
  } catch {
    return fallback;
  }
}
