import { allIngredients, stepDisplayText } from './recipeIngredients.ts'
import type { Recipe } from '../types.ts'

// Ren modul slik at den kan enhetstestes med node --test.

export type MatchField = 'title' | 'ingredient' | 'step'

export interface SearchMatch {
  field: MatchField
  text: string
  index: number
  // Treffet starter på et ord (f.eks. «Laks» i «Laksecurry»), ikke midt i («Flaksalt»).
  wordStart: boolean
}

const FIELD_RANK: Record<MatchField, number> = { title: 0, ingredient: 1, step: 2 }

const WORD_CHAR = /[\p{L}\p{N}]/u

function isWordStart(text: string, index: number) {
  return index === 0 || !WORD_CHAR.test(text[index - 1])
}

function isWordEnd(text: string, end: number) {
  return end >= text.length || !WORD_CHAR.test(text[end])
}

// Krav fra mellomrom i søket: «laks » må slutte et ord (Røkt laks, villaks), « laks» må
// starte et ord (Laksecurry).
export interface QueryBounds {
  mustStartWord: boolean
  mustEndWord: boolean
}

const NO_BOUNDS: QueryBounds = { mustStartWord: false, mustEndWord: false }

// Beste forekomst i én tekst: helst på starten av et ord, ellers første forekomst.
function bestIndex(
  text: string,
  lowerQuery: string,
  bounds: QueryBounds
): { index: number; wordStart: boolean } | null {
  const lower = text.toLowerCase()
  let first: { index: number; wordStart: boolean } | null = null
  let index = lower.indexOf(lowerQuery)
  while (index !== -1) {
    const wordStart = isWordStart(text, index)
    const ok =
      (!bounds.mustStartWord || wordStart) &&
      (!bounds.mustEndWord || isWordEnd(text, index + lowerQuery.length))
    if (ok) {
      if (wordStart) return { index, wordStart }
      first ??= { index, wordStart }
    }
    index = lower.indexOf(lowerQuery, index + 1)
  }
  return first
}

function bestIn(
  field: MatchField,
  texts: string[],
  lowerQuery: string,
  bounds: QueryBounds
): SearchMatch | null {
  let fallback: SearchMatch | null = null
  for (const text of texts) {
    const found = bestIndex(text, lowerQuery, bounds)
    if (!found) continue
    const match = { field, text, ...found }
    if (found.wordStart) return match
    fallback ??= match
  }
  return fallback
}

// Søket slik brukeren skrev det. Uten mellomrom («laks») treffer det også midt i ord
// («Flaksalt»). Mellomrom etter («laks ») betyr at ordet slutter der, mellomrom foran
// (« laks») at ordet starter der.
export function parseQuery(raw: string): { text: string } & QueryBounds {
  const text = raw.trim()
  return {
    text,
    mustStartWord: text !== '' && /^\s/.test(raw),
    mustEndWord: text !== '' && /\s$/.test(raw),
  }
}

// Finner treffet i den viktigste delen av oppskriften: tittel, så ingredienser, så steg.
export function findMatch(
  recipe: Recipe,
  query: string,
  techniques: Recipe[] = [],
  bounds: QueryBounds = NO_BOUNDS
): SearchMatch | null {
  const lowerQuery = query.toLowerCase()
  if (lowerQuery === '') return null
  return (
    bestIn('title', [recipe.title], lowerQuery, bounds) ??
    bestIn(
      'ingredient',
      allIngredients(recipe.ingredients).map((ingredient) => ingredient.name),
      lowerQuery,
      bounds
    ) ??
    bestIn(
      'step',
      recipe.steps.map((step) => stepDisplayText(step, recipe.ingredients, techniques)),
      lowerQuery,
      bounds
    )
  )
}

// Treff på tittel først, så ingrediens, så steg. Innenfor hver gruppe kommer treff på
// starten av et ord før treff midt i et ord, og ellers alfabetisk.
export function compareMatches(
  a: { recipe: Recipe; match: SearchMatch },
  b: { recipe: Recipe; match: SearchMatch }
) {
  return (
    FIELD_RANK[a.match.field] - FIELD_RANK[b.match.field] ||
    Number(b.match.wordStart) - Number(a.match.wordStart) ||
    a.recipe.title.localeCompare(b.recipe.title, 'nb-NO')
  )
}

// rawQuery er søket slik det står i feltet, med eventuelle mellomrom.
export function searchRecipes(recipes: Recipe[], rawQuery: string, techniques: Recipe[] = []) {
  const { text, ...bounds } = parseQuery(rawQuery)
  return recipes
    .map((recipe) => ({ recipe, match: findMatch(recipe, text, techniques, bounds) }))
    .filter((entry): entry is { recipe: Recipe; match: SearchMatch } => entry.match !== null)
    .sort(compareMatches)
}
