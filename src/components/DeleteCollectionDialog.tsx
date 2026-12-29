import { useState } from 'react'
import { t, tn } from '../lib/i18n'
import { deleteFamilyCollection } from '../lib/collections'
import { errorMessage } from '../lib/errorMessage'
import { tagLabel } from '../lib/tags'
import type { Collection } from '../types'

interface DeleteCollectionDialogProps {
  collection: Collection
  /** Hvor mange av gruppens oppskrifter som har etiketten. */
  recipeCount: number
  /** Delt med andre grupper, som mister tilgangen når samlingen slettes. */
  shared: boolean
  onDeleted: () => void
  /** Noe kan være endret selv om slettingen stoppet underveis. */
  onFailed: () => void
  onClose: () => void
}

export function DeleteCollectionDialog({
  collection,
  recipeCount,
  shared,
  onDeleted,
  onFailed,
  onClose,
}: DeleteCollectionDialogProps) {
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = tagLabel(collection.name)

  async function handleDelete() {
    setDeleting(true)
    setError(null)
    try {
      await deleteFamilyCollection(collection)
    } catch (err) {
      setError(errorMessage(err))
      setDeleting(false)
      onFailed()
      return
    }
    onDeleted()
  }

  return (
    <div className="del-dialog-backdrop" onClick={deleting ? undefined : onClose}>
      <div
        className="del-dialog-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-collection-title"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="del-dialog-title" id="delete-collection-title">
          {t('Slette samlingen «{name}»?', { name })}
        </h2>
        <p className="del-dialog-body">
          {recipeCount === 0
            ? t('Samlingen er tom. Ingen oppskrifter blir endret.')
            : tn(
                recipeCount,
                'Etiketten «{name}» fjernes fra {n} oppskrift i gruppen. Oppskriften blir ikke slettet.',
                'Etiketten «{name}» fjernes fra {n} oppskrifter i gruppen. Oppskriftene blir ikke slettet.',
                { name }
              )}
          {shared && ' ' + t('Grupper samlingen er delt med, mister tilgangen til den.')}
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <div className="del-dialog-actions">
          <button type="button" className="del-dialog-cancel" onClick={onClose} disabled={deleting}>
            {t('Avbryt')}
          </button>
          <button type="button" className="del-dialog-submit del-dialog-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? t('Sletter...') : t('Slett samling')}
          </button>
        </div>
      </div>
    </div>
  )
}
