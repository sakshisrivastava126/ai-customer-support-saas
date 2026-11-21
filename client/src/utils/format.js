const SECOND_MS = 1000;
const RELATIVE_UNITS = [
  { unit: 'year', seconds: 365 * 24 * 60 * 60 },
  { unit: 'month', seconds: 30 * 24 * 60 * 60 },
  { unit: 'week', seconds: 7 * 24 * 60 * 60 },
  { unit: 'day', seconds: 24 * 60 * 60 },
  { unit: 'hour', seconds: 60 * 60 },
  { unit: 'minute', seconds: 60 },
];
const JUST_NOW_SECONDS = 45;

const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' });
const dateTimeFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const timeFormatter = new Intl.DateTimeFormat(undefined, { timeStyle: 'short' });
const relativeFormatter = new Intl.RelativeTimeFormat(undefined, { numeric: 'auto' });

export function formatDate(value) {
  return value ? dateFormatter.format(new Date(value)) : '';
}

export function formatDateTime(value) {
  return value ? dateTimeFormatter.format(new Date(value)) : '';
}

export function formatTime(value) {
  return value ? timeFormatter.format(new Date(value)) : '';
}

export function formatRelative(value) {
  if (!value) return '';
  const elapsedSeconds = Math.round((Date.now() - new Date(value).getTime()) / SECOND_MS);
  if (Math.abs(elapsedSeconds) < JUST_NOW_SECONDS) return 'just now';
  const match = RELATIVE_UNITS.find(({ seconds }) => Math.abs(elapsedSeconds) >= seconds) ?? RELATIVE_UNITS.at(-1);
  return relativeFormatter.format(-Math.round(elapsedSeconds / match.seconds), match.unit);
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}
