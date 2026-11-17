// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';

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
        "connect-src 'self'",
        "object-src 'none'",
        "base-uri 'self'",
        "form-action 'self'",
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
