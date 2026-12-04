/**
 * Local calendar date as YYYY-MM-DD.
 *
 * Use this instead of `toISOString().split('T')[0]`, which gives the UTC date:
 * in India (UTC+5:30) anything logged between midnight and 5:30 AM would
 * otherwise count as the previous day and break streaks and daily check-ins.
 */
export const localDateKey = (date: Date | string = new Date()): string => {
  const d = typeof date === 'string' ? new Date(date) : date;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

/** Local date key for `days` days before today (0 = today). */
export const localDateKeyDaysAgo = (days: number): string => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  return localDateKey(d);
};
