import { locale, t } from '../lib/i18n'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { listCollections } from '../lib/collections'
import type { Collection } from '../types'
import { tagLabel } from '../lib/tags'

export function SamlingerPage() {
  const navigate = useNavigate()
  const { family, familyLoading } = useApp()
  const [collections, setCollections] = useState<Collection[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (familyLoading) return
    listCollections(family?.id ?? null).then((rows) => {
      setCollections(rows)
      setLoading(false)
    })
  }, [family, familyLoading])

  return (
    <div className="page samlinger-page">
      <nav className="nav-bar">
        <button type="button" className="nav-link" onClick={() => navigate('/meg')}>
          <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          {t('Meg')}
        </button>
      </nav>

      <h1 className="oppskrift-title">{t('Samlinger')}</h1>

      <p className="oppskrift-description">
        {t('Samlinger følger etikettene dine automatisk — legg en etikett på en oppskrift for å plassere den i den tilsvarende samlingen.')}
        {!family && ' ' + t('Uten gruppe er samlingene dine personlige, kun synlige for deg.')}
      </p>

      {loading ? (
        <p className="status-message">{t('Laster samlinger...')}</p>
      ) : collections.length === 0 ? (
        <p className="status-message">{t('Ingen samlinger enda. Legg en etikett på en oppskrift for å opprette en.')}</p>
      ) : (
        <div className="samling-recipe-list">
          {[...collections]
            .sort((a, b) => tagLabel(a.name).localeCompare(tagLabel(b.name), locale()))
            .map((collection) => (
            <button
              type="button"
              key={collection.id}
              className="samling-recipe-row"
              onClick={() => navigate(`/samlinger/${collection.id}`)}
            >
              <span className="samling-recipe-title">{tagLabel(collection.name)}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
