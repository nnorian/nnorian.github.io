// t(key, vars) for UI strings (05-spec §4.1). A missing key or variable fails the build.
import { getUi, type Locale } from './content.ts';

export type Vars = Record<string, string | number>;

export function interpolate(template: string, vars: Vars = {}, key = '(inline)'): string {
  return template.replace(/\{(\w+)\}/g, (_, name: string) => {
    if (!(name in vars)) throw new Error(`Missing variable {${name}} for ui key "${key}"`);
    return String(vars[name]);
  });
}

export function t(key: string, vars?: Vars, locale: Locale = 'en'): string {
  const ui = getUi(locale);
  const value = ui[key];
  if (value === undefined) {
    throw new Error(`Missing ui key "${key}" in content/${locale}/ui.yaml`);
  }
  return interpolate(value, vars, key);
}

/** Bound translator for one locale, for use in components. */
export const useT =
  (locale: Locale = 'en') =>
  (key: string, vars?: Vars) =>
    t(key, vars, locale);
