import { useState } from 'react'
import { t } from '../lib/i18n'
import { errorMessage } from '../lib/errorMessage'

interface GroupVersionBoxProps {
  /** Navnet på gruppen som delte oppskriften. */
  originName: string | null
  originalChanged: boolean
  showingOriginal: boolean
  onToggleOriginal: () => void
  onKeep: () => Promise<void>
  onReset: () => Promise<void>
}

/** Vises på en delt oppskrift som gruppen har sin egen versjon av. */
export function GroupVersionBox({
  originName,
  originalChanged,
  showingOriginal,
  onToggleOriginal,
  onKeep,
  onReset,
}: GroupVersionBoxProps) {
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = originName ?? t('Avsenderen')

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      setConfirming(false)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  let text = t('Dette er gruppens egen versjon.')
  if (showingOriginal) text = t('Du ser på originalen. Gruppens egen versjon er lagret.')
  else if (originalChanged) text = t('{name} har endret originalen etter at gruppen lagde sin egen versjon.', { name })

  return (
    <div className={`group-version${originalChanged && !showingOriginal ? ' group-version-changed' : ''}`}>
      <p>{confirming ? t('Tilbakestille til originalen? Endringene gruppen har gjort blir slettet for alle i gruppen.') : text}</p>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <div className="group-version-actions">
        {confirming ? (
          <>
            <button type="button" onClick={() => setConfirming(false)} disabled={busy}>
              {t('Avbryt')}
            </button>
            <button type="button" className="group-version-danger" onClick={() => run(onReset)} disabled={busy}>
              {t('Ja, tilbakestill')}
            </button>
          </>
        ) : (
          <>
            <button type="button" onClick={onToggleOriginal} disabled={busy}>
              {showingOriginal ? t('Vis gruppens versjon') : t('Vis originalen')}
            </button>
            {originalChanged && (
              <button type="button" onClick={() => run(onKeep)} disabled={busy}>
                {t('Behold vår versjon')}
              </button>
            )}
            <button type="button" onClick={() => setConfirming(true)} disabled={busy}>
              {t('Tilbakestill')}
            </button>
          </>
        )}
      </div>
    </div>
  )
}
