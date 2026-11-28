import { spawn } from 'node:child_process'
import { chmodSync, createWriteStream, existsSync, readdirSync, rmSync, statSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { Readable } from 'node:stream'
import { pipeline } from 'node:stream/promises'
import ffmpegStatic from 'ffmpeg-static'
import { binDir, ensureDirs, tmpDir, userDataDir } from './paths'
import type { YtdlpStatus } from '../shared/types'

type StatusListener = (status: YtdlpStatus) => void

let status: YtdlpStatus = { state: 'checking' }
let ytdlpPath = ''
let ffmpegPath = ''
let jsRuntimes = false
let capabilitiesProbed = false
let preparing: Promise<void> | null = null

const listeners = new Set<StatusListener>()

export function onYtdlpStatus(listener: StatusListener): () => void {
  listeners.add(listener)
  listener(status)
  return () => listeners.delete(listener)
}

export function getYtdlpStatus(): YtdlpStatus {
  return status
}

function setStatus(next: YtdlpStatus): void {
  status = next
  for (const listener of listeners) {
    try {
      listener(next)
    } catch {
      /* ignore */
    }
  }
}

function binaryName(): string {
  if (process.platform === 'win32') return 'yt-dlp.exe'
  if (process.platform === 'darwin') return 'yt-dlp_macos'
  return 'yt-dlp_linux'
}

export function getYtdlpPath(): string {
  return ytdlpPath || join(binDir(), binaryName())
}

export function getFfmpegPath(): string {
  return ffmpegPath
}

export function getFfmpegDir(): string {
  return ffmpegPath ? dirname(ffmpegPath) : ''
}

export function isFfmpegReady(): boolean {
  return Boolean(ffmpegPath) && existsSync(ffmpegPath)
}

function resolveFfmpeg(): string {
  const raw = (ffmpegStatic as unknown as string) || ''
  if (!raw) return ''
  // Inside a packaged build the module path points into app.asar, which external
  // processes such as yt-dlp cannot read. Prefer the unpacked copy.
  const unpacked = raw.replace(/app\.asar([\\/])/, 'app.asar.unpacked$1')
  const candidates = unpacked !== raw ? [unpacked, raw] : [raw]
  for (const candidate of candidates) {
    if (candidate && existsSync(candidate)) return candidate
  }
  return ''
}

const MAX_BINARY_BYTES = 200 * 1024 * 1024

async function downloadFile(
  url: string,
  destination: string,
  onProgress?: (percent: number) => void
): Promise<void> {
  const response = await fetch(url, {
    headers: { 'user-agent': 'xen-music/0.1' },
    redirect: 'follow',
    signal: AbortSignal.timeout(180000)
  })
  if (!response.ok || !response.body) {
    throw new Error(`Indirme basarisiz (HTTP ${response.status})`)
  }
  const total = Number(response.headers.get('content-length') || 0)
  if (total > MAX_BINARY_BYTES) throw new Error('Dosya beklenenden buyuk')
  let received = 0
  const body = Readable.fromWeb(response.body as Parameters<typeof Readable.fromWeb>[0])
  body.on('data', (chunk: Buffer) => {
    received += chunk.length
    if (received > MAX_BINARY_BYTES) {
      body.destroy(new Error('Dosya beklenenden buyuk'))
      return
    }
    if (onProgress && total > 0) onProgress(Math.min(99, Math.round((received / total) * 100)))
  })
  await pipeline(body, createWriteStream(destination))
}

async function installYtdlp(): Promise<void> {
  const asset = binaryName()
  const url = `https://github.com/yt-dlp/yt-dlp/releases/latest/download/${asset}`
  const target = join(binDir(), asset)
  const partial = `${target}.part`
  setStatus({ state: 'downloading', progress: 0 })

  try {
    if (existsSync(partial)) rmSync(partial, { force: true })
    await downloadFile(url, partial, (progress) => setStatus({ state: 'downloading', progress }))
    if (existsSync(target)) rmSync(target, { force: true })
    const { renameSync } = await import('node:fs')
    renameSync(partial, target)
    if (process.platform !== 'win32') chmodSync(target, 0o755)
  } catch (error) {
    if (existsSync(partial)) rmSync(partial, { force: true })
    setStatus({
      state: 'error',
      error:
        'yt-dlp indirilemedi. Internet baglantini kontrol edip tekrar dene. (' +
        (error instanceof Error ? error.message : String(error)) +
        ')'
    })
    throw error
  }
}

async function readVersion(binary: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(binary, ['--version'], { windowsHide: true })
    let out = ''
    child.stdout.on('data', (data) => (out += data.toString()))
    child.on('error', reject)
    child.on('close', () => {
      const version = out.trim().split(/\r?\n/)[0]
      if (version) resolve(version)
      else reject(new Error('Surum okunamadi'))
    })
  })
}

async function probeCapabilities(): Promise<void> {
  if (capabilitiesProbed) return
  capabilitiesProbed = true
  try {
    const help = await new Promise<string>((resolve) => {
      const child = spawn(ytdlpPath, ['--help'], { windowsHide: true })
      let out = ''
      child.stdout.on('data', (data) => (out += data.toString()))
      child.stderr.on('data', (data) => (out += data.toString()))
      child.on('error', () => resolve(''))
      child.on('close', () => resolve(out))
    })
    jsRuntimes = help.includes('--js-runtimes')
  } catch {
    jsRuntimes = false
  }
}

