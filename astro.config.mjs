// @ts-check
import { defineConfig } from 'astro/config';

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
  // Code highlighting is chosen in M6 (05-spec §2.5): Shiki's default inline styles break the
  // CSP, so it stays off until a class-based setup or Prism is wired in.
  markdown: { syntaxHighlight: false },
  vite: {
    build: { sourcemap: false },
  },
  devToolbar: { enabled: false },
});
