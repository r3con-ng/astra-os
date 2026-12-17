export function uid(prefix = 'id'): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function formatBytes(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10240 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function formatClock(
  date: Date,
  locale: 'en' | 'hi',
  options: { seconds?: boolean; hour24?: boolean } = {},
): string {
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.DateTimeFormat(intlLocale, {
    hour: '2-digit',
    minute: '2-digit',
    ...(options.seconds ? { second: '2-digit' } : {}),
    hour12: !options.hour24,
  }).format(date);
}

export function formatLongDate(date: Date, locale: 'en' | 'hi'): string {
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.DateTimeFormat(intlLocale, {
    weekday: 'short',
    day: 'numeric',
    month: 'long',
  }).format(date);
}

export function formatFullDate(date: Date, locale: 'en' | 'hi'): string {
  const intlLocale = locale === 'hi' ? 'hi-IN' : 'en-IN';
  return new Intl.DateTimeFormat(intlLocale, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(date);
}

export function relativeTime(time: number, now = Date.now()): string {
  const diff = Math.max(0, now - time);
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

export function isoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function friendlyDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number);
  if (!y || !m || !d) return iso;
  const date = new Date(y, m - 1, d);
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }).format(date);
}

export function dueLabel(iso: string): { label: string; tone: 'overdue' | 'today' | 'soon' | 'later' } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const [y, m, d] = iso.split('-').map(Number);
  const due = new Date(y, (m ?? 1) - 1, d ?? 1);
  const days = Math.round((due.getTime() - today.getTime()) / 86400000);
  if (days < 0) return { label: days === -1 ? 'Yesterday' : `${Math.abs(days)} days overdue`, tone: 'overdue' };
  if (days === 0) return { label: 'Today', tone: 'today' };
  if (days === 1) return { label: 'Tomorrow', tone: 'soon' };
  if (days <= 4) return { label: `In ${days} days`, tone: 'soon' };
  return { label: friendlyDate(iso), tone: 'later' };
}
