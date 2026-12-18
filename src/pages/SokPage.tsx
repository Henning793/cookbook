import { tagLabel } from '../lib/tags'
import { t } from '../lib/i18n'
import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ChevronLeft, Search, SlidersHorizontal, X } from 'lucide-react'
import { useApp } from '../context/AppContext'
import { allIngredients, stepDisplayText } from '../lib/recipeIngredients'
import type { Recipe } from '../types'

interface Match {
  text: string
  index: number
}

function findMatch(recipe: Recipe, query: string, techniques: Recipe[]): Match | null {
  const lowerQuery = query.toLowerCase()

  const titleIndex = recipe.title.toLowerCase().indexOf(lowerQuery)
  if (titleIndex !== -1) {
    return { text: recipe.title, index: titleIndex }
  }

  for (const ingredient of allIngredients(recipe.ingredients)) {
    const index = ingredient.name.toLowerCase().indexOf(lowerQuery)
    if (index !== -1) {
      return { text: ingredient.name, index }
    }
  }

  for (const rawStep of recipe.steps) {
    const step = stepDisplayText(rawStep, recipe.ingredients, techniques)
    const index = step.toLowerCase().indexOf(lowerQuery)
    if (index !== -1) {
      return { text: step, index }
    }
  }

  return null
}

function buildSnippet(match: Match, queryLength: number) {
  const { text, index } = match
  const start = Math.max(0, index - 30)
  const end = Math.min(text.length, index + queryLength + 30)

  return {
    prefix: (start > 0 ? '…' : '') + text.slice(start, index),
    highlight: text.slice(index, index + queryLength),
    suffix: text.slice(index + queryLength, end) + (end < text.length ? '…' : ''),
  }
}

