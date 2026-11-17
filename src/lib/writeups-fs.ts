// Where write-ups live, and whether any post file exists (shared by content.config.ts and
// src/lib/writeups.ts). WRITEUPS_DIR lets the e2e fixture build use tests/fixtures/writeups/.
import fs from 'node:fs';
import path from 'node:path';

export const WRITEUPS_DIR = process.env.WRITEUPS_DIR ?? 'content/writeups';
const POST_FILE = /^[^_].*\.mdx?$/; // "_template.mdx" is never built

const walk = (dir: string): boolean =>
  fs.existsSync(dir) &&
  fs
    .readdirSync(dir, { withFileTypes: true })
    .some((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : POST_FILE.test(e.name)));

export const hasPostFiles = () => walk(path.resolve(process.cwd(), WRITEUPS_DIR));
