// CV link state (05-spec §2.0, §5.2). The PDF is generated into public/cv/ before the build;
// when it is missing, CV links point to #contact and show `cv.missing`.
import fs from 'node:fs';
import path from 'node:path';
import { getSite, type Locale } from './content.ts';

export interface CvState {
  available: boolean;
  href: string;
  sizeKb: number | null;
}

export function getCv(locale: Locale = 'en'): CvState {
  const { cv } = getSite(locale);
  const abs = path.resolve(process.cwd(), 'public', 'cv', cv.fileName);
  if (!fs.existsSync(abs)) return { available: false, href: '#contact', sizeKb: null };
  const sizeKb = Math.round(fs.statSync(abs).size / 1024);
  return { available: true, href: `/cv/${cv.fileName}`, sizeKb };
}
