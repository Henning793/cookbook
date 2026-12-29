import { t } from '../lib/i18n'
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { ChevronLeft, Share2, Trash2 } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { UNTAGGED_TAG, UNTAGGED_LABEL, tagLabel } from '../lib/tags'
import { listRecipeIdsInCollection, getCollection } from '../lib/collections'
import { DeleteCollectionDialog } from '../components/DeleteCollectionDialog'
import { DelLenkeDialog } from '../components/DelLenkeDialog'
import { SwipeToMenuRow } from '../components/SwipeToMenuRow'
import { AddToMenuSheet } from '../components/AddToMenuSheet'
import { createShareLink } from '../lib/shares'
import { isSharedIn } from '../lib/recipePermissions'
import type { Collection, Recipe } from '../types'

// Oppskrifter i en samling vises alfabetisk på tittel, med norsk sortering
// (æ, ø, å til slutt) og uten å skille store/små bokstaver.
const byTitle = (a: Recipe, b: Recipe) =>
  a.title.localeCompare(b.title, 'nb-NO', { sensitivity: 'base', numeric: true })

const TAG_TINTS = [
  { bg: 'var(--color-tag-tint-0-bg)', text: 'var(--color-tag-tint-0-fg)' },
  { bg: 'var(--color-tag-tint-1-bg)', text: 'var(--color-tag-tint-1-fg)' },
  { bg: 'var(--color-tag-tint-2-bg)', text: 'var(--color-tag-tint-2-fg)' },
]

