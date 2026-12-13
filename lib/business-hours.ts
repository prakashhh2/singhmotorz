export type BusinessHour = { day: string; open: string; close: string; closed?: boolean };

const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

function minutes(value: string) {
  const [hours, mins] = value.split(':').map(Number);
  return Number.isFinite(hours) && Number.isFinite(mins) ? hours * 60 + mins : -1;
}

export function formatTime(value: string) {
  const total = minutes(value);
  if (total < 0) return value;
  const date = new Date(Date.UTC(2020, 0, 1, Math.floor(total / 60), total % 60));
  return new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' }).format(date);
}

export function formatHourRange(hour: BusinessHour) {
  return hour.closed || !hour.open || !hour.close ? 'Closed' : `${formatTime(hour.open)} – ${formatTime(hour.close)}`;
}

export function businessStatus(hours: BusinessHour[], timezone: string, now = new Date()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: timezone, weekday: 'long', hour: '2-digit', minute: '2-digit', hour12: false }).formatToParts(now);
  const day = parts.find((part) => part.type === 'weekday')?.value || '';
  const hour = Number(parts.find((part) => part.type === 'hour')?.value || 0);
  const minute = Number(parts.find((part) => part.type === 'minute')?.value || 0);
  const today = hours.find((item) => item.day === day) || hours.find((item) => item.day === 'Monday-Friday' && !['Saturday', 'Sunday'].includes(day));
  const open = Boolean(today && !today.closed && minutes(today.open) >= 0 && minutes(today.close) > minutes(today.open) && hour * 60 + minute >= minutes(today.open) && hour * 60 + minute < minutes(today.close));
  return { isOpen: open, label: open ? 'Open now' : 'Closed now', today };
}
