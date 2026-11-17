// Experience entries in file order (newest first, 05-spec §2.4). getCollection() does not keep
// file order, so entries are sorted by their position in the file (DEVIATIONS DV-20).
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';
import { getCollection } from 'astro:content';

export async function getExperience() {
  const raw = parse(
    fs.readFileSync(path.resolve(process.cwd(), 'content/en/experience.yaml'), 'utf8'),
  ) as { id: string }[];
  const order = new Map(raw.map((e, i) => [e.id, i]));
  const all = await getCollection('experience');
  return all.map((e) => e.data).sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0));
}
