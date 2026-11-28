import { app } from 'electron'
import { mkdirSync } from 'node:fs'
import { isAbsolute, join, relative, resolve } from 'node:path'

let cachedMusicDir: string | null = null

export function userDataDir(): string {
  return app.getPath('userData')
}

export function binDir(): string {
  return join(userDataDir(), 'bin')
}

export function coversDir(): string {
  return join(userDataDir(), 'covers')
}

export function tmpDir(): string {
  return join(userDataDir(), 'tmp')
}

export function libraryFile(): string {
  return join(userDataDir(), 'library.json')
}

export function defaultMusicDir(): string {
  if (cachedMusicDir) return cachedMusicDir
  try {
    cachedMusicDir = join(app.getPath('music'), 'Xen Music')
  } catch {
    cachedMusicDir = join(userDataDir(), 'music')
  }
  return cachedMusicDir
}

export function isInsideDir(target: string, dir: string): boolean {
  if (!target || !dir) return false
  try {
    const rel = relative(resolve(dir), resolve(target))
    return rel !== '' && !rel.startsWith('..') && !isAbsolute(rel)
  } catch {
    return false
  }
}

export function ensureDirs(musicDir: string): void {
  for (const dir of [binDir(), coversDir(), tmpDir(), musicDir]) {
    try {
      mkdirSync(dir, { recursive: true })
    } catch {
      /* ignore */
    }
  }
}
