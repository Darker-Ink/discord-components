import type { SystemMessageI18n } from './systemMessageI18n';

/** A call's length the way the client words it (moment's `duration.humanize()` with its default thresholds). */
export const humanizeDuration = (milliseconds: number, words: SystemMessageI18n['DURATION']) => {
  const ms = Math.abs(milliseconds);
  const seconds = Math.round(ms / 1000);
  const minutes = Math.round(ms / 60_000);
  const hours = Math.round(ms / 3_600_000);
  const days = Math.round(ms / 86_400_000);
  // moment converts days to months with its 400-year cycle: 146097 days are 4800 months.
  const months = Math.round(((ms / 86_400_000) * 4800) / 146_097);
  const years = Math.round(((ms / 86_400_000) * 400) / 146_097);
  if (seconds < 45) return words.seconds;
  if (minutes <= 1) return words.minute;
  if (minutes < 45) return words.minutes(minutes);
  if (hours <= 1) return words.hour;
  if (hours < 22) return words.hours(hours);
  if (days <= 1) return words.day;
  if (days < 26) return words.days(days);
  if (months <= 1) return words.month;
  if (months < 11) return words.months(months);
  if (years <= 1) return words.year;
  return words.years(years);
};
