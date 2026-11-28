import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const TR_MAP: Record<string, string> = {
  ı: 'i',
  İ: 'I',
  ş: 's',
  Ş: 'S',
  ğ: 'g',
  Ğ: 'G',
  ü: 'u',
  Ü: 'U',
  ö: 'o',
  Ö: 'O',
  ç: 'c',
  Ç: 'C'
}

const WINDOWS_RESERVED = /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/i

export function sanitizeFile(input: string, fallback = 'xen'): string {
  let name = (input || '')
    .replace(/[ıİşŞğĞüÜöÖçÇ]/g, (char) => TR_MAP[char] ?? char)
    .replace(/[<>:"/\\|?*\u0000-\u001f]/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^[.\s]+|[.\s]+$/g, '')
    .trim()

  name = name.replace(/\.+$/, '')
  if (!name) name = fallback
  if (WINDOWS_RESERVED.test(name)) name = `_${name}`
  return name.slice(0, 110).replace(/[.\s]+$/, '') || fallback
}

export function truncate(text: string, max = 90): string {
  return text.length > max ? `${text.slice(0, max - 1)}…` : text
}

export function friendlyDownloadError(message: string): string {
  const raw = message || ''
  const lower = raw.toLowerCase()

  if (lower.includes('sign in to confirm') || lower.includes('not a bot')) {
    return 'YouTube bu istegi bot olarak isaretledi. Birkac dakika bekleyip tekrar dene.'
  }
  if (lower.includes('private video') || lower.includes('video unavailable')) {
    return 'Video kullanilamiyor (ozel veya kaldirilmis).'
  }
  if (lower.includes('video unavailable') || lower.includes('not available')) {
    return 'Video bu bolgede kullanilamiyor.'
  }
  if (lower.includes('age-restricted') || lower.includes('age restricted')) {
    return 'Yas kisitli video, indirilemiyor.'
  }
  if (lower.includes('http error 403') || lower.includes('forbidden')) {
    return 'YouTube indirmeyi reddetti (403). Biraz sonra tekrar dene.'
  }
  if (lower.includes('unable to download') || lower.includes('timed out') || lower.includes('timeout')) {
    return 'Baglanti zaman asimina ugradi. Tekrar dene.'
  }
  if (lower.includes('copyright')) {
    return 'Telif nedeniyle indirilemiyor.'
  }
  return truncate(raw.replace(/^ERROR:\s*/i, ''), 180)
}

const MAX_IMAGE_BYTES = 8 * 1024 * 1024

export async function fetchImageToFile(url: string, filePath: string): Promise<boolean> {
  try {
    if (!/^https?:\/\//i.test(url)) return false
    const response = await fetch(url, {
      headers: { 'user-agent': 'xen-music/0.1' },
      redirect: 'follow',
      signal: AbortSignal.timeout(15000)
    })
    if (!response.ok) return false
    if (!/^image\//i.test(response.headers.get('content-type') ?? '')) return false
    const declared = Number(response.headers.get('content-length') ?? '0')
    if (declared > MAX_IMAGE_BYTES) return false
    const buffer = Buffer.from(await response.arrayBuffer())
    if (buffer.length < 512 || buffer.length > MAX_IMAGE_BYTES) return false
    mkdirSync(dirname(filePath), { recursive: true })
    writeFileSync(filePath, buffer)
    return existsSync(filePath)
  } catch {
    return false
  }
}
