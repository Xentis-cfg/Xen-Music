import { useEffect, useState } from 'react'
import type { JSX } from 'react'
import { MusicIcon } from './Icons'

type CoverSize = 'sm' | 'md' | 'lg' | 'card'

interface CoverProps {
  src?: string
  alt?: string
  size?: CoverSize
  className?: string
  rounded?: boolean
}

function hash(text: string): number {
  let value = 0
  for (let i = 0; i < text.length; i += 1) {
    value = (value * 31 + text.charCodeAt(i)) % 360
  }
  return value
}

function initials(text: string): string {
  const words = text.trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return ''
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase()
  return (words[0][0] + words[1][0]).toUpperCase()
}

export function Cover({ src, alt = '', size = 'md', className = '' }: CoverProps): JSX.Element {
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    setFailed(false)
  }, [src])

  const showImage = Boolean(src) && !failed
  const hue = hash(alt || 'xen')

  return (
    <div className={`cover cover-${size} ${className}`}>
      {!showImage && (
        <div
          className="cover-fallback"
          style={{
            background: `linear-gradient(135deg, hsl(${hue} 65% 46%), hsl(${(hue + 52) % 360} 70% 38%))`
          }}
        >
          {size === 'sm' || size === 'md' ? (
            initials(alt) || <MusicIcon size={size === 'sm' ? 15 : 18} />
          ) : (
            initials(alt) || <MusicIcon size={34} />
          )}
        </div>
      )}
      {showImage && <img src={src} alt={alt} onError={() => setFailed(true)} draggable={false} />}
    </div>
  )
}