export function SokPage() {
  const navigate = useNavigate()
  const { recipes, techniques, profiles, availableTags, filters, setFilters } = useApp()

  const ownersWithRecipes = useMemo(() => {
    const ownerIds = new Set(recipes.map((recipe) => recipe.owner_id))
    return profiles.filter((profile) => ownerIds.has(profile.id))
  }, [recipes, profiles])

  const tagsWithRecipes = useMemo(() => {
    const usedTags = new Set(recipes.flatMap((recipe) => recipe.tags))
    return availableTags.filter((tag) => usedTags.has(tag))
  }, [recipes, availableTags])

  const [query, setQuery] = useState('')
  const [filterOpen, setFilterOpen] = useState(false)
  const [debouncedQuery, setDebouncedQuery] = useState('')
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  useEffect(() => {
    const timeout = setTimeout(() => setDebouncedQuery(query), 150)
    return () => clearTimeout(timeout)
  }, [query])

  const trimmedQuery = debouncedQuery.trim()
  const hasQuery = trimmedQuery !== ''
  const hasActiveFilters = filters.tag !== null || filters.ownerId !== null
  const showResults = hasQuery || hasActiveFilters
  const activeOwner = profiles.find((profile) => profile.id === filters.ownerId) ?? null
  const activeCount = (filters.tag !== null ? 1 : 0) + (filters.ownerId !== null ? 1 : 0)

  const candidates = useMemo(() => {
    if (!hasQuery) {
      return recipes.map((recipe) => ({ recipe, match: null as Match | null }))
    }
    // Teknikker er med i tekstsøket, men ikke når man bare filtrerer på etikett eller eier.
    return [...recipes, ...techniques]
      .map((recipe) => ({ recipe, match: findMatch(recipe, trimmedQuery, techniques) }))
      .filter((entry): entry is { recipe: Recipe; match: Match } => entry.match !== null)
  }, [recipes, techniques, trimmedQuery, hasQuery])

  const results = useMemo(
    () =>
      candidates.filter(
        ({ recipe }) =>
          (filters.ownerId === null || recipe.owner_id === filters.ownerId) &&
          (filters.tag === null || recipe.tags.includes(filters.tag))
      ),
    [candidates, filters]
  )

  return (
    <div className="page sok-page">
      <nav className="nav-bar">
        <button type="button" className="nav-link" onClick={() => navigate('/')}>
          <ChevronLeft size={14} strokeWidth={2.75} aria-hidden="true" />
          Kokeboka
        </button>
      </nav>

      <div className="search-field search-field-focused">
        <Search size={13} strokeWidth={2.75} aria-hidden="true" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t('Søk i {n} oppskrifter', { n: recipes.length })}
        />
      </div>

      <div className="sok-filter-row">
        <button
          type="button"
          className={activeCount > 0 ? 'sok-filter-button sok-filter-button-active' : 'sok-filter-button'}
          aria-haspopup="dialog"
          onClick={() => setFilterOpen(true)}
        >
          <SlidersHorizontal size={14} strokeWidth={2.5} aria-hidden="true" />
          {t('Filter')}
          {activeCount > 0 && <span className="sok-filter-count">{activeCount}</span>}
        </button>
        {filters.tag !== null && (
          <button
            type="button"
            className="sok-chip sok-chip-active-accent sok-chip-removable"
            aria-label={t('Fjern filteret {name}', { name: tagLabel(filters.tag) })}
            onClick={() => setFilters({ tag: null })}
          >
            {tagLabel(filters.tag)}
            <X size={13} strokeWidth={2.75} aria-hidden="true" />
          </button>
        )}
        {activeOwner && (
          <button
            type="button"
            className="sok-chip sok-chip-active-sage sok-chip-removable"
            aria-label={t('Fjern filteret {name}', { name: activeOwner.display_name })}
            onClick={() => setFilters({ ownerId: null })}
          >
            {activeOwner.display_name}
            <X size={13} strokeWidth={2.75} aria-hidden="true" />
          </button>
        )}
      </div>

      {filterOpen && (
        <div className="del-dialog-backdrop" onClick={() => setFilterOpen(false)}>
          <div
            className="del-dialog-sheet sok-filter-sheet"
            role="dialog"
            aria-labelledby="sok-filter-title"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 className="del-dialog-title" id="sok-filter-title">
              {t('Filtrer oppskrifter')}
            </h2>

            {tagsWithRecipes.length > 0 && (
              <section className="sok-filter-section">
                <h3 className="sok-filter-heading">{t('Kategori')}</h3>
                <div className="sok-chips">
                  {tagsWithRecipes.map((tag) => (
                    <button
                      key={tag}
                      type="button"
                      aria-pressed={filters.tag === tag}
                      className={filters.tag === tag ? 'sok-chip sok-chip-active-accent' : 'sok-chip'}
                      onClick={() => setFilters({ tag: filters.tag === tag ? null : tag })}
                    >
                      {tagLabel(tag)}
                    </button>
                  ))}
                </div>
              </section>
            )}

            {ownersWithRecipes.length > 0 && (
              <section className="sok-filter-section">
                <h3 className="sok-filter-heading">{t('Hvem')}</h3>
                <div className="sok-chips">
                  {ownersWithRecipes.map((profile) => (
                    <button
                      key={profile.id}
                      type="button"
                      aria-pressed={filters.ownerId === profile.id}
                      className={filters.ownerId === profile.id ? 'sok-chip sok-chip-active-sage' : 'sok-chip'}
                      onClick={() =>
                        setFilters({ ownerId: filters.ownerId === profile.id ? null : profile.id })
                      }
                    >
                      {profile.display_name}
                    </button>
                  ))}
                </div>
              </section>
            )}

            <section className="sok-filter-section">
              <h3 className="sok-filter-heading">{t('Annet')}</h3>
              <div className="sok-chips">
                <button type="button" className="sok-chip" disabled>
                  {t('Under 30 min')}
                </button>
                <button type="button" className="sok-chip" disabled>
                  {t('Har bilde')}
                </button>
              </div>
            </section>

            <div className="del-dialog-actions">
              <button
                type="button"
                className="del-dialog-cancel"
                disabled={activeCount === 0}
                onClick={() => setFilters({ tag: null, ownerId: null })}
              >
                {t('Nullstill')}
              </button>
              <button type="button" className="del-dialog-submit" onClick={() => setFilterOpen(false)}>
                {showResults ? t('Vis {n} treff', { n: results.length }) : t('Ferdig')}
              </button>
            </div>
          </div>
        </div>
      )}

      {showResults && (
        <div className="sok-results">
          <p className="sok-results-count">{t('{n} treff', { n: results.length })}</p>

          {results.length === 0 ? (
            <p className="status-message">
              {hasQuery ? t('Ingen treff på "{query}"', { query: trimmedQuery }) : t('Ingen oppskrifter matcher filteret')}
            </p>
          ) : (
            <div className="sok-result-list">
              {results.map(({ recipe, match }) => {
                const snippet = match ? buildSnippet(match, trimmedQuery.length) : null
                return (
                  <button
                    key={recipe.id}
                    type="button"
                    className="sok-card"
                    onClick={() => navigate(`/oppskrift/${recipe.id}`)}
                  >
                    <span className="sok-card-title">{recipe.title}</span>
                    {recipe.kind === 'technique' && <span className="sok-card-kind">{t('Teknikk')}</span>}
                    {snippet && (
                      <span className="sok-snippet">
                        {snippet.prefix}
                        <mark>{snippet.highlight}</mark>
                        {snippet.suffix}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