/** Prepares yt-dlp + ffmpeg. Safe to call multiple times. */
export async function prepareTools(): Promise<void> {
  if (preparing) return preparing
  preparing = (async () => {
    ensureDirs(userDataDir())
    ffmpegPath = resolveFfmpeg()

    const binary = getYtdlpPath()
    if (!existsSync(binary) || statSync(binary).size < 1024) {
      await installYtdlp()
    }

    try {
      const version = await readVersion(binary)
      ytdlpPath = binary
      setStatus({ state: 'ready', version })
      await probeCapabilities()
    } catch (error) {
      // Corrupted binary: remove and try one reinstall.
      try {
        rmSync(binary, { force: true })
        await installYtdlp()
        const version = await readVersion(binary)
        ytdlpPath = binary
        setStatus({ state: 'ready', version })
        await probeCapabilities()
      } catch (retryError) {
        setStatus({
          state: 'error',
          error:
            'yt-dlp calistirilamadi. ' +
            (retryError instanceof Error ? retryError.message : String(retryError))
        })
        throw error
      }
    }
  })()

  try {
    await preparing
  } finally {
    preparing = null
  }
}

export async function reinstallYtdlp(): Promise<YtdlpStatus> {
  const binary = getYtdlpPath()
  if (existsSync(binary)) {
    try {
      rmSync(binary, { force: true })
    } catch {
      /* ignore */
    }
  }
  ytdlpPath = ''
  preparing = null
  capabilitiesProbed = false
  await prepareTools()
  return getYtdlpStatus()
}

export interface RunOptions {
  onLine?: (line: string) => void
  timeoutMs?: number
}

export interface RunResult {
  code: number
  stdout: string
  stderr: string
}

export class YtdlpError extends Error {
  stderr: string
  code: number
  constructor(message: string, stderr: string, code: number) {
    super(message)
    this.name = 'YtdlpError'
    this.stderr = stderr
    this.code = code
  }
}

export async function runYtdlp(args: string[], options: RunOptions = {}): Promise<RunResult> {
  if (!ytdlpPath) await prepareTools()

  const finalArgs = [...args]
  if (jsRuntimes && !args.includes('--js-runtimes')) {
    finalArgs.unshift('--js-runtimes', 'node')
  }
  if (isFfmpegReady() && !args.includes('--ffmpeg-location')) {
    finalArgs.unshift('--ffmpeg-location', getFfmpegDir())
  }
  finalArgs.unshift('--no-colors')

  return new Promise<RunResult>((resolve, reject) => {
    const child = spawn(getYtdlpPath(), finalArgs, {
      windowsHide: true,
      env: { ...process.env, PYTHONIOENCODING: 'utf-8' }
    })

    let stdout = ''
    let stderr = ''
    let buffer = ''
    let finished = false
    let timer: NodeJS.Timeout | null = null

    const flush = (chunk: string, stream: 'out' | 'err'): void => {
      buffer += chunk
      if (stream === 'err') stderr += chunk
      const lines = buffer.split(/\r?\n/)
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const trimmed = line.trimEnd()
        if (!trimmed) continue
        options.onLine?.(trimmed)
      }
    }

    child.stdout.on('data', (data: Buffer) => {
      const text = data.toString()
      stdout += text
      flush(text, 'out')
    })
    child.stderr.on('data', (data: Buffer) => {
      flush(data.toString(), 'err')
    })

    child.on('error', (error) => {
      if (finished) return
      finished = true
      if (timer) clearTimeout(timer)
      reject(new YtdlpError(error.message, stderr, -1))
    })

    child.on('close', (code) => {
      if (finished) return
      finished = true
      if (timer) clearTimeout(timer)
      if (buffer.trim()) options.onLine?.(buffer.trim())
      if (code === 0) {
        resolve({ code: 0, stdout, stderr })
      } else {
        const message = stderr.trim().split(/\r?\n/).filter(Boolean).pop() || 'yt-dlp hatasi'
        reject(new YtdlpError(message, stderr, code ?? -1))
      }
    })

    if (options.timeoutMs && options.timeoutMs > 0) {
      timer = setTimeout(() => {
        if (finished) return
        finished = true
        try {
          child.kill()
        } catch {
          /* ignore */
        }
        reject(new YtdlpError('Zaman asimi', stderr, -2))
      }, options.timeoutMs)
    }
  })
}

/** Runs yt-dlp and parses its JSON output. */
export async function runYtdlpJson<T>(args: string[], options: RunOptions = {}): Promise<T> {
  const result = await runYtdlp(args, options)
  const start = result.stdout.indexOf('{')
  const end = result.stdout.lastIndexOf('}')
  if (start === -1 || end === -1) throw new YtdlpError('JSON ciktisi alinamadi', result.stderr, -1)
  return JSON.parse(result.stdout.slice(start, end + 1)) as T
}

export function listTmpFiles(prefix: string): string[] {
  try {
    return readdirSync(tmpDir()).filter((file) => file.startsWith(prefix))
  } catch {
    return []
  }
}
