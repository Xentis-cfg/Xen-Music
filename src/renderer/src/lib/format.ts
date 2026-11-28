import { getLang, translate } from './i18n'

export function formatDuration(ms?: number): string {
  if (!ms || ms < 0) return '0:00'
  const totalSeconds = Math.floor(ms / 1000)
  const minutes = Math.floor(totalSeconds / 60)
  const seconds = totalSeconds % 60
  return `${minutes}:${String(seconds).padStart(2, '0')}`
}

export function formatClock(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00'
  return formatDuration(seconds * 1000)
}

export function formatBytes(bytes?: number): string {
  if (!bytes || bytes <= 0) return '0 MB'
  const units = ['B', 'KB', 'MB', 'GB', 'TB']
  let value = bytes
  let unit = 0
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024
    unit += 1
  }
  return `${value >= 10 || unit === 0 ? Math.round(value) : value.toFixed(1)} ${units[unit]}`
}

export function formatTotalDuration(ms: number): string {
  const lang = getLang()
  if (!ms) return translate(lang, 'time.zero')
  if (ms < 60_000) {
    return translate(lang, 'time.seconds', { count: Math.max(1, Math.round(ms / 1000)) })
  }
  const totalMinutes = Math.round(ms / 60000)
  if (totalMinutes < 60) return translate(lang, 'time.minutes', { count: totalMinutes })
  const hours = Math.floor(totalMinutes / 60)
  const minutes = totalMinutes % 60
  return minutes > 0
    ? translate(lang, 'time.hoursMinutes', { hours, minutes })
    : translate(lang, 'time.hours', { hours })
}

export function formatDate(timestamp: number): string {
  try {
    return new Intl.DateTimeFormat(getLang() === 'en' ? 'en-GB' : 'tr-TR', {
      day: 'numeric',
      month: 'short',
      year: 'numeric'
    }).format(new Date(timestamp))
  } catch {
    return ''
  }
}
