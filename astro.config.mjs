// @ts-check
import { defineConfig } from 'astro/config';
import fs from 'node:fs';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { contactFormEnabled } from './src/lib/flags.ts';
import { FORM_ORIGIN, SITE_LAUNCHED } from './src/lib/env.ts';

// The form provider's origin is allowed only when the form is rendered (05-spec §5.1).
const formOrigin = contactFormEnabled() ? ` ${FORM_ORIGIN}` : '';

// Sitemap (05-spec §7): a page is listed only if its built HTML is indexable, so 404 and empty
// write-up listings stay out. Pre-launch every page is noindex and robots.txt disallows all, so
// the integration is only added for SITE_LAUNCHED=true builds (it would warn "No pages found").
// The output dir is read from the resolved config so `--outDir` builds work too.
/** @type {URL | undefined} */
let outDir;
/** @type {import('astro').AstroIntegration} */
const outDirProbe = {
  name: 'out-dir-probe',
  hooks: {
    'astro:config:done': ({ config }) => {
      outDir = config.outDir;
    },
  },
};
/** @param {string} page absolute page URL */
const indexable = (page) => {
  const file = new URL(`.${new URL(page).pathname}index.html`, outDir);
  if (!fs.existsSync(file)) return false;
  return !/<meta name="robots" content="[^"]*noindex/.test(fs.readFileSync(file, 'utf8'));
};

// 05-spec §3, M0. Static output for GitHub Pages; CSP emitted as a <meta> tag (§5.7).
export default defineConfig({
  site: 'https://nnorian.github.io',
  trailingSlash: 'always',
  build: {
    format: 'directory',
    inlineStylesheets: 'never',
  },
  i18n: {
    defaultLocale: 'en',
    locales: ['en'],
    routing: { prefixDefaultLocale: false },
  },
  security: {
    csp: {
      algorithm: 'SHA-256',
      directives: [
        "default-src 'self'",
        "img-src 'self' data:",
        "font-src 'self'",
        `connect-src 'self'${formOrigin}`,
        "object-src 'none'",
        "base-uri 'self'",
        `form-action 'self'${formOrigin}`,
      ],
    },
  },
  integrations: [mdx(), ...(SITE_LAUNCHED ? [outDirProbe, sitemap({ filter: indexable })] : [])],
  // Prism emits class names only (`token keyword`), so code blocks carry no style="" attribute
  // and the CSP needs no 'unsafe-inline' (05-spec §2.5). Shiki's default output uses inline styles.
  markdown: { syntaxHighlight: 'prism' },
  vite: {
    build: { sourcemap: false },
  },
  devToolbar: { enabled: false },
});
