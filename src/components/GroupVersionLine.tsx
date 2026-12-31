import { useEffect, useState } from 'react'
import { X } from 'lucide-react'
import { t, tn } from '../lib/i18n'
import { descriptionParts } from '../lib/descriptionLinks'
import { errorMessage } from '../lib/errorMessage'
import { RecipeContent } from './RecipeContent'
import type { Recipe } from '../types'

interface GroupVersionLineProps {
  /** Oppskriften slik avsenderen har den. */
  original: Recipe
  /** Bildet i gruppens versjon. Originalens bilde vises bare når det er et annet. */
  ownImageUrl: string | null
  allRecipes: Recipe[]
  /** Porsjonene som er valgt på siden, så mengdene kan sammenlignes. */
  servings: number
  /** Navnet på gruppen som delte oppskriften. */
  originName: string | null
  originalChanged: boolean
  onKeep: () => Promise<void>
  onReset: () => Promise<void>
}

/**
 * Linjen under tittelen på en delt oppskrift som gruppen har sin egen versjon
 * av. Originalen åpnes i et ark, og bare der, helt nederst, kan man
 * tilbakestille. Slik treffer man ikke knappen ved et uhell.
 */
export function GroupVersionLine({
  original,
  ownImageUrl,
  allRecipes,
  servings,
  originName,
  originalChanged,
  onKeep,
  onReset,
}: GroupVersionLineProps) {
  const [open, setOpen] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = originName ?? t('Avsenderen')
  const isTechnique = original.kind === 'technique'

  function closeConfirm() {
    setConfirming(false)
    setError(null)
  }

  function closeSheet() {
    closeConfirm()
    setOpen(false)
  }

  useEffect(() => {
    if (!open || busy) return
    function onKey(event: KeyboardEvent) {
      if (event.key !== 'Escape') return
      if (confirming) closeConfirm()
      else closeSheet()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open, confirming, busy])

  async function run(action: () => Promise<void>) {
    setBusy(true)
    setError(null)
    try {
      await action()
      closeSheet()
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const errorText = error && (
    <p className="error" role="alert">
      {error}
    </p>
  )

  return (
    <>
      <p className="group-version-line">
        {originalChanged && <span className="group-version-dot" aria-hidden="true" />}
        <span>
          {originalChanged ? t('{name} har endret originalen.', { name }) : t('Vår versjon.')}{' '}
          <button type="button" onClick={() => setOpen(true)}>
            {t('Se originalen')}
          </button>
        </span>
      </p>

      {open && (
        <div className="del-dialog-backdrop" onClick={busy ? undefined : closeSheet}>
          <div
            className="del-dialog-sheet original-sheet"
            role="dialog"
            aria-modal="true"
            aria-labelledby="original-sheet-heading"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="original-sheet-header">
              <span id="original-sheet-heading">{t('Originalen fra {name}', { name })}</span>
              <button type="button" onClick={closeSheet} disabled={busy} aria-label={t('Lukk')}>
                <X size={20} strokeWidth={2.5} aria-hidden="true" />
              </button>
            </div>

            <div className="original-sheet-body">
              {original.image_url && original.image_url !== ownImageUrl && (
                <img className="original-sheet-image" src={original.image_url} alt={original.title} />
              )}
              <h2 className="oppskrift-heading">{original.title}</h2>
              {original.description && (
                <p className="oppskrift-lede">
                  {descriptionParts(original.description, allRecipes, original.id)
                    .map((part) => part.text)
                    .join('')}
                </p>
              )}
              {!isTechnique && (
                <p className="original-sheet-servings">{tn(servings, '{n} porsjon', '{n} porsjoner')}</p>
              )}
              <RecipeContent recipe={original} scaleFactor={servings / (original.servings ?? 1)} />

              <div className="original-sheet-end">
                <p>
                  {originalChanged
                    ? t('{name} har endret originalen etter at dere lagde deres versjon.', { name })
                    : t('Vil dere heller bruke originalen? Da slettes endringene deres.')}
                </p>
                {!confirming && errorText}
                {originalChanged && (
                  <button type="button" className="original-sheet-keep" onClick={() => run(onKeep)} disabled={busy}>
                    {t('Behold vår versjon')}
                  </button>
                )}
                <button
                  type="button"
                  className="original-sheet-reset"
                  onClick={() => {
                    setError(null)
                    setConfirming(true)
                  }}
                  disabled={busy}
                >
                  {t('Tilbakestill til originalen')}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {open && confirming && (
        <div className="del-dialog-backdrop original-confirm-backdrop" onClick={busy ? undefined : closeConfirm}>
          <div
            className="del-dialog-sheet original-confirm"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="original-confirm-title"
            aria-describedby="original-confirm-body"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 className="del-dialog-title" id="original-confirm-title">
              {t('Tilbakestille til originalen?')}
            </h2>
            <p className="del-dialog-body" id="original-confirm-body">
              {t('Endringene deres blir slettet for alle i gruppen.')}
            </p>
            {errorText}
            <div className="del-dialog-actions">
              <button type="button" className="del-dialog-cancel" onClick={closeConfirm} disabled={busy} autoFocus>
                {t('Avbryt')}
              </button>
              <button type="button" className="del-dialog-submit del-dialog-danger" onClick={() => run(onReset)} disabled={busy}>
                {t('Ja, tilbakestill')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  )
}
