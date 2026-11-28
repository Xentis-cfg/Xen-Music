import { protocol } from 'electron'
import { createReadStream, existsSync, statSync } from 'node:fs'
import { extname } from 'node:path'
import { Readable } from 'node:stream'
import { getLibrary, isManagedPath } from './library'

const MIME: Record<string, string> = {
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.opus': 'audio/ogg',
  '.webm': 'audio/webm',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
}

export function registerMediaScheme(): void {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: 'xen-media',
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true
      }
    }
  ])
}

const KINDS = new Set(['track', 'cover', 'playlist'])

function resolvePath(kind: string, id: string): string | null {
  if (!KINDS.has(kind) || !id) return null
  try {
    const library = getLibrary()
    if (kind === 'track') return library.tracks[id]?.filePath ?? null
    if (kind === 'cover') return library.tracks[id]?.coverPath ?? null
    if (kind === 'playlist') {
      return library.playlists.find((playlist) => playlist.id === id)?.coverPath ?? null
    }
  } catch {
    return null
  }
  return null
}

function toWebStream(file: string, start?: number, end?: number): ReadableStream<Uint8Array> {
  const stream = createReadStream(file, start !== undefined && end !== undefined ? { start, end } : undefined)
  return Readable.toWeb(stream) as unknown as ReadableStream<Uint8Array>
}

export function handleMediaProtocol(): void {
  protocol.handle('xen-media', (request) => {
    try {
      const url = new URL(request.url)
      const segments = url.pathname.split('/').filter(Boolean)
      const kind = segments[0] ?? ''
      const id = decodeURIComponent(segments.slice(1).join('/'))
      const file = resolvePath(kind, id)

      if (!file || !isManagedPath(file) || !existsSync(file)) {
        return new Response('Bulunamadi', { status: 404 })
      }

      const size = statSync(file).size
      const mime = MIME[extname(file).toLowerCase()] ?? 'application/octet-stream'
      const rangeHeader = request.headers.get('range')

      if (rangeHeader) {
        const match = rangeHeader.match(/bytes=(\d*)-(\d*)/)
        if (match) {
          let start = match[1] ? Number(match[1]) : 0
          let end = match[2] ? Number(match[2]) : size - 1
          if (Number.isNaN(start) || Number.isNaN(end)) {
            start = 0
            end = size - 1
          }
          end = Math.min(end, size - 1)
          if (start > end || start >= size) {
            return new Response(null, {
              status: 416,
              headers: { 'content-range': `bytes */${size}` }
            })
          }
          return new Response(toWebStream(file, start, end), {
            status: 206,
            headers: {
              'content-type': mime,
              'content-length': String(end - start + 1),
              'content-range': `bytes ${start}-${end}/${size}`,
              'accept-ranges': 'bytes',
              'cache-control': 'no-store'
            }
          })
        }
      }

      return new Response(toWebStream(file), {
        status: 200,
        headers: {
          'content-type': mime,
          'content-length': String(size),
          'accept-ranges': 'bytes',
          'cache-control': 'no-store'
        }
      })
    } catch (error) {
      console.error('[media] hata', error)
      return new Response('Sunucu hatasi', { status: 500 })
    }
  })
}
