import type { XenApi } from './index'

declare global {
  interface Window {
    xen: XenApi
  }
}

export {}
