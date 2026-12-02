import { useState } from 'react'
import { LANGS, t, type Lang } from '../lib/i18n'
import { chooseLang, useLang } from '../lib/useLang'

interface Props {
  signedIn: boolean
  onClose: () => void
}

/**
 * Valg av språk for appens tekster, åpnet fra raden «Språk» under Meg.
 * Valget gjelder med en gang og lagres på brukeren.
 */
export function LanguageSheet({ signedIn, onClose }: Props) {
  const lang = useLang()
  const [error, setError] = useState(false)

  function choose(next: Lang) {
    if (next === lang) {
      onClose()
      return
    }
    // Siden tegnes på nytt på det nye språket (se App.tsx), så arket lukkes av seg selv.
    chooseLang(next, signedIn).catch(() => setError(true))
  }

  return (
    <div className="del-dialog-backdrop" onClick={onClose}>
      <div className="del-dialog-sheet language-sheet" role="dialog" aria-labelledby="language-sheet-title" onClick={(e) => e.stopPropagation()}>
        <h2 className="del-dialog-title" id="language-sheet-title">
          {t('Språk')}
          {lang === 'nb' ? ' · Language' : ' · Språk'}
        </h2>
        <div className="language-options" role="radiogroup" aria-labelledby="language-sheet-title">
          {LANGS.map((option) => (
            <div
              key={option.lang}
              className={`handleliste-range-option${option.lang === lang ? ' handleliste-range-option-active' : ''}`}
            >
              <button
                type="button"
                role="radio"
                aria-checked={option.lang === lang}
                lang={option.lang}
                className="handleliste-range-choice"
                onClick={() => choose(option.lang)}
              >
                <span className="handleliste-range-radio" aria-hidden="true" />
                <span className="handleliste-range-name">{option.name}</span>
              </button>
            </div>
          ))}
        </div>
        <p className="handleliste-range-note">
          {t('Gjelder knapper og menyer. Oppskriftene vises slik de er skrevet.')}
        </p>
        {error && <p className="error">{t('Språket er byttet her, men ble ikke lagret på kontoen din.')}</p>}
        <div className="del-dialog-actions">
          <button type="button" className="del-dialog-cancel" onClick={onClose}>
            {t('Lukk')}
          </button>
        </div>
      </div>
    </div>
  )
}

/** Liten lenke for å bytte språk før innlogging (landingssiden). */
export function LanguageLink() {
  const lang = useLang()
  const other = lang === 'nb' ? 'en' : 'nb'
  return (
    <button type="button" className="language-link" lang={other} onClick={() => chooseLang(other, false)}>
      {other === 'en' ? 'English' : 'Norsk'}
    </button>
  )
}
