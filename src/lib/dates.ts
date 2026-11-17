// Date formatting (05-spec §4.1): data holds "YYYY-MM"; display text is built with Intl here.
import { t } from './i18n.ts';

const toDate = (ym: string) => {
  const [y, m] = ym.split('-').map(Number) as [number, number];
  return new Date(Date.UTC(y, m - 1, 1));
};

/** "2026-07" → "July 2026" */
export const monthYear = (ym: string, locale = 'en') =>
  new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    toDate(ym),
  );

/** "2026-07" → "Jul 2026" */
export const monthYearShort = (ym: string, locale = 'en') =>
  new Intl.DateTimeFormat(locale, { month: 'short', year: 'numeric', timeZone: 'UTC' }).format(
    toDate(ym),
  );

/** Visually hidden range for screen readers: "April 2026 to present" (05-spec §2.4). */
export const ariaRange = (start: string, end: string | null, locale = 'en') =>
  t(
    'ui.date.range.aria',
    {
      start: monthYear(start, locale),
      end: end ? monthYear(end, locale) : t('ui.date.present.aria', undefined, locale),
    },
    locale,
  );

/** Date → "17 Nov 2026" (write-up meta lines). */
export const dayMonthYear = (d: Date, locale = 'en') =>
  new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(d);

/** Date → "2026-11-17" for <time datetime>. */
export const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/** Date → "YYYY-MM". */
export const isoMonth = (d: Date) => d.toISOString().slice(0, 7);
