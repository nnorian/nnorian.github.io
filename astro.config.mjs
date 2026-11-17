// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import { contactFormEnabled } from './src/lib/flags.ts';
import { FORM_ORIGIN } from './src/lib/env.ts';

// The form provider's origin is allowed only when the form is rendered (05-spec §5.1).
const formOrigin = contactFormEnabled() ? ` ${FORM_ORIGIN}` : '';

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
  integrations: [mdx()],
  // Prism emits class names only (`token keyword`), so code blocks carry no style="" attribute
  // and the CSP needs no 'unsafe-inline' (05-spec §2.5). Shiki's default output uses inline styles.
  markdown: { syntaxHighlight: 'prism' },
  vite: {
    build: { sourcemap: false },
  },
  devToolbar: { enabled: false },
});
