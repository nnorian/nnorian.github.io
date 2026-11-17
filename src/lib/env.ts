// Build flags. SITE_LAUNCHED=false (default) → noindex everywhere, robots disallow (05-spec §7).
export const SITE_LAUNCHED = process.env.SITE_LAUNCHED === 'true';
export const SITE_URL = 'https://nnorian.github.io';

/** Web3Forms endpoint (05-spec §2.10, §5.1). Allowed by the CSP only when the form is on. */
export const FORM_ENDPOINT = 'https://api.web3forms.com/submit';
export const FORM_ORIGIN = 'https://api.web3forms.com';
