import { useState } from 'react'
import { t } from '../lib/i18n'
import { THEMES, type Theme } from '../lib/theme'
import { chooseTheme, useTheme } from '../lib/useTheme'

interface Props {
  signedIn: boolean
  onClose: () => void
}

/**
 * Valg av utseende (farger og skrift), åpnet fra raden «Utseende» under Meg.
 * Valget gjelder med en gang og lagres på brukeren. Arket står åpent etter
 * byttet, så man ser det nye utseendet og kan bytte tilbake.
 */
export function ThemeSheet({ signedIn, onClose }: Props) {
  const theme = useTheme()
  const [error, setError] = useState(false)

  function choose(next: Theme) {
    if (next === theme) return
    setError(false)
    chooseTheme(next, signedIn).catch(() => setError(true))
  }

  return (
    <div className="del-dialog-backdrop" onClick={onClose}>
      <div className="del-dialog-sheet language-sheet" role="dialog" aria-labelledby="theme-sheet-title" onClick={(e) => e.stopPropagation()}>
        <h2 className="del-dialog-title" id="theme-sheet-title">
          {t('Utseende')}
        </h2>
        <div className="language-options" role="radiogroup" aria-labelledby="theme-sheet-title">
          {THEMES.map((option) => (
            <div
              key={option.theme}
              className={`handleliste-range-option${option.theme === theme ? ' handleliste-range-option-active' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={option.theme === theme}
                className="handleliste-range-choice"
                onClick={() => choose(option.theme)}
              >
                <span className="handleliste-range-radio" aria-hidden="true" />
                <span className="handleliste-range-name">
                  {t(option.name)}
                  <small>{t(option.description)}</small>
                </span>
                <span className="theme-swatches" aria-hidden="true">
                  {option.swatches.map((color) => (
                    <span key={color} className="theme-swatch" style={{ background: color }} />
                  ))}
                </span>
              </button>
            </div>
          ))}
        </div>
        <p className="handleliste-range-note">
          {t('Bytter farger og skrift. Alt annet er som før.')}
        </p>
        {error && <p className="error">{t('Utseendet er byttet her, men ble ikke lagret på kontoen din.')}</p>}
        <div className="del-dialog-actions">
          <button type="button" className="del-dialog-cancel" onClick={onClose}>
            {t('Lukk')}
          </button>
        </div>
      </div>
    </div>
  )
}
