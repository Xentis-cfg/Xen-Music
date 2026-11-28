import type { JSX } from 'react'
import { useI18n, type Lang } from '../lib/i18n'

const OPTIONS: ReadonlyArray<{ id: Lang; label: string }> = [
  { id: 'tr', label: 'TR' },
  { id: 'en', label: 'EN' }
]

export function LangSwitch(): JSX.Element {
  const { lang, setLang } = useI18n()

  function choose(next: Lang): void {
    setLang(next)
    void window.xen.updateSettings({ lang: next }).catch(() => undefined)
  }

  return (
    <div className="lang-switch" role="group" aria-label="Dil / Language">
      {OPTIONS.map((option) => (
        <button
          key={option.id}
          type="button"
          className={lang === option.id ? 'active' : ''}
          onClick={() => choose(option.id)}
          aria-pressed={lang === option.id}
          lang={option.id}
        >
          {option.label}
        </button>
      ))}
    </div>
  )
}
