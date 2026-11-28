import type { JSX, SVGProps } from 'react'

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'size'> {
  size?: number
}

function base({ size = 20, ...props }: IconProps): SVGProps<SVGSVGElement> {
  return {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    ...props
  }
}

export function PlayIcon({ size = 20, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <path d="M8 5.2c0-.9 1-1.4 1.7-.9l9.1 6.1c.7.4.7 1.4 0 1.8l-9.1 6.1c-.7.5-1.7 0-1.7-.9V5.2z" />
    </svg>
  )
}

export function PauseIcon({ size = 20, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <rect x="6" y="4.5" width="4" height="15" rx="1.4" />
      <rect x="14" y="4.5" width="4" height="15" rx="1.4" />
    </svg>
  )
}

export function NextIcon({ size = 20, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <path d="M6 5.6c0-.8.9-1.3 1.6-.9l8.2 5.5c.6.4.6 1.3 0 1.7L7.6 17c-.7.4-1.6-.1-1.6-.9V5.6z" />
      <rect x="17.2" y="4.8" width="2.2" height="14" rx="1.1" />
    </svg>
  )
}

export function PrevIcon({ size = 20, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <path d="M18 5.6c0-.8-.9-1.3-1.6-.9L8.2 10.2c-.6.4-.6 1.3 0 1.7l8.2 5.5c.7.4 1.6-.1 1.6-.9V5.6z" />
      <rect x="4.6" y="4.8" width="2.2" height="14" rx="1.1" />
    </svg>
  )
}

export function ShuffleIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M16 3h5v5" />
      <path d="M21 3 3 21" />
      <path d="M21 16v5h-5" />
      <path d="m14.5 14.5 6.5 6.5" />
      <path d="M3 3l6.5 6.5" />
    </svg>
  )
}

export function RepeatIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
    </svg>
  )
}

export function RepeatOneIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="m17 2 4 4-4 4" />
      <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
      <path d="m7 22-4-4 4-4" />
      <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      <path d="M11 10h1.5v5" strokeWidth="1.6" />
    </svg>
  )
}

export function VolumeIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  )
}

export function VolumeMuteIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M11 5 6 9H2v6h4l5 4V5z" />
      <path d="m16 9 5 6" />
      <path d="m21 9-5 6" />
    </svg>
  )
}

export function PlusIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  )
}

export function LinkIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
      <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
    </svg>
  )
}

export function DownloadIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <path d="m7 10 5 5 5-5" />
      <path d="M12 15V3" />
    </svg>
  )
}

export function TrashIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M3 6h18" />
      <path d="M8 6V4h8v2" />
      <path d="m19 6-1 14H6L5 6" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  )
}

export function SearchIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <circle cx="11" cy="11" r="7" />
      <path d="m20 20-3.2-3.2" />
    </svg>
  )
}

export function HomeIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" />
      <path d="M9 22V12h6v10" />
    </svg>
  )
}

export function SettingsIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3" />
      <path d="M1 14h6M9 8h6M17 16h6" />
    </svg>
  )
}

export function MusicIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M9 18V5l12-2v13" />
      <circle cx="6" cy="18" r="3" />
      <circle cx="18" cy="16" r="3" />
    </svg>
  )
}

export function CheckIcon({ size = 16, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="m5 12 5 5L20 7" />
    </svg>
  )
}

export function CloseIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M18 6 6 18M6 6l12 12" />
    </svg>
  )
}

export function MoreIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <circle cx="5" cy="12" r="1.7" />
      <circle cx="12" cy="12" r="1.7" />
      <circle cx="19" cy="12" r="1.7" />
    </svg>
  )
}

export function FolderIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z" />
    </svg>
  )
}

export function RefreshIcon({ size = 16, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="M23 4v6h-6" />
      <path d="M1 20v-6h6" />
      <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10" />
      <path d="M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
    </svg>
  )
}

export function AlertIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 8v4.5" />
      <circle cx="12" cy="16.5" r="0.6" fill="currentColor" />
    </svg>
  )
}

export function ChevronLeftIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })}>
      <path d="m15 18-6-6 6-6" />
    </svg>
  )
}

export function SpinnerIcon({ size = 18, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} className={`spin ${props.className ?? ''}`}>
      <path d="M21 12a9 9 0 1 1-6.2-8.56" />
    </svg>
  )
}

export function SpotifyIcon({ size = 16, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <path d="M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm4.6 14.4a.8.8 0 0 1-1.1.3c-3-1.8-6.7-2.2-11.1-1.2a.8.8 0 1 1-.35-1.56c4.8-1.1 9-.6 12.2 1.4.4.24.52.75.28 1.15zm1.2-2.8a1 1 0 0 1-1.36.33c-3.4-2.1-8.6-2.7-12.6-1.5a1 1 0 1 1-.58-1.92c4.6-1.4 10.4-.75 14.3 1.64.46.28.6.88.32 1.34zm.1-2.9C14.2 8.3 7.6 8.1 4.2 9.1a1.2 1.2 0 1 1-.7-2.3c4-1.2 11.2-.96 15.6 1.67a1.2 1.2 0 0 1-1.2 2.1z" />
    </svg>
  )
}

export function YoutubeIcon({ size = 16, ...props }: IconProps): JSX.Element {
  return (
    <svg {...base({ size, ...props })} fill="currentColor" stroke="none">
      <path d="M21.6 7.2a2.6 2.6 0 0 0-1.8-1.85C18.2 5 12 5 12 5s-6.2 0-7.8.35A2.6 2.6 0 0 0 2.4 7.2C2 8.8 2 12 2 12s0 3.2.4 4.8a2.6 2.6 0 0 0 1.8 1.85C5.8 19 12 19 12 19s6.2 0 7.8-.35a2.6 2.6 0 0 0 1.8-1.85C22 15.2 22 12 22 12s0-3.2-.4-4.8zM10 15.2V8.8l5.4 3.2-5.4 3.2z" />
    </svg>
  )
}
