// Projects shown on the site: confirmed entries only, in file order (05-spec §2.6, O14).
// getCollection() does not keep file order, so entries are sorted by their position in the file.
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { getCollection } from 'astro:content';

export async function getProjects() {
  const raw = parse(
    fs.readFileSync(path.resolve(process.cwd(), 'content/en/projects.yaml'), 'utf8'),
  ) as { id: string }[];
  const order = new Map(raw.map((e, i) => [e.id, i]));
  const all = await getCollection('projects');
  return all
    .map((e) => e.data)
    .filter((p) => p.confirmed)
    .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
