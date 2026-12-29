// Private values that must never ship or be committed to this public repo, not even as a check
// pattern. They come from CLEAN_BLOCKLIST (CI secret, comma-separated) or the gitignored
// `.blocklist` file (one value per line).
//  - Values with letters match as text, ignoring case and diacritics.
//  - Other values match on digits only, ignoring spaces, dots, dashes and brackets.
import fs from 'node:fs';
import path from 'node:path';

const file = path.resolve(import.meta.dirname, '..', '.blocklist');
const values = [
  ...(process.env.CLEAN_BLOCKLIST ?? '').split(','),
  ...(fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n') : []),
]
  .map((v) => v.trim())
  .filter(Boolean);

const fold = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const isText = (v: string) => /\p{L}/u.test(v);

const texts = values
  .filter(isText)
  .map(fold)
  .filter((v) => v.length >= 3);
const numbers = values
  .filter((v) => !isText(v))
  .map((v) => v.replace(/\D/g, ''))
  .filter((v) => v.length >= 6);

export const hasTextRules = texts.length > 0;
export const hasNumberRules = numbers.length > 0;

export const hasBlockedText = (s: string) => texts.some((t) => fold(s).includes(t));
export const hasBlockedNumber = (s: string) => {
  const digits = s.replace(/\D/g, '');
  return numbers.some((n) => digits.includes(n) || digits.includes(n.slice(-8)));
};