export function SamlingPage() {
  const params = useParams<{ tag?: string; id?: string }>()
  const location = useLocation()
  const navigate = useNavigate()
  const { recipes, allRecipes, availableTags, loading, family, session, myRole, outgoingShares, reload, reloadFamily } =
    useApp()
  const [collectionRecipeIds, setCollectionRecipeIds] = useState<string[] | null>(null)
  const [showFamilyShareDialog, setShowFamilyShareDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [collection, setCollection] = useState<Collection | null>(null)
  // Oppskriften som skal legges i ukesmenyen (dra raden mot venstre eller hold inne).
  const [menuRecipe, setMenuRecipe] = useState<Recipe | null>(null)

  const isCollectionRoute = location.pathname.startsWith('/samlinger/')
  const collectionId = params.id

  useEffect(() => {
    if (!collectionId) return
    listRecipeIdsInCollection(collectionId).then(setCollectionRecipeIds)
    getCollection(collectionId).then(setCollection)
  }, [collectionId])

  if (isCollectionRoute) {
    const collectionRecipes = collectionRecipeIds
      ? recipes.filter((r) => collectionRecipeIds.includes(r.id)).sort(byTitle)
      : []
    // Deling krever at samlingen tilhører ens egen familie - en personlig
    // samling (collection.family_id null) kan aldri deles, siden man må
    // være medlem av en familie for å starte en deling i det hele tatt.
    const canShareCollection = !!family && !!collection && collection.family_id === family.id
    const canDeleteCollection = canShareCollection && myRole === 'admin'

    return (
      <div className="page samling-page">
        <nav className="nav-bar">
          <button type="button" className="nav-link" onClick={() => navigate('/samlinger')}>
            <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
            {t('Samlinger')}
          </button>
          {canShareCollection && (
            <button type="button" className="nav-link" onClick={() => setShowFamilyShareDialog(true)}>
              <Share2 size={14} strokeWidth={2.75} aria-hidden="true" />
              {t('Del')}
            </button>
          )}
        </nav>

        <h1 className="samling-title">{tagLabel(collection?.name ?? '')}</h1>

        {collectionRecipeIds === null || loading ? (
          <p className="status-message">{t('Laster samling...')}</p>
        ) : collectionRecipes.length === 0 ? (
          <p className="status-message">{t('Ingen oppskrifter i denne samlingen enda.')}</p>
        ) : (
          <div className="samling-recipe-list">
            {collectionRecipes.map((recipe) => {
              const sharedIn = isSharedIn(recipe, session?.user.id ?? '', family?.id ?? null)
              return (
                <SwipeToMenuRow
                  key={recipe.id}
                  title={recipe.title}
                  onClick={() => navigate(`/oppskrift/${recipe.id}`)}
                  onAddToMenu={() => setMenuRecipe(recipe)}
                >
                  <span className="samling-recipe-title">{recipe.title}</span>
                  {sharedIn && (
                    <span
                      className="pill-tag"
                      style={{
                        background: 'var(--color-neutral-300)',
                        color: 'var(--color-neutral-800)',
                      }}
                    >
                      {t('Delt')}
                    </span>
                  )}
                </SwipeToMenuRow>
              )
            })}
          </div>
        )}

        {canDeleteCollection && (
          <button type="button" className="samling-delete-button" onClick={() => setShowDeleteDialog(true)}>
            <Trash2 size={16} aria-hidden="true" />
            {t('Slett samling')}
          </button>
        )}

        {showDeleteDialog && canDeleteCollection && (
          <DeleteCollectionDialog
            collection={collection}
            recipeCount={
              allRecipes.filter((r) => r.family_id === collection.family_id && r.tags.includes(collection.name)).length
            }
            shared={outgoingShares.some((s) => s.collection_id === collection.id && s.status === 'accepted')}
            onDeleted={() => {
              reload()
              reloadFamily()
              navigate('/samlinger', { replace: true })
            }}
            onFailed={reload}
            onClose={() => setShowDeleteDialog(false)}
          />
        )}

        {showFamilyShareDialog && family && collectionId && (
          <DelLenkeDialog
            kind="share"
            title={t('Del samlingen')}
            body={t('Den som åpner lenken og godtar, får se oppskriftene i samlingen.')}
            shareText={t('Jeg vil dele samlingen «{name}» med deg:', { name: collection?.name ?? '' })}
            createToken={() => createShareLink('collection', null, collectionId)}
            onClose={() => setShowFamilyShareDialog(false)}
          />
        )}

        <AddToMenuSheet recipe={menuRecipe} onClose={() => setMenuRecipe(null)} />
      </div>
    )
  }

  const tag = params.tag ? decodeURIComponent(params.tag) : ''
  const isUntagged = tag === UNTAGGED_TAG
  const displayLabel = tagLabel(isUntagged ? UNTAGGED_LABEL : tag)

  // Samme utledning som HjemPage sin collections-liste, slik at fargen på
  // etikettbrikkene alltid stemmer overens med Hjem sitt grid.
  const tagsWithRecipes = useMemo(() => {
    const usedTags = new Set(recipes.flatMap((recipe) => recipe.tags))
    return availableTags.filter((usedTag) => usedTags.has(usedTag))
  }, [recipes, availableTags])

  const tagRecipes = useMemo(
    () =>
      isUntagged
        ? recipes.filter((recipe) => recipe.tags.length === 0).sort(byTitle)
        : recipes.filter((recipe) => recipe.tags.includes(tag)).sort(byTitle),
    [recipes, tag, isUntagged]
  )

  return (
    <div className="page samling-page">
      <nav className="nav-bar">
        <button type="button" className="nav-link" onClick={() => navigate('/')}>
          <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          Kokeboka
        </button>
      </nav>

      <h1 className="samling-title">{displayLabel}</h1>

      {loading ? (
        <p className="status-message">{t('Laster oppskrifter...')}</p>
      ) : tagRecipes.length === 0 ? (
        <p className="status-message">{t('Ingen oppskrifter i denne samlingen enda.')}</p>
      ) : (
        <div className="samling-recipe-list">
          {tagRecipes.map((recipe) => {
            const otherTag = recipe.tags.find((t) => t !== tag)
            const otherTagIndex = otherTag ? tagsWithRecipes.indexOf(otherTag) : -1
            const tint = TAG_TINTS[(otherTagIndex < 0 ? 0 : otherTagIndex) % TAG_TINTS.length]
            return (
              <SwipeToMenuRow
                key={recipe.id}
                title={recipe.title}
                onClick={() => navigate(`/oppskrift/${recipe.id}`, { state: { fromTag: tag } })}
                onAddToMenu={() => setMenuRecipe(recipe)}
              >
                <span className="samling-recipe-info">
                  <span className="samling-recipe-title">{recipe.title}</span>
                  {recipe.total_minutes != null && (
                    <span className="samling-recipe-meta">{t('{n} min', { n: recipe.total_minutes })}</span>
                  )}
                </span>
                {otherTag && (
                  <span
                    className="pill-tag"
                    style={{ background: tint.bg, color: tint.text }}
                  >
                    {otherTag}
                  </span>
                )}
              </SwipeToMenuRow>
            )
          })}
        </div>
      )}

      <AddToMenuSheet recipe={menuRecipe} onClose={() => setMenuRecipe(null)} />
    </div>
  )
}
