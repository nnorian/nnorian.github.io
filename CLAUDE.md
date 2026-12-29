# CLAUDE.md — nnorian.github.io

## Purpose

Personal CV site and permanent achievement log for Ecaterina Kushnirenko (handle `nnorian`), a Web & API
Security Engineer holding the HTB CWES. Recruiters must get role, edge (web/API + LLM) and CWES within
5 seconds on a phone, with email, LinkedIn and GitHub one click away. A single long
"plain view" page holds 100% of the content; an opt-in terminal and easter eggs are extras for the
security community. Static, €0, GitHub Pages at https://nnorian.github.io/.

## Source of truth

- `docs/` is private planning material: gitignored, on the owner's machine only. Never commit it or
  copy its notes into tracked files. Code comments cite it by number ("05-spec §2", "DV-12").
- `docs/05-spec.md` (technical spec, build plan M0–M12) and `docs/06-design.md` (design system) are the
  source of truth. **Ask before deviating.** Record every agreed deviation in `docs/DEVIATIONS.md`.
- `docs/04-content.md` is the copy; `docs/01–03` are background (facts, context, research).
- 06-design overrides V1–V6 (light + dark themes, orange/ink palette, Unbounded + IBM Plex Mono,
  pass card instead of ASCII hero, seal favicon) were approved on 2026-11-17.

## Stack

- Astro 7 (static output), TypeScript strict, vanilla scoped CSS + global tokens, no UI framework.
- Node 22 LTS (`.nvmrc`). Content in YAML (Zod-validated), write-ups in MDX (from M6).
- Self-hosted fonts in `public/fonts/` (built by `scripts/build-fonts.py`, committed).
- CSP via Astro `security.csp` (hashed `<meta>`), no `'unsafe-inline'`.
- Tooling: `@astrojs/check`, ESLint (flat, typescript-eslint + eslint-plugin-astro), Prettier.

## Commands

| Command                            | What it does                                                    |
| ---------------------------------- | --------------------------------------------------------------- |
| `npm run dev`                      | Dev server at http://localhost:4321/                            |
| `npm run build`                    | `check:content` (placeholder gate, exclusions, schemas) + build |
| `npm run preview`                  | Serve `dist/` locally                                           |
| `npm run check`                    | `astro check` (types + content schemas)                         |
| `npm run lint`                     | ESLint + Prettier check                                         |
| `npm run format`                   | Prettier write                                                  |
| `npm run check:contrast`           | WCAG ratios for every surface token pair in both themes         |
| `npm run check:content`            | Content checks only                                             |
| `npm run gen:security-txt`         | Write `public/.well-known/security.txt` (runs in every build)   |
| `npm run gen:assets`               | Regenerate favicon set + og.png (commit the output)             |
| `SITE_LAUNCHED=true npm run build` | Launch build: fails on any `[METRIC?`/`[DATE?`/`[LINK?`/`[TBC`  |

`SITE_LAUNCHED` defaults to false → every page is `noindex` and `robots.txt` disallows all.

## Folder structure

```
content/                 the only folder Ecaterina normally edits
  locales.yaml
  en/                    site, ui (flat key map from 04), hero, achievements, about, experience,
                         projects, skills, education, contact, terminal (.yaml)
  writeups/en/           MDX posts; _template.mdx is never built
docs/                    01–06 plan files, DEVIATIONS.md (gitignored, local only)
public/                  favicon.svg + generated icons, og.png, site.webmanifest, fonts/
scripts/                 Node build/check scripts (never shipped) + build-fonts.py
tests/e2e/               Playwright acceptance tests; *.fixtures.spec.ts run against the fixture build
tests/fixtures/          fixture content (ACHIEVEMENTS_FILE, WRITEUPS_DIR, CONTACT_FORM=true) built
                         into dist-fixtures/ by playwright
src/
  content.config.ts      collections (achievements, experience, projects, writeups)
  lib/                   schemas.ts, content.ts (loadYaml), i18n.ts (t), seo.ts, env.ts, nav.ts,
                         flags.ts, log.ts, writeups.ts, experience.ts, projects.ts, dates.ts
  layouts/               BaseLayout.astro, PostLayout.astro
  components/            Seo, SkipLink, SiteHeader, SiteFooter, Section, Icon, Sigil, …
  views/                 HomeView.astro (section order lives here), WriteupsIndexView.astro
  pages/                 index.astro, 404.astro, rss.xml.ts, robots.txt.ts, writeups/
  scripts/               header.ts, motion.ts, sigils.ts, contact-form.ts (client, tiny, progressive)
  styles/                tokens.css, fonts.css, base.css, print.css
  assets/                icons/ (Tabler, MIT), sigils.svg (sprite)
.github/workflows/       deploy.yml
```

## Rules

- **Spec first.** Follow 05-spec and 06-design exactly. Ask before deviating; log agreed deviations in
  `docs/DEVIATIONS.md`.
- **All copy lives in `content/`, never hard-coded.** Components hold markup only and read strings via
  `t('key')` (`src/lib/i18n.ts`) or the typed loaders in `src/lib/content.ts`. A missing key fails the
  build. Uppercase is applied with CSS, never typed in content.
- **Design tokens only.** Every colour, size, radius, shadow, duration and z-index comes from
  `src/styles/tokens.css` (06-design §1). No ad-hoc values in components; add a token if one is missing.
  Components read surface variables (`--bgc`, `--fg`, `--fg-muted`, `--focus`) set by `.s-*` classes.
- **Mobile-first, semantic HTML, WCAG 2.2 AA.** One `<h1>` per page, no skipped levels, landmarks,
  visible focus ring, targets ≥ 24 px (≥ 44 px for header icons, menu rows, chips on mobile), contrast
  checked by `npm run check:contrast`.
- **Respect `prefers-reduced-motion`** and `html[data-motion="off"]`. Animate only transform,
  stroke-dashoffset and colour; each transition/animation ≤ 400 ms (DV-43); resting state = final
  state; nothing moves > 5 s; no scroll-triggered reveals (sole exception: the decorative crest draw,
  DV-52; content is never hidden).
- **Sigils never repeat.** Each placement uses its own drawing from `src/assets/sigils.svg` (DV-51);
  `tests/e2e/sigils.spec.ts` enforces it. Add a new symbol rather than reuse one.
- **Plain view first.** All content is static HTML at first paint; JS only enhances.
- **No new dependencies without saying why** (and pin exact versions).
- **After each change: run `npm run check`, `npm run lint`, `npm run build` and `npm run test:e2e`;
  fix every error and warning before reporting done.**
- **Privacy, never shipped** (HTML, JS, PDF, metadata): no photo or avatar, no phone number, no city,
  no relocation/remote/salary wording, no emoji, no skill bars or percentages, no analytics, no hidden
  prompt-injection text. `scripts/check-content.ts` enforces part of this.
- **CSP-safe.** No inline `style=""` attributes, no `define:vars`, no third-party scripts, fonts or
  images. Client scripts never use `innerHTML`.
- **Objects state only true things.** No invented serials, dates, QR codes; stamps only where data
  makes them true (06-design §4).
- Commit per milestone with Conventional Commits (`feat: hero`, `chore: …`).
