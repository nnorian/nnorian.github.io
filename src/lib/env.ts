// Build flags. SITE_LAUNCHED=false (default) → noindex everywhere, robots disallow (05-spec §7).
export const SITE_LAUNCHED = process.env.SITE_LAUNCHED === 'true';
export const SITE_URL = 'https://nnorian.github.io';
